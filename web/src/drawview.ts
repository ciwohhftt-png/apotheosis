import { isPos, posLevels, stopPrice } from './position';
import type { PosLv } from './position';
import { PriceScaleMode } from 'lightweight-charts';
import type { ISeriesPrimitive, ISeriesPrimitiveAxisView, Logical, Time } from 'lightweight-charts';
import type { ThemeName } from './chart';
import { NEED, logicalToTime, spanText, timeToLogical } from './draw';
import type { DPt, DStyle, DrawKind, Drawing, DrawStore } from './draw';
import type { Candle, TF } from './types';
import { fmtNum, fmtPct, fmtPx } from './util';

export interface S {
  x: number;
  y: number;
}

/** Gambar yang sedang dibuat: titik tetap + titik mengambang (mengikuti jari/kursor). */
export interface Cur {
  kind: DrawKind;
  pts: DPt[];
  float: DPt | null;
}

export interface DrawEnv {
  bars(): Candle[];
  /** TF milik bar yang sedang tampil (bukan TF yang baru dipilih, sebelum datanya tiba). */
  tf(): TF | null;
  /** Simbol pemilik bar yang tampil: gambar disembunyikan selama data simbol baru belum tiba. */
  key(): string;
  dec(): number;
  /** Langkah harga terkecil pasar aktif (untuk jumlah tick di measure). */
  tick(): number;
  /** Harga yang bisa ditempeli magnet pada bar i (sesuai tipe chart yang tampil); null bila tidak ada. */
  snapVals(i: number): number[] | null;
  theme(): ThemeName;
}

/** Tag harga di sumbu (pil): sama dengan token --tagbg/--tagfg di style.css. */
/** Tag harga sumbu: tema gelap (hitam ala TV) = pil putih/teks hitam; tema terang = pil hitam/teks putih. */
export const TAG_BG = '#000000';
export const TAG_FG = '#FFFFFF';
export const tagColors = (theme: string): { bg: string; fg: string } => (theme === 'dark' ? { bg: '#FFFFFF', fg: '#000000' } : { bg: TAG_BG, fg: TAG_FG });

/** Magnet: jarak vertikal maksimum (px) dari titik ke harga O/H/L/C supaya menempel. */
export const SNAP_PX = 14;

/** Gaya bawaan per alat; Drawing.style menimpanya. */
export const STYLE: Record<DrawKind, { color: string; w: number; fill?: string }> = {
  trend: { color: '#2962FF', w: 2 },
  ray: { color: '#2962FF', w: 2 },
  extended: { color: '#2962FF', w: 2 },
  arrow: { color: '#2962FF', w: 2 },
  hline: { color: '#FF9800', w: 2 },
  vline: { color: '#787B86', w: 2 },
  rect: { color: '#2962FF', w: 2, fill: 'rgba(41,98,255,0.12)' },
  channel: { color: '#2962FF', w: 2, fill: 'rgba(41,98,255,0.10)' },
  fib: { color: '#787B86', w: 1 },
  fibext: { color: '#787B86', w: 1 },
  measure: { color: '#2962FF', w: 1 },
  text: { color: '#2962FF', w: 1 },
  long: { color: '#787B86', w: 1 },
  short: { color: '#787B86', w: 1 },
  brush: { color: '#2962FF', w: 2 },
  circle: { color: '#2962FF', w: 2, fill: 'rgba(41,98,255,0.12)' },
  zoom: { color: '#2962FF', w: 1, fill: 'rgba(41,98,255,0.12)' },
};

/** Alat yang warna/tebal/jenis garisnya bisa diubah (fib & measure memakai warna tetap per level/arah). */
export const STYLABLE: ReadonlySet<DrawKind> = new Set<DrawKind>(['trend', 'extended', 'arrow', 'ray', 'hline', 'vline', 'rect', 'channel', 'text', 'brush', 'circle']);
export const DASHES: number[][] = [[], [8, 6], [2, 5]];

export function styleOf(kind: DrawKind, st?: DStyle): { color: string; w: number; dash: number[]; fill?: string } {
  const base = STYLE[kind];
  const color = st?.color ?? base.color;
  const fill = base.fill && st?.fill !== false ? (st?.color ? rgba(color, 0.12) : base.fill) : undefined;
  return { color, w: st?.width ?? base.w, dash: DASHES[st?.dash ?? 0], fill };
}

type Ctx = CanvasRenderingContext2D;
type Size = { width: number; height: number };

const line = (c: Ctx, a: S, b: S): void => {
  c.beginPath();
  c.moveTo(a.x, a.y);
  c.lineTo(b.x, b.y);
  c.stroke();
};

const dot = (c: Ctx, q: S, color: string, bg: string): void => {
  c.beginPath();
  c.arc(q.x, q.y, 5, 0, Math.PI * 2);
  c.fillStyle = bg;
  c.fill();
  c.lineWidth = 2;
  c.strokeStyle = color;
  c.stroke();
};

/** Garis a -> b dengan kepala panah di b (tidak digambar bila terlalu pendek). */
const arrow = (c: Ctx, a: S, b: S): void => {
  line(c, a, b);
  if (Math.hypot(b.x - a.x, b.y - a.y) < 6) return;
  const g = Math.atan2(b.y - a.y, b.x - a.x);
  c.beginPath();
  c.moveTo(b.x - 7 * Math.cos(g - 0.45), b.y - 7 * Math.sin(g - 0.45));
  c.lineTo(b.x, b.y);
  c.lineTo(b.x - 7 * Math.cos(g + 0.45), b.y - 7 * Math.sin(g + 0.45));
  c.stroke();
};

/** Persegi tumpul (arcTo, tanpa roundRect supaya aman di WebView lama). */
const rrect = (c: Ctx, x: number, y: number, w: number, hh: number, r: number): void => {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + hh, r);
  c.arcTo(x + w, y + hh, x, y + hh, r);
  c.arcTo(x, y + hh, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
};

/** Warna measure: naik = biru, turun = merah (seperti TradingView). */
const MEAS_UP = '#2962FF';
const MEAS_DN = '#F23645';

/** Huruf alat Teks (dipakai menggambar DAN mengukur lebar untuk hit-test). */
const TEXT_FONT = '600 14px system-ui, Roboto, sans-serif';

/** Ujung sinar a -> b: diperpanjang jauh melewati pane (canvas memotongnya). */
export function rayEnd(a: S, b: S, size: Size): S {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const m = Math.max(Math.abs(dx), Math.abs(dy));
  if (!m) return b;
  const k = (2 * (size.width + size.height + Math.abs(a.x) + Math.abs(a.y))) / m + 2;
  return { x: a.x + dx * k, y: a.y + dy * k };
}

/** Jarak titik q ke ruas a-b (px); tMax = Infinity untuk sinar (mulai di a, lewat b, tanpa ujung). */
export function segDist(q: S, a: S, b: S, tMax = 1): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(tMax, ((q.x - a.x) * dx + (q.y - a.y) * dy) / l2)) : 0;
  return Math.hypot(q.x - (a.x + t * dx), q.y - (a.y + t * dy));
}

/** Jarak titik q ke persegi a-b (px): 0 di dalam, selain itu jarak ke sisi terdekat. */
export function rectDist(q: S, a: S, b: S): number {
  const dx = Math.max(Math.min(a.x, b.x) - q.x, 0, q.x - Math.max(a.x, b.x));
  const dy = Math.max(Math.min(a.y, b.y) - q.y, 0, q.y - Math.max(a.y, b.y));
  return Math.hypot(dx, dy);
}

/** Jarak titik q ke keempat sisi persegi a-b (px), bagian dalam tidak dihitung. */
export function rectEdge(q: S, a: S, b: S): number {
  const c = [a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }];
  return Math.min(...c.map((p, i) => segDist(q, p, c[(i + 1) % 4])));
}

/** Saluran paralel dari 3 titik layar: sudut A,B (garis dasar) lalu C,D (garis sejajar lewat titik 3; offset vertikal, atau horizontal bila garis dasar tegak). */
export function chanQuad(P: S[]): S[] | null {
  if (P.length < 3) return null;
  const [a, b, c] = P;
  const dx = b.x - a.x;
  const off = Math.abs(dx) >= 1 ? { x: 0, y: c.y - (a.y + ((c.x - a.x) * (b.y - a.y)) / dx) } : { x: c.x - a.x, y: 0 };
  return [a, b, { x: b.x + off.x, y: b.y + off.y }, { x: a.x + off.x, y: a.y + off.y }];
}

/** Titik q di dalam poligon cembung poly (urutan sisi bebas)? */
export function inPoly(q: S, poly: S[]): boolean {
  let pos = 0;
  let neg = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const c = (b.x - a.x) * (q.y - a.y) - (b.y - a.y) * (q.x - a.x);
    if (c > 0) pos++;
    else if (c < 0) neg++;
  }
  return pos === 0 || neg === 0;
}

/** Posisi pegangan (px): rect punya 4 sudut (indeks 0,1 = titik asli, 2,3 = sudut maya); alat lain = titiknya. */
export function handlePts(kind: DrawKind, P: S[]): S[] {
  // posisi: 0 = entry (kiri), 1 = SL (kiri), 2 = lebar (kanan, setinggi entry)
  if (isPos(kind) && P.length > 1) return [P[0], { x: P[0].x, y: P[1].y }, { x: P[1].x, y: P[0].y }];
  if (kind === 'brush') return []; // hanya digeser utuh
  return kind === 'rect' && P.length > 1 ? [P[0], P[1], { x: P[0].x, y: P[1].y }, { x: P[1].x, y: P[0].y }] : P;
}

/** Level fib retracement: rasio (0 = titik 2, 1 = titik 1) dan warna garis. */
export const FIB_LV: Array<[number, string]> = [
  [0, '#787B86'],
  [0.236, '#F23645'],
  [0.382, '#FF9800'],
  [0.5, '#4CAF50'],
  [0.618, '#089981'],
  [0.786, '#00BCD4'],
  [1, '#787B86'],
];

type Lv = { r: number; color: string; price: number; y: number };

/** Level fib extension: rasio terhadap gerak titik 1 -> 2, diproyeksikan dari harga titik 3 (level 0). */
export const FIBEXT_LV: Array<[number, string]> = [...FIB_LV, [1.618, '#2962FF'], [2.618, '#F23645']];

const rgba = (hex: string, a: number): string => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;

/**
 * Semua gambar = satu series primitive pada seri harga (pola EmaLines), zOrder 'top'.
 * Waktu -> indeks logical lewat data bar (timeToLogical), harga lewat priceToCoordinate:
 * skala Log/% ikut benar, dan gambar tidak ikut autoskala.
 */
export class DrawLayer implements ISeriesPrimitive<Time> {
  cur: Cur | null = null;
  sel: string | null = null;
  /** Sembunyikan semua gambar (mata di rail laptop): tidak dilukis dan tanpa tag sumbu. Hanya tampilan, tidak disimpan. */
  hideAll = false;
  private p: any = null;
  private view = {
    zOrder: () => 'top' as const,
    renderer: () => ({ draw: (t: any) => t.useMediaCoordinateSpace((s: any) => this.paint(s.context as Ctx, s.mediaSize as Size)) }),
  };

  constructor(readonly store: DrawStore, private env: DrawEnv) {}

  attached(p: any): void {
    this.p = p;
  }
  detached(): void {
    this.p = null;
  }
  paneViews() {
    return [this.view];
  }
  refresh(): void {
    this.p?.requestUpdate();
  }

  /* ---- tag harga di sumbu ---- */
  private tagViews: readonly ISeriesPrimitiveAxisView[] = [];
  private tagSig = '';

  /**
   * Tag harga di sumbu: semua garis horizontal, ditambah harga tiap titik gambar yang TERPILIH atau sedang dibuat.
   * Kosong di skala % (sumbu bukan harga) dan selama data simbol lain yang tampil.
   */
  axisTags(): Array<{ y: number; text: string }> {
    const p = this.p;
    if (!p || this.hideAll || this.env.key() !== this.store.key) return [];
    if (p.chart.priceScale('right').options().mode === PriceScaleMode.Percentage) return [];
    const out: Array<{ y: number; text: string }> = [];
    const seen = new Set<string>();
    const add = (price: number): void => {
      const y = p.series.priceToCoordinate(price);
      if (y === null) return;
      const text = fmtPx(price, this.env.dec());
      if (seen.has(text)) return;
      seen.add(text);
      out.push({ y, text });
    };
    for (const d of this.store.items) {
      if (d.hide) continue;
      if (d.kind === 'hline' && d.pts[0]) add(d.pts[0].p);
      else if (isPos(d.kind)) for (const l of posLevels(d.pts, d.tps)) add(l.price);
    }
    const sel = this.sel ? this.store.items.find(d => d.id === this.sel) : null;
    if (sel && !sel.hide && sel.kind !== 'vline' && !isPos(sel.kind)) for (const q of sel.pts) add(q.p);
    if (this.cur && this.cur.kind !== 'vline' && !isPos(this.cur.kind)) {
      for (const q of this.cur.pts) add(q.p);
      if (this.cur.float) add(this.cur.float.p);
    }
    return out;
  }

  updateAllViews(): void {
    const tags = this.axisTags();
    const sig = tags.map(t => `${t.y.toFixed(1)}|${t.text}`).join(';');
    if (sig === this.tagSig) return; // LWC menyimpan cache per referensi larik: larik baru hanya bila isinya berubah
    this.tagSig = sig;
    const h = this.p ? this.p.chart.paneSize(0).height : 0;
    this.tagViews = tags.map(t => ({
      coordinate: () => t.y,
      text: () => t.text,
      textColor: () => tagColors(this.env.theme()).fg,
      backColor: () => tagColors(this.env.theme()).bg,
      visible: () => t.y >= 0 && t.y <= h,
    }));
  }
  priceAxisViews(): readonly ISeriesPrimitiveAxisView[] {
    return this.tagViews;
  }

  tick(): number {
    return this.env.tick();
  }

  /** Ukuran pane harga (px CSS); null bila belum terpasang. */
  pane(): { w: number; h: number } | null {
    if (!this.p) return null;
    const s = this.p.chart.paneSize(0);
    return { w: s.width, h: s.height };
  }

  /** x (px) dari indeks logical pecahan. logicalToCoordinate LWC hanya menerima bilangan bulat (pecahan -> 0): interpolasi linear antar dua bilangan bulat. */
  private lx(l: number): number | null {
    if (!isFinite(l)) return null;
    const ts = this.p.chart.timeScale();
    const i = Math.floor(l);
    const a = ts.logicalToCoordinate(i as Logical);
    const b = ts.logicalToCoordinate((i + 1) as Logical);
    return a === null || b === null ? null : a + (l - i) * (b - a);
  }

  /** Indeks logical pecahan dari x (px). coordinateToLogical LWC membulatkan ke bar terdekat; bar i berpusat di l = i. */
  private xl(x: number): number | null {
    const ts = this.p.chart.timeScale();
    const i = ts.coordinateToLogical(x);
    if (i === null) return null;
    const a = ts.logicalToCoordinate(i);
    const b = ts.logicalToCoordinate((i + 1) as Logical);
    return a === null || b === null || b === a ? null : i + (x - a) / (b - a);
  }

  /** (waktu, harga) -> piksel pane; null bila belum bisa dihitung (belum ada data/skala). */
  toScreen(pt: DPt): S | null {
    const p = this.p;
    const tf = this.env.tf();
    if (!p || !tf) return null;
    const l = timeToLogical(this.env.bars(), tf, pt.t);
    if (l === null) return null;
    const x = this.lx(l);
    const y = p.series.priceToCoordinate(pt.p);
    return x === null || y === null ? null : { x, y };
  }

  /** Piksel pane -> (waktu, harga). */
  fromScreen(x: number, y: number): DPt | null {
    const p = this.p;
    const tf = this.env.tf();
    if (!p || !tf) return null;
    const l = this.xl(x);
    const price = p.series.coordinateToPrice(y);
    if (l === null || price === null) return null;
    const t = logicalToTime(this.env.bars(), tf, l);
    return t === null ? null : { t: Math.round(t), p: price };
  }

  /**
   * Magnet: titik ditarik ke harga O/H/L/C (tipe chart yang tampil) milik bar terdekat bila jaraknya <= SNAP_PX (vertikal);
   * waktunya ikut ke pusat bar itu. vline: waktu SELALU ke pusat bar (harga tak relevan). Di luar data / terlalu jauh = titik bebas.
   */
  snap(x: number, y: number, kind: DrawKind): DPt | null {
    const raw = this.fromScreen(x, y);
    const p = this.p;
    if (!raw || !p) return raw;
    const l = this.xl(x);
    const i = l === null ? -1 : Math.round(l);
    const c = this.env.bars()[i];
    if (!c) return raw;
    const t = c.time / 1000;
    if (kind === 'vline') return { t, p: raw.p };
    let best: number | null = null;
    let bd = SNAP_PX;
    for (const v of this.env.snapVals(i) ?? []) {
      const yy = p.series.priceToCoordinate(v);
      if (yy === null) continue;
      const d = Math.abs(yy - y);
      if (d <= bd) {
        bd = d;
        best = v;
      }
    }
    return best === null ? raw : { t, p: best };
  }

  /** Titik gambar dalam piksel pane; null bila ada yang belum bisa dihitung. */
  screenPts(pts: DPt[]): S[] | null {
    const out: S[] = [];
    for (const pt of pts) {
      const s = this.toScreen(pt);
      if (!s) return null;
      out.push(s);
    }
    return out;
  }

  private lvLines(lv: Array<[number, string]>, at: (r: number) => number): Lv[] | null {
    if (!this.p) return null;
    const out: Lv[] = [];
    for (const [r, color] of lv) {
      const price = at(r);
      const y = this.p.series.priceToCoordinate(price);
      if (y === null) return null;
      out.push({ r, color, price, y });
    }
    return out;
  }

  /** Level fib retracement: HARGA linear dari titik 2 (level 0) ke titik 1 (level 1), y lewat priceToCoordinate (Log/% ikut skala); null bila belum bisa dihitung. */
  fibLines(pts: DPt[]): Lv[] | null {
    return pts.length < 2 ? null : this.lvLines(FIB_LV, r => pts[1].p + (pts[0].p - pts[1].p) * r);
  }

  /** Level fib extension: harga titik 3 + (titik 2 - titik 1) x rasio (level 0 di titik 3); null bila belum bisa dihitung. */
  fibExtLines(pts: DPt[]): Lv[] | null {
    return pts.length < 3 ? null : this.lvLines(FIBEXT_LV, r => pts[2].p + (pts[1].p - pts[0].p) * r);
  }

  private mc: Ctx | null = null;

  /** Lebar teks (px) dengan huruf TEXT_FONT. */
  textW(t: string): number {
    if (!this.mc) this.mc = document.createElement('canvas').getContext('2d');
    const c = this.mc;
    if (!c) return t.length * 8;
    c.font = TEXT_FONT;
    return c.measureText(t).width;
  }

  /** Teks measure: [selisih harga (persen) tick, "N bar, rentang waktu"]; null bila belum bisa dihitung. */
  measureText(pts: DPt[]): string[] | null {
    const tf = this.env.tf();
    if (pts.length < 2 || !tf) return null;
    const [a, b] = pts;
    const la = timeToLogical(this.env.bars(), tf, a.t);
    const lb = timeToLogical(this.env.bars(), tf, b.t);
    if (la === null || lb === null) return null;
    const dp = b.p - a.p;
    const tick = this.env.tick();
    const n = Math.round(Math.abs(lb - la));
    const head = `${dp < 0 ? '-' : '+'}${fmtNum(Math.abs(dp), this.env.dec())} (${fmtPct(a.p ? (dp / a.p) * 100 : NaN)})`;
    return [tick > 0 ? `${head} ${Math.round(Math.abs(dp) / tick)}` : head, `${n} ${n === 1 ? 'bar' : 'bars'}, ${spanText(b.t - a.t)}`];
  }

  /** Label berisi teks (latar warna, huruf putih) di atas/bawah y, terpusat di cx dan dijepit ke pane. */
  private tag(ctx: Ctx, size: Size, T: string[], color: string, cx: number, y: number, above: boolean): void {
    ctx.save();
    ctx.setLineDash([]);
    ctx.font = '12px system-ui, Roboto, sans-serif';
    ctx.textBaseline = 'middle';
    const pad = 7;
    const lh = 16;
    const w = Math.max(...T.map(t => ctx.measureText(t).width)) + pad * 2;
    const hh = T.length * lh + pad;
    const bx = Math.max(4, Math.min(size.width - w - 4, cx - w / 2));
    const by = Math.max(4, Math.min(size.height - hh - 4, above ? y - hh - 6 : y + 6));
    ctx.fillStyle = color;
    rrect(ctx, bx, by, w, hh, 6);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    T.forEach((t, i) => ctx.fillText(t, bx + pad, by + pad / 2 + lh * (i + 0.5)));
    ctx.restore();
  }

  /** Jarak (px) dari q ke badan gambar (fill=false: bagian dalam bangun berisi tidak dihitung); Infinity bila belum bisa dihitung / jenis belum didukung. Tiap alat baru menambah satu case. */
  dist(d: Drawing, q: S, fill = true): number {
    if (d.hide || this.env.key() !== this.store.key) return Infinity;
    const P = this.screenPts(d.pts);
    if (!P) return Infinity;
    switch (d.kind) {
      case 'trend':
      case 'arrow':
        return segDist(q, P[0], P[1]);
      case 'extended':
        return Math.min(segDist(q, P[0], P[1], Infinity), segDist(q, P[1], P[0], Infinity));
      case 'ray':
        return segDist(q, P[0], P[1], Infinity);
      case 'hline':
        return Math.abs(q.y - P[0].y);
      case 'vline':
        return Math.abs(q.x - P[0].x);
      case 'brush':
        return Math.min(...P.slice(1).map((s, i) => segDist(q, P[i], s)));
      case 'circle': {
        const r = Math.hypot(P[1].x - P[0].x, P[1].y - P[0].y);
        const c = Math.hypot(q.x - P[0].x, q.y - P[0].y);
        return fill && c <= r ? 0 : Math.abs(c - r);
      }
      case 'rect':
      case 'measure':
        return fill ? rectDist(q, P[0], P[1]) : rectEdge(q, P[0], P[1]);
      case 'channel': {
        const c4 = chanQuad(P);
        if (!c4) return Infinity;
        return fill && inPoly(q, c4) ? 0 : Math.min(segDist(q, c4[0], c4[1]), segDist(q, c4[3], c4[2]));
      }
      case 'fib':
      case 'fibext': {
        const L = d.kind === 'fib' ? this.fibLines(d.pts) : this.fibExtLines(d.pts);
        if (!L) return Infinity;
        const xs = P.map(s => s.x);
        const x0 = Math.min(...xs);
        const x1 = Math.max(...xs);
        const ys = L.map(l => l.y);
        if (fill && q.x >= x0 && q.x <= x1 && q.y >= Math.min(...ys) && q.y <= Math.max(...ys)) return 0;
        const diag = P.slice(1).map((s, i) => segDist(q, P[i], s));
        return Math.min(...diag, ...L.map(l => segDist(q, { x: x0, y: l.y }, { x: x1, y: l.y })));
      }
      case 'text':
        // seluruh kotak teks (+ pegangan di kiri) = badan; tidak ada "garis" tipis yang harus dikenai
        return rectDist(q, { x: P[0].x - 8, y: P[0].y - 11 }, { x: P[0].x + 14 + this.textW(d.txt ?? ''), y: P[0].y + 11 });
      case 'long':
      case 'short': {
        const ys = this.posY(d.pts, d.tps);
        if (!ys) return Infinity;
        const x0 = Math.min(P[0].x, P[1].x);
        const x1 = Math.max(P[0].x, P[1].x);
        const y = ys.map(l => l.y);
        if (fill && q.x >= x0 && q.x <= x1 && q.y >= Math.min(...y) && q.y <= Math.max(...y)) return 0;
        return Math.min(...y.map(v => segDist(q, { x: x0, y: v }, { x: x1, y: v })));
      }
      default:
        return Infinity;
    }
  }

  /** Gambar paling atas yang garis/tepinya kena q (jarak <= tol); kalau tidak ada, yang bagian dalamnya (bangun berisi) kena; atau null. */
  hitBody(q: S, tol: number): Drawing | null {
    const list = this.store.items;
    for (let i = list.length - 1; i >= 0; i--) if (this.dist(list[i], q, false) <= tol) return list[i];
    for (let i = list.length - 1; i >= 0; i--) if (this.dist(list[i], q) === 0) return list[i];
    return null;
  }

  /** Indeks titik gambar terdekat dengan q (<= tol), atau -1. */
  hitPoint(d: Drawing, q: S, tol: number): number {
    const P = this.screenPts(d.pts);
    if (!P) return -1;
    let best = -1;
    let bd = tol;
    handlePts(d.kind, P).forEach((s, i) => {
      const dd = Math.hypot(s.x - q.x, s.y - q.y);
      if (dd <= bd) {
        bd = dd;
        best = i;
      }
    });
    return best;
  }

  /** Pita level fib: isi tipis antar level, garis + label "rasio (harga)" di kiri. */
  private fibDraw(ctx: Ctx, L: Lv[], x0: number, w: number): void {
    const bg = this.env.theme() === 'dark' ? '#000000' : '#FFFFFF';
    for (let i = 1; i < L.length; i++) {
      ctx.fillStyle = rgba(L[i].color, 0.1);
      ctx.fillRect(x0, Math.min(L[i - 1].y, L[i].y), w, Math.abs(L[i].y - L[i - 1].y));
    }
    ctx.font = '11px system-ui, Roboto, sans-serif';
    ctx.textBaseline = 'bottom';
    for (const l of L) {
      ctx.lineWidth = 1;
      ctx.strokeStyle = l.color;
      line(ctx, { x: x0, y: l.y }, { x: x0 + w, y: l.y });
      const txt = `${l.r} (${fmtNum(l.price, this.env.dec())})`;
      ctx.lineWidth = 3;
      ctx.strokeStyle = bg;
      ctx.strokeText(txt, x0 + 4, l.y - 2);
      ctx.fillStyle = l.color;
      ctx.fillText(txt, x0 + 4, l.y - 2);
    }
  }

  /** Garis putus-putus tipis melewati titik-titik (garis bantu fib). */
  private dashed(ctx: Ctx, color: string, P: S[]): void {
    ctx.save();
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = color;
    ctx.beginPath();
    P.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    ctx.stroke();
    ctx.restore();
  }

  /** Level posisi + y layar; null bila belum bisa dihitung. */
  private posY(pts: DPt[], tps?: number): Array<PosLv & { y: number }> | null {
    const out: Array<PosLv & { y: number }> = [];
    for (const l of posLevels(pts, tps)) {
      const y = this.p.series.priceToCoordinate(l.price);
      if (y === null) return null;
      out.push({ ...l, y });
    }
    return out;
  }

  /** Titik posisi yang baku: mulai di kiri, lebar minimal 60 px (bawaan 140 px), SL di sisi yang benar. */
  posNorm(kind: DrawKind, pts: DPt[]): DPt[] {
    const a = this.toScreen(pts[0]);
    const b = this.toScreen(pts[1]);
    if (!a || !b) return pts;
    let end = pts[1].t;
    if (b.x - a.x < 60) end = this.fromScreen(a.x + 140, a.y)?.t ?? end;
    return [{ ...pts[0] }, { t: end, p: stopPrice(kind, pts[0].p, pts[1].p, this.env.tick()) }];
  }

  /** Kotak profit (biru) + rugi (abu), garis SL/Entry/TP dengan label kiri. */
  private posDraw(ctx: Ctx, pts: DPt[], tps: number | undefined, P: S[]): void {
    const L = this.posY(pts, tps);
    if (!L) return;
    const dark = this.env.theme() === 'dark';
    const x = Math.min(P[0].x, P[1].x);
    const w = Math.abs(P[1].x - P[0].x);
    const sl = L[0];
    const entry = L[1];
    const top = L[L.length - 1];
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(41,98,255,0.20)';
    ctx.fillRect(x, Math.min(entry.y, top.y), w, Math.abs(top.y - entry.y));
    ctx.fillStyle = 'rgba(120,123,134,0.30)';
    ctx.fillRect(x, Math.min(entry.y, sl.y), w, Math.abs(sl.y - entry.y));
    ctx.font = '12px system-ui, Roboto, sans-serif';
    ctx.textBaseline = 'bottom';
    ctx.lineWidth = 1;
    ctx.strokeStyle = dark ? '#D1D4DC' : '#131722';
    ctx.fillStyle = dark ? '#FFFFFF' : '#000000';
    for (const l of L) {
      line(ctx, { x, y: l.y }, { x: x + w, y: l.y });
      const info = l.r === 0 ? '' : `  ${l.r > 0 ? `${l.r}R` : '-1R'}  ${l.pct > 0 ? '+' : ''}${fmtNum(l.pct, 2)}%`;
      ctx.fillText(l.name + info, x + 6, l.y - 3);
    }
  }

  private paint(ctx: Ctx, size: Size): void {
    if (this.hideAll || this.env.key() !== this.store.key) return;
    const cur = this.cur;
    const list = this.store.items;
    if (!list.length && !cur) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const d of list) if (!d.hide) this.one(ctx, size, d, d.id === this.sel, false);
    if (cur) {
      let pts = cur.float ? [...cur.pts, cur.float] : cur.pts;
      if (isPos(cur.kind) && pts.length > 1) pts = this.posNorm(cur.kind, pts);
      this.one(ctx, size, { kind: cur.kind, pts }, true, true);
    }
    ctx.restore();
  }

  /** ghost = gambar yang sedang dibuat (boleh kurang titik). */
  private one(ctx: Ctx, size: Size, d: { kind: DrawKind; pts: DPt[]; txt?: string; style?: DStyle; tps?: number }, handles: boolean, ghost: boolean): void {
    const { kind, pts } = d;
    const P: S[] = [];
    for (const pt of pts) {
      const s = this.toScreen(pt);
      if (s) P.push(s);
      else if (!ghost) return;
    }
    if (!P.length) return;
    const sty = styleOf(kind, d.style);
    ctx.strokeStyle = sty.color;
    ctx.fillStyle = sty.color;
    ctx.lineWidth = sty.w;
    ctx.setLineDash(sty.dash);
    // alat 1 titik: pratinjau + pegangan memakai titik TERAKHIR (mengikuti jari)
    const last = P[P.length - 1];
    switch (kind) {
      case 'trend':
        if (P.length > 1) line(ctx, P[0], P[1]);
        break;
      case 'extended':
        if (P.length > 1) line(ctx, rayEnd(P[1], P[0], size), rayEnd(P[0], P[1], size));
        break;
      case 'arrow':
        if (P.length > 1) {
          const [a, b] = P;
          line(ctx, a, b);
          const ang = Math.atan2(b.y - a.y, b.x - a.x);
          for (const s of [-0.45, 0.45]) line(ctx, b, { x: b.x - 12 * Math.cos(ang + s), y: b.y - 12 * Math.sin(ang + s) });
        }
        break;
      case 'ray':
        if (P.length > 1) line(ctx, P[0], rayEnd(P[0], P[1], size));
        break;
      case 'hline':
        line(ctx, { x: 0, y: last.y }, { x: size.width, y: last.y });
        break;
      case 'vline':
        line(ctx, { x: last.x, y: 0 }, { x: last.x, y: size.height });
        break;
      case 'brush':
        ctx.beginPath();
        P.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
        ctx.stroke();
        break;
      case 'circle':
        if (P.length > 1) {
          ctx.beginPath();
          ctx.arc(P[0].x, P[0].y, Math.hypot(P[1].x - P[0].x, P[1].y - P[0].y), 0, Math.PI * 2);
          if (sty.fill) {
            ctx.fillStyle = sty.fill;
            ctx.fill();
          }
          ctx.stroke();
        }
        break;
      case 'zoom':
      case 'rect':
        if (P.length > 1) {
          const x = Math.min(P[0].x, P[1].x);
          const y = Math.min(P[0].y, P[1].y);
          const w = Math.abs(P[1].x - P[0].x);
          const hh = Math.abs(P[1].y - P[0].y);
          if (sty.fill) {
            ctx.fillStyle = sty.fill;
            ctx.fillRect(x, y, w, hh);
          }
          ctx.strokeRect(x, y, w, hh);
        }
        break;
      case 'channel': {
        if (P.length < 2) break;
        const c4 = chanQuad(P);
        if (!c4) {
          line(ctx, P[0], P[1]);
          break;
        }
        if (sty.fill) {
          ctx.fillStyle = sty.fill;
          ctx.beginPath();
          ctx.moveTo(c4[0].x, c4[0].y);
          for (let i = 1; i < 4; i++) ctx.lineTo(c4[i].x, c4[i].y);
          ctx.closePath();
          ctx.fill();
        }
        line(ctx, c4[0], c4[1]);
        line(ctx, c4[3], c4[2]);
        ctx.save();
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 1;
        line(ctx, { x: (c4[0].x + c4[3].x) / 2, y: (c4[0].y + c4[3].y) / 2 }, { x: (c4[1].x + c4[2].x) / 2, y: (c4[1].y + c4[2].y) / 2 });
        ctx.restore();
        break;
      }
      case 'fib': {
        if (P.length < 2) break;
        const L = this.fibLines(pts);
        if (!L) break;
        this.fibDraw(ctx, L, Math.min(P[0].x, P[1].x), Math.abs(P[1].x - P[0].x));
        this.dashed(ctx, sty.color, P);
        break;
      }
      case 'fibext': {
        if (P.length < 2) break;
        const L = P.length > 2 ? this.fibExtLines(pts) : null;
        if (L) {
          const xs = P.map(q => q.x);
          this.fibDraw(ctx, L, Math.min(...xs), Math.max(...xs) - Math.min(...xs));
        }
        this.dashed(ctx, sty.color, P);
        break;
      }
      case 'measure': {
        if (P.length < 2) break;
        const up = pts[1].p >= pts[0].p;
        const col = up ? MEAS_UP : MEAS_DN;
        const x = Math.min(P[0].x, P[1].x);
        const y = Math.min(P[0].y, P[1].y);
        const w = Math.abs(P[1].x - P[0].x);
        const hh = Math.abs(P[1].y - P[0].y);
        ctx.fillStyle = rgba(col, 0.16);
        ctx.fillRect(x, y, w, hh);
        ctx.strokeStyle = col;
        ctx.lineWidth = 1;
        arrow(ctx, { x: x + w / 2, y: P[0].y }, { x: x + w / 2, y: P[1].y });
        arrow(ctx, { x: P[0].x, y: y + hh / 2 }, { x: P[1].x, y: y + hh / 2 });
        const T = this.measureText(pts);
        if (T) this.tag(ctx, size, T, col, x + w / 2, up ? y : y + hh, up);
        break;
      }
      case 'text': {
        const t = d.txt ?? (ghost ? 'Text' : '');
        if (!t) break;
        ctx.font = TEXT_FONT;
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3;
        ctx.strokeStyle = this.env.theme() === 'dark' ? '#000000' : '#FFFFFF';
        ctx.strokeText(t, last.x + 8, last.y);
        ctx.fillStyle = sty.color;
        ctx.fillText(t, last.x + 8, last.y);
        break;
      }
      case 'long':
      case 'short':
        if (P.length > 1) this.posDraw(ctx, pts, d.tps, P);
        break;
      default:
        break;
    }
    if (handles) {
      ctx.setLineDash([]);
      const bg = this.env.theme() === 'dark' ? '#000000' : '#FFFFFF';
      for (const q of NEED[kind] === 1 ? [last] : handlePts(kind, P)) dot(ctx, q, sty.color, bg);
    }
  }
}
