import { isPos, posLevels, stopPrice } from './position';
import type { PosLv } from './position';
import { PriceScaleMode } from 'lightweight-charts';
import type { ISeriesPrimitive, ISeriesPrimitiveAxisView, Logical, Time } from 'lightweight-charts';
import type { ThemeName } from './chart';
import { NEED, logicalToTime, regression, spanText, timeToLogical, volProfile } from './draw';
import type { DPt, DStyle, DrawKind, Drawing, DrawStore } from './draw';
import type { Candle, TF } from './types';
import { dateLocale, fmtNum, fmtPct, fmtPx } from './util';

export interface S {
  x: number;
  y: number;
}

/** Gambar yang sedang dibuat: titik tetap + titik mengambang (mengikuti jari/kursor). */
export interface Cur {
  kind: DrawKind;
  pts: DPt[];
  float: DPt | null;
  /** Isi teks/emoji yang sudah dipilih sebelum titik ditaruh (sticker). */
  txt?: string;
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
  hray: { color: '#FF9800', w: 2 },
  path: { color: '#2962FF', w: 2 },
  polyline: { color: '#089981', w: 2 },
  triangle: { color: '#2962FF', w: 2, fill: 'rgba(41,98,255,0.12)' },
  curve: { color: '#9C27B0', w: 2 },
  ellipse: { color: '#2962FF', w: 2, fill: 'rgba(41,98,255,0.12)' },
  pitchfork: { color: '#089981', w: 1, fill: 'rgba(8,153,129,0.08)' },
  xabcd: { color: '#F23645', w: 1, fill: 'rgba(242,54,69,0.07)' },
  abcd: { color: '#2962FF', w: 1, fill: 'rgba(41,98,255,0.07)' },
  cypher: { color: '#FF9800', w: 1, fill: 'rgba(255,152,0,0.07)' },
  headshoulders: { color: '#9C27B0', w: 1, fill: 'rgba(156,39,176,0.07)' },
  elliott: { color: '#089981', w: 1 },
  elliottabc: { color: '#F23645', w: 1 },
  sticker: { color: '#2962FF', w: 1 },
  note: { color: '#B8860B', w: 1, fill: 'rgba(255,193,7,0.28)' },
  pricelabel: { color: '#2962FF', w: 1 },
  volprofile: { color: '#2962FF', w: 1, fill: 'rgba(41,98,255,0.10)' },
  fibchannel: { color: '#787B86', w: 1 },
  regression: { color: '#2962FF', w: 1, fill: 'rgba(41,98,255,0.08)' },
  trendangle: { color: '#2962FF', w: 2 }, crossline: { color: '#787B86', w: 1 },
  flattopbottom: { color: '#2962FF', w: 2, fill: 'rgba(41,98,255,0.10)' }, disjointchannel: { color: '#2962FF', w: 2, fill: 'rgba(41,98,255,0.08)' },
  fibtimezone: { color: '#787B86', w: 1 }, fibspeedfan: { color: '#787B86', w: 1 }, fibcircles: { color: '#787B86', w: 1 },
  fibarcs: { color: '#787B86', w: 1 }, fibwedge: { color: '#787B86', w: 1, fill: 'rgba(120,123,134,0.10)' },
  pitchfan: { color: '#089981', w: 1 }, gannbox: { color: '#9C27B0', w: 1, fill: 'rgba(156,39,176,0.06)' }, gannfan: { color: '#9C27B0', w: 1 },
  threedrives: { color: '#F23645', w: 2, fill: 'rgba(242,54,69,0.06)' }, cycliclines: { color: '#787B86', w: 1 },
  timecycles: { color: '#089981', w: 2 }, sine: { color: '#9C27B0', w: 2 },
  forecast: { color: '#089981', w: 2, fill: 'rgba(8,153,129,0.10)' }, projection: { color: '#2962FF', w: 2 },
  anchoredvwap: { color: '#FF9800', w: 2 }, anchoredvolprofile: { color: '#2962FF', w: 1, fill: 'rgba(41,98,255,0.10)' },
  pricerange: { color: '#2962FF', w: 1, fill: 'rgba(41,98,255,0.14)' }, daterange: { color: '#2962FF', w: 1, fill: 'rgba(41,98,255,0.14)' },
  datepricerange: { color: '#2962FF', w: 1, fill: 'rgba(41,98,255,0.14)' },
  rotatedrect: { color: '#2962FF', w: 2, fill: 'rgba(41,98,255,0.12)' }, doublecurve: { color: '#9C27B0', w: 2, fill: 'rgba(156,39,176,0.12)' },
  highlighter: { color: '#FFC107', w: 4 }, arrowup: { color: '#089981', w: 1 }, arrowdown: { color: '#F23645', w: 1 },
  anchoredtext: { color: '#2962FF', w: 1 }, anchorednote: { color: '#B8860B', w: 1, fill: 'rgba(255,193,7,0.28)' },
  callout: { color: '#2962FF', w: 1, fill: 'rgba(41,98,255,0.14)' }, balloon: { color: '#2962FF', w: 1, fill: 'rgba(41,98,255,0.14)' },
  signpost: { color: '#2962FF', w: 2, fill: 'rgba(41,98,255,0.14)' }, flag: { color: '#F23645', w: 2 },
  table: { color: '#2962FF', w: 1, fill: 'rgba(41,98,255,0.08)' },
};

/** Alat yang warna/tebal/jenis garisnya bisa diubah (fib & measure memakai warna tetap per level/arah). */
export const STYLABLE: ReadonlySet<DrawKind> = new Set<DrawKind>([
  'trend', 'extended', 'arrow', 'ray', 'hline', 'vline', 'rect', 'channel', 'text', 'brush', 'circle',
  'hray', 'path', 'polyline', 'triangle', 'curve', 'ellipse', 'pitchfork', 'xabcd', 'abcd', 'cypher', 'headshoulders',
  'elliott', 'elliottabc', 'sticker', 'note', 'pricelabel', 'volprofile', 'fibchannel', 'regression',
  'trendangle', 'crossline', 'flattopbottom', 'disjointchannel', 'fibtimezone', 'fibspeedfan', 'fibcircles', 'fibarcs', 'fibwedge',
  'pitchfan', 'gannbox', 'gannfan', 'threedrives', 'cycliclines', 'timecycles', 'sine', 'forecast', 'projection',
  'anchoredvwap', 'anchoredvolprofile', 'pricerange', 'daterange', 'datepricerange', 'rotatedrect', 'doublecurve', 'highlighter',
  'arrowup', 'arrowdown', 'anchoredtext', 'anchorednote', 'callout', 'balloon', 'signpost', 'flag', 'table',
]);
/** Alat yang isinya bisa dimatikan/dinyalakan (fill). */
export const FILLABLE: ReadonlySet<DrawKind> = new Set<DrawKind>(['rect', 'channel', 'circle', 'triangle', 'ellipse', 'pitchfork', 'xabcd', 'abcd', 'cypher', 'headshoulders', 'note', 'volprofile', 'regression', 'flattopbottom', 'disjointchannel', 'fibwedge', 'gannbox', 'threedrives', 'forecast', 'anchoredvolprofile', 'pricerange', 'daterange', 'datepricerange', 'rotatedrect', 'doublecurve', 'anchorednote', 'callout', 'balloon', 'signpost', 'table']);
/** Label titik pola. */
export const PATTERN_LABELS: Partial<Record<DrawKind, string[]>> = {
  xabcd: ['X', 'A', 'B', 'C', 'D'], cypher: ['X', 'A', 'B', 'C', 'D'], abcd: ['A', 'B', 'C', 'D'],
  elliott: ['1', '2', '3', '4', '5'], elliottabc: ['A', 'B', 'C'], headshoulders: ['LS', '', 'H', '', 'RS'], threedrives: ['', '1', '', '2', '', '3', ''],
};
export const DASHES: number[][] = [[], [8, 6], [2, 5]];

export function styleOf(kind: DrawKind, st?: DStyle): { color: string; w: number; dash: number[]; fill?: string; opacity: number; size?: number; tcolor: string; bold: boolean; italic: boolean; tbg: boolean } {
  const base = STYLE[kind];
  const color = st?.color ?? base.color;
  const fill = base.fill && st?.fill !== false ? (st?.color ? rgba(color, 0.12) : base.fill) : undefined;
  return { color, w: st?.width ?? base.w, dash: DASHES[st?.dash ?? 0], fill, opacity: st?.opacity ?? 1, size: st?.size, tcolor: st?.tcolor ?? color, bold: st?.bold !== false, italic: !!st?.italic, tbg: !!st?.tbg };
}

type Ctx = CanvasRenderingContext2D;
type Size = { width: number; height: number };

const line = (c: Ctx, a: S, b: S): void => {
  c.beginPath();
  c.moveTo(a.x, a.y);
  c.lineTo(b.x, b.y);
  c.stroke();
};

/* Handle spec: lingkaran putih border biru diameter 10px (kode sendiri). */
const dot = (c: Ctx, q: S): void => {
  c.beginPath();
  c.arc(q.x, q.y, 5, 0, Math.PI * 2);
  c.fillStyle = '#FFFFFF';
  c.fill();
  c.lineWidth = 1.6;
  c.strokeStyle = '#2962FF';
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

/** Jarak q ke garis patah-patah lewat P (px). */
export function polyDist(q: S, P: S[]): number {
  if (P.length < 2) return P.length ? Math.hypot(q.x - P[0].x, q.y - P[0].y) : Infinity;
  return Math.min(...P.slice(1).map((s, i) => segDist(q, P[i], s)));
}

/** Titik-titik kurva kuadratik a -> b dengan kontrol c (disampel untuk hit-test). */
export function curvePts(a: S, b: S, c: S, n = 24): S[] {
  const out: S[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    out.push({ x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y });
  }
  return out;
}

/** Garis pitchfork: [median dari P0 lewat tengah P1-P2, sejajar lewat P1, sejajar lewat P2] sebagai pasangan titik arah. */
export function forkLines(P: S[]): Array<[S, S]> | null {
  if (P.length < 3) return null;
  const mid = { x: (P[1].x + P[2].x) / 2, y: (P[1].y + P[2].y) / 2 };
  const dx = mid.x - P[0].x;
  const dy = mid.y - P[0].y;
  if (!dx && !dy) return null;
  return [[P[0], mid], [P[1], { x: P[1].x + dx, y: P[1].y + dy }], [P[2], { x: P[2].x + dx, y: P[2].y + dy }]];
}


/** Persegi diputar: P0-P1 sisi dasar, P2 menentukan lebar tegak lurus sisi itu. */
export function rotRect(P: S[]): S[] | null {
  if (P.length < 3) return null;
  const dx = P[1].x - P[0].x; const dy = P[1].y - P[0].y; const l2 = dx * dx + dy * dy;
  if (!l2) return null;
  const k = ((P[2].x - P[0].x) * -dy + (P[2].y - P[0].y) * dx) / l2;
  const off = { x: -dy * k, y: dx * k };
  return [P[0], P[1], { x: P[1].x + off.x, y: P[1].y + off.y }, { x: P[0].x + off.x, y: P[0].y + off.y }];
}
/** Sampel gelombang sinus satu periode penuh P0->P1 (amplitudo = selisih y). */
export function sinePts(P: S[], n = 48): S[] {
  if (P.length < 2) return P;
  const out: S[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n; out.push({ x: P[0].x + (P[1].x - P[0].x) * t, y: P[0].y + (P[1].y - P[0].y) * Math.sin(t * Math.PI * 2) }); }
  return out;
}
/** x garis siklik: spasi |x1-x0|, diulang menutupi lebar pane (maks 80 garis). */
export function cycleXs(P: S[], w: number): number[] {
  if (P.length < 2) return P.length ? [P[0].x] : [];
  const sp = Math.abs(P[1].x - P[0].x);
  if (sp < 4) return [P[0].x, P[1].x];
  const out: number[] = [];
  for (let x = P[0].x - Math.ceil((P[0].x + sp) / sp) * sp; x <= w && out.length < 80; x += sp) if (x >= -sp) out.push(x);
  return out;
}
export type MagnetMode = 'weak' | 'strong' | 'indicators';

/** Posisi pegangan (px): rect 8 handle (0,1 asli, 2,3 sudut maya, 4-7 tengah tepi); alat lain = titiknya. */
export function handlePts(kind: DrawKind, P: S[]): S[] {
  // posisi: 0 = entry (kiri), 1 = SL (kiri), 2 = lebar (kanan, setinggi entry)
  if (isPos(kind) && P.length > 1) return [P[0], { x: P[0].x, y: P[1].y }, { x: P[1].x, y: P[0].y }];
  if (kind === 'brush' || kind === 'highlighter') return []; // hanya digeser utuh
  if (kind === 'rect' && P.length > 1) {
    const [a, b] = P;
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    // 8 handle: 0,1 titik asli; 2,3 sudut maya; 4 atas, 5 bawah, 6 kiri, 7 kanan (tengah tepi)
    return [a, b, { x: a.x, y: b.y }, { x: b.x, y: a.y }, { x: mx, y: Math.min(a.y, b.y) }, { x: mx, y: Math.max(a.y, b.y) }, { x: Math.min(a.x, b.x), y: my }, { x: Math.max(a.x, b.x), y: my }];
  }
  return P;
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
  /** Magnet weak = menempel hanya bila dekat (SNAP_PX); strong = selalu ke O/H/L/C terdekat bar terdekat. Aktif/tidaknya magnet diatur DrawController.magnet. */
  magnetMode: MagnetMode = 'weak';
  setMagnetMode(m: MagnetMode): void { this.magnetMode = m; }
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

  /** Tampil di TF aktif? hide = tidak; vis kosong = semua TF; TF belum diketahui = tampil. */
  visibleOn(d: { hide?: boolean; vis?: string[] }): boolean {
    if (d.hide) return false;
    if (!d.vis?.length) return true;
    const tf = this.env.tf();
    return !tf || d.vis.includes(tf.id);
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
      if (!this.visibleOn(d)) continue;
      if ((d.kind === 'hline' || d.kind === 'hray' || d.kind === 'pricelabel' || d.kind === 'crossline') && d.pts[0]) add(d.pts[0].p);
      else if (isPos(d.kind)) for (const l of posLevels(d.pts, d.tps)) add(l.price);
    }
    const sel = this.sel ? this.store.items.find(d => d.id === this.sel) : null;
    if (sel && this.visibleOn(sel) && sel.kind !== 'vline' && !isPos(sel.kind)) for (const q of sel.pts) add(q.p);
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

  /** Pil tanggal di sumbu waktu: titik gambar terpilih / sedang dibuat (+ garis vertikal). */
  timeAxisViews(): readonly ISeriesPrimitiveAxisView[] {
    if (this.hideAll || this.env.key() !== this.store.key) return [];
    const pts: DPt[] = [];
    const sel = this.sel ? this.store.items.find(d => d.id === this.sel) : null;
    if (sel && this.visibleOn(sel) && sel.kind !== 'hline' && sel.kind !== 'hray') pts.push(...sel.pts);
    if (this.cur && this.cur.kind !== 'hline' && this.cur.kind !== 'hray') {
      pts.push(...this.cur.pts);
      if (this.cur.float) pts.push(this.cur.float);
    }
    const seen = new Set<string>();
    const out: ISeriesPrimitiveAxisView[] = [];
    for (const q of pts) {
      const sp = this.toScreen(q);
      if (!sp) continue;
      const text = new Date(q.t * 1000).toLocaleString(dateLocale(), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
      const key = `${Math.round(sp.x)}|${text}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const tc = tagColors(this.env.theme());
      out.push({ coordinate: () => sp.x, text: () => text, textColor: () => tc.fg, backColor: () => tc.bg, visible: () => true });
    }
    return out;
  }

  tick(): number {
    return this.env.tick();
  }

  /** Id TF aktif (bar yang tampil), null bila belum ada data. */
  tfId(): string | null {
    return this.env.tf()?.id ?? null;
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
    let bd = this.magnetMode === 'strong' ? Infinity : SNAP_PX;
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


  /** Baris tabel dari txt: baris dipisah newline/';', sel dipisah '|'. */
  tableRows(txt?: string): string[][] {
    const rows = (txt || 'A|B;1|2').split(/[\n;]/).slice(0, 8).map(r => r.split('|').slice(0, 6).map(c => c.trim() || ' '));
    const n = Math.max(...rows.map(r => r.length));
    return rows.map(r => [...r, ...Array(n - r.length).fill(' ')]);
  }
  tableBox(txt: string | undefined, size = 13): { w: number; h: number; rows: string[][]; cw: number[] } {
    const rows = this.tableRows(txt);
    const cw = rows[0].map((_, i) => Math.max(...rows.map(r => this.textW(r[i]))) * (size / 14) + 16);
    return { w: cw.reduce((a, b) => a + b, 0), h: rows.length * (size + 9), rows, cw };
  }
  /** Titik layar garis VWAP jangkar: kumulatif typical-price x volume dari bar pertama >= waktu jangkar s.d. bar terakhir (disampel maks ~400 titik). null bila tak ada volume. */
  anchoredVwapPts(pts: DPt[]): S[] | null {
    const bars = this.env.bars();
    const t0 = (pts[0]?.t ?? 0) * 1000;
    let i0 = bars.findIndex(c => c.time >= t0);
    if (i0 < 0) i0 = bars.length - 1;
    if (i0 < 0) return null;
    const step = Math.max(1, Math.ceil((bars.length - i0) / 400));
    let pv = 0; let vol = 0; const out: S[] = [];
    for (let i = i0; i < bars.length; i++) {
      const c = bars[i]; const v = Number.isFinite(c.volume) && c.volume > 0 ? c.volume : 0;
      pv += ((c.high + c.low + c.close) / 3) * v; vol += v;
      if (vol > 0 && ((i - i0) % step === 0 || i === bars.length - 1)) {
        const s = this.toScreen({ t: c.time / 1000, p: pv / vol });
        if (s) out.push(s);
      }
    }
    return vol > 0 && out.length ? out : null;
  }
  /** Profil volume jangkar: dari waktu jangkar ke bar terakhir. */
  anchoredProfile(pts: DPt[]) {
    const bars = this.env.bars();
    if (!bars.length || !pts[0]) return null;
    return volProfile(bars, pts[0].t, bars[bars.length - 1].time / 1000, 24);
  }

  /** Jarak (px) dari q ke badan gambar (fill=false: bagian dalam bangun berisi tidak dihitung); Infinity bila belum bisa dihitung / jenis belum didukung. Tiap alat baru menambah satu case. */
  dist(d: Drawing, q: S, fill = true): number {
    if (!this.visibleOn(d) || this.env.key() !== this.store.key) return Infinity;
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
      case 'hray':
        return segDist(q, P[0], { x: P[0].x + 1, y: P[0].y }, Infinity);
      case 'path':
      case 'polyline':
      case 'xabcd':
      case 'abcd':
      case 'cypher':
      case 'elliott':
      case 'elliottabc': {
        const edge = polyDist(q, P);
        // pola tertutup semu: bagian dalam poligon titik-titiknya ikut badan (fill)
        return fill && P.length > 2 && d.kind !== 'path' && d.kind !== 'polyline' && inPoly(q, P) ? 0 : edge;
      }
      case 'headshoulders':
        return Math.min(polyDist(q, P), segDist(q, P[1], P[3]));
      case 'triangle': {
        const edge = Math.min(segDist(q, P[0], P[1]), segDist(q, P[1], P[2]), segDist(q, P[2], P[0]));
        return fill && inPoly(q, P) ? 0 : edge;
      }
      case 'curve':
        return P.length > 2 ? polyDist(q, curvePts(P[0], P[1], P[2])) : polyDist(q, P);
      case 'ellipse': {
        const cx = (P[0].x + P[1].x) / 2;
        const cy = (P[0].y + P[1].y) / 2;
        const rx = Math.max(1, Math.abs(P[1].x - P[0].x) / 2);
        const ry = Math.max(1, Math.abs(P[1].y - P[0].y) / 2);
        const v = Math.hypot((q.x - cx) / rx, (q.y - cy) / ry);
        return fill && v <= 1 ? 0 : Math.abs(v - 1) * Math.min(rx, ry);
      }
      case 'pitchfork': {
        const L = forkLines(P);
        if (!L) return polyDist(q, P);
        return Math.min(...L.map(([a, b]) => segDist(q, a, b, Infinity)));
      }
      case 'fibchannel': {
        const c4 = chanQuad(P);
        if (!c4) return polyDist(q, P);
        if (fill && inPoly(q, c4)) return 0;
        return Math.min(...FIB_LV.map(([r]) => segDist(q,
          { x: c4[0].x + (c4[3].x - c4[0].x) * r, y: c4[0].y + (c4[3].y - c4[0].y) * r },
          { x: c4[1].x + (c4[2].x - c4[1].x) * r, y: c4[1].y + (c4[2].y - c4[1].y) * r })));
      }
      case 'volprofile':
      case 'regression':
        return fill ? rectDist(q, P[0], P[1]) : rectEdge(q, P[0], P[1]);
      case 'sticker': {
        const half = (d.style?.size ?? 28) * 0.75;
        return rectDist(q, { x: P[0].x - half, y: P[0].y - half }, { x: P[0].x + half, y: P[0].y + half });
      }
      case 'note': {
        const b = this.noteBox(d.txt ?? '', d.style?.size);
        return rectDist(q, P[0], { x: P[0].x + b.w, y: P[0].y + b.h });
      }
      case 'pricelabel': {
        const w = this.textW(this.priceLabelText(d)) + 20;
        return rectDist(q, { x: P[0].x, y: P[0].y - 12 }, { x: P[0].x + w, y: P[0].y + 12 });
      }

      case 'trendangle':
        return P.length > 1 ? Math.min(segDist(q, P[0], P[1]), segDist(q, P[0], { x: P[1].x, y: P[0].y })) : Math.hypot(q.x - P[0].x, q.y - P[0].y);
      case 'crossline':
        return Math.min(Math.abs(q.y - P[0].y), Math.abs(q.x - P[0].x));
      case 'flattopbottom': {
        if (P.length < 3) return polyDist(q, P);
        const quad = [P[0], P[1], { x: P[1].x, y: P[2].y }, { x: P[0].x, y: P[2].y }];
        return fill && inPoly(q, quad) ? 0 : Math.min(segDist(q, P[0], P[1]), segDist(q, quad[3], quad[2]));
      }
      case 'disjointchannel': {
        if (P.length < 4) return polyDist(q, P);
        const quad = [P[0], P[1], P[3], P[2]];
        return fill && inPoly(q, quad) ? 0 : Math.min(segDist(q, P[0], P[1]), segDist(q, P[2], P[3]));
      }
      case 'fibtimezone': {
        if (P.length < 2) return Math.abs(q.x - P[0].x);
        const dx = P[1].x - P[0].x;
        return Math.min(...[0, 1, 2, 3, 5, 8, 13, 21].map(n => Math.abs(q.x - (P[0].x + dx * n))));
      }
      case 'fibspeedfan':
      case 'gannfan': {
        if (P.length < 2) return Math.hypot(q.x - P[0].x, q.y - P[0].y);
        const rs = d.kind === 'gannfan' ? [0.125, 0.25, 1 / 3, 0.5, 1, 2, 3, 4, 8] : FIB_LV.map(([r]) => r);
        return Math.min(...rs.map(r => segDist(q, P[0], { x: P[1].x, y: P[0].y + (P[1].y - P[0].y) * r }, Infinity)));
      }
      case 'fibcircles':
      case 'fibarcs': {
        if (P.length < 2) return Math.hypot(q.x - P[0].x, q.y - P[0].y);
        const base = Math.hypot(P[1].x - P[0].x, P[1].y - P[0].y);
        const c = Math.hypot(q.x - P[0].x, q.y - P[0].y);
        const rs = [...FIB_LV.map(([r]) => r).filter(r => r > 0), 1.618];
        if (fill && d.kind === 'fibcircles' && c <= base * 1.618) return 0;
        return Math.min(...rs.map(r => Math.abs(c - base * r)));
      }
      case 'fibwedge':
      case 'pitchfan': {
        if (P.length < 3) return polyDist(q, P);
        if (d.kind === 'pitchfan') return Math.min(...FIB_LV.map(([r]) => segDist(q, P[0], { x: P[1].x + (P[2].x - P[1].x) * r, y: P[1].y + (P[2].y - P[1].y) * r }, Infinity)));
        const a1 = Math.atan2(P[1].y - P[0].y, P[1].x - P[0].x); const a2 = Math.atan2(P[2].y - P[0].y, P[2].x - P[0].x);
        let da = a2 - a1; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
        const rad = Math.max(Math.hypot(P[1].x - P[0].x, P[1].y - P[0].y), Math.hypot(P[2].x - P[0].x, P[2].y - P[0].y));
        return Math.min(...FIB_LV.map(([r]) => { const a = a1 + da * r; return segDist(q, P[0], { x: P[0].x + rad * Math.cos(a), y: P[0].y + rad * Math.sin(a) }); }));
      }
      case 'gannbox': {
        if (P.length < 2) return Math.hypot(q.x - P[0].x, q.y - P[0].y);
        if (fill) return rectDist(q, P[0], P[1]);
        return Math.min(rectEdge(q, P[0], P[1]), segDist(q, P[0], P[1]), segDist(q, { x: P[1].x, y: P[0].y }, { x: P[0].x, y: P[1].y }));
      }
      case 'threedrives': {
        const edge = polyDist(q, P);
        return fill && P.length > 2 && inPoly(q, P) ? 0 : edge;
      }
      case 'cycliclines': {
        const w = this.pane()?.w ?? 0;
        return Math.min(...cycleXs(P, w).map(x => Math.abs(q.x - x)));
      }
      case 'timecycles': {
        if (P.length < 2) return Math.hypot(q.x - P[0].x, q.y - P[0].y);
        const sp = Math.abs(P[1].x - P[0].x); const w = this.pane()?.w ?? 0;
        if (sp < 4) return Math.abs(q.x - P[0].x);
        return Math.min(...cycleXs(P, w).map(x => Math.abs(Math.hypot(q.x - (x + sp / 2), q.y - P[0].y) - sp / 2)));
      }
      case 'sine':
        return polyDist(q, sinePts(P));
      case 'forecast': {
        if (P.length < 2) return Math.hypot(q.x - P[0].x, q.y - P[0].y);
        return Math.min(segDist(q, P[0], P[1]), rectDist(q, P[0], P[1]) === 0 && fill ? 0 : Infinity);
      }
      case 'projection': {
        if (P.length < 3) return polyDist(q, P);
        const tgt = { x: P[2].x + (P[1].x - P[0].x), y: P[2].y + (P[1].y - P[0].y) };
        return Math.min(segDist(q, P[0], P[1]), segDist(q, P[2], tgt));
      }
      case 'anchoredvwap': {
        const L = this.anchoredVwapPts(d.pts);
        return L ? polyDist(q, L) : Math.hypot(q.x - P[0].x, q.y - P[0].y);
      }
      case 'anchoredvolprofile': {
        const w = Math.min(190, Math.max(60, (this.pane()?.w ?? 0) - P[0].x));
        const prof = this.anchoredProfile(d.pts);
        const yHi = prof && this.p ? this.p.series.priceToCoordinate(prof.hi) : null;
        const yLo = prof && this.p ? this.p.series.priceToCoordinate(prof.lo) : null;
        if (yHi === null || yLo === null) return rectDist(q, { x: P[0].x, y: P[0].y - 40 }, { x: P[0].x + w, y: P[0].y + 40 });
        return fill ? rectDist(q, { x: P[0].x, y: yHi }, { x: P[0].x + w, y: yLo }) : rectEdge(q, { x: P[0].x, y: yHi }, { x: P[0].x + w, y: yLo });
      }
      case 'pricerange': {
        if (P.length < 2) return Math.abs(q.y - P[0].y);
        const x0 = Math.min(P[0].x, P[1].x); const x1 = Math.max(P[0].x, P[1].x);
        return fill ? rectDist(q, { x: x0, y: P[0].y }, { x: x1, y: P[1].y }) : Math.min(segDist(q, { x: x0, y: P[0].y }, { x: x1, y: P[0].y }), segDist(q, { x: x0, y: P[1].y }, { x: x1, y: P[1].y }));
      }
      case 'daterange': {
        if (P.length < 2) return Math.abs(q.x - P[0].x);
        const hh = this.pane()?.h ?? 0;
        return fill ? rectDist(q, { x: P[0].x, y: 0 }, { x: P[1].x, y: hh }) : Math.min(Math.abs(q.x - P[0].x), Math.abs(q.x - P[1].x));
      }
      case 'datepricerange':
        return P.length < 2 ? Math.hypot(q.x - P[0].x, q.y - P[0].y) : fill ? rectDist(q, P[0], P[1]) : rectEdge(q, P[0], P[1]);
      case 'rotatedrect': {
        const quad = rotRect(P);
        if (!quad) return polyDist(q, P);
        const edge = Math.min(...quad.map((s, i) => segDist(q, s, quad[(i + 1) % 4])));
        return fill && inPoly(q, quad) ? 0 : edge;
      }
      case 'doublecurve': {
        if (P.length < 4) return polyDist(q, P);
        return Math.min(polyDist(q, curvePts(P[0], P[1], P[2])), polyDist(q, curvePts(P[0], P[1], P[3])));
      }
      case 'highlighter':
        return P.length > 1 ? Math.min(...P.slice(1).map((s, i) => segDist(q, P[i], s))) : Math.hypot(q.x - P[0].x, q.y - P[0].y);
      case 'arrowup':
      case 'arrowdown': {
        const s = (d.style?.size ?? 28) * 0.7;
        return rectDist(q, { x: P[0].x - s, y: P[0].y - s }, { x: P[0].x + s, y: P[0].y + s });
      }
      case 'anchoredtext': {
        if (P.length < 2) return Math.hypot(q.x - P[0].x, q.y - P[0].y);
        return Math.min(segDist(q, P[0], P[1]), rectDist(q, { x: P[1].x - 4, y: P[1].y - 11 }, { x: P[1].x + 14 + this.textW(d.txt ?? ''), y: P[1].y + 11 }));
      }
      case 'anchorednote':
      case 'callout':
      case 'balloon': {
        if (P.length < 2) return Math.hypot(q.x - P[0].x, q.y - P[0].y);
        const b = this.noteBox(d.txt ?? '', d.style?.size);
        const box = d.kind === 'balloon'
          ? rectDist(q, { x: P[1].x - b.w / 2, y: P[1].y - b.h / 2 - 6 }, { x: P[1].x + b.w / 2, y: P[1].y + b.h / 2 + 6 })
          : rectDist(q, P[1], { x: P[1].x + b.w, y: P[1].y + b.h });
        return Math.min(segDist(q, P[0], P[1]), box);
      }
      case 'signpost': {
        const b = this.noteBox(d.txt ?? '', d.style?.size);
        return Math.min(segDist(q, P[0], { x: P[0].x, y: P[0].y - 34 }), rectDist(q, { x: P[0].x - b.w / 2, y: P[0].y - 34 - b.h }, { x: P[0].x + b.w / 2, y: P[0].y - 34 }));
      }
      case 'flag': {
        const w = 16 + this.textW(d.txt ?? '');
        return Math.min(segDist(q, P[0], { x: P[0].x, y: P[0].y - 40 }), rectDist(q, { x: P[0].x, y: P[0].y - 40 }, { x: P[0].x + w, y: P[0].y - 18 }));
      }
      case 'table': {
        const b = this.tableBox(d.txt, d.style?.size ?? 13);
        return rectDist(q, P[0], { x: P[0].x + b.w, y: P[0].y + b.h });
      }
      default:
        return Infinity;
    }
  }

  /** Teks label harga: teks bebas (bila ada) + harga titiknya. */
  priceLabelText(d: { pts: DPt[]; txt?: string }): string {
    const px = fmtPx(d.pts[0]?.p ?? NaN, this.env.dec());
    return d.txt ? `${d.txt} ${px}` : px;
  }

  /** Ukuran kotak catatan (px) untuk teks + ukuran huruf. */
  noteBox(txt: string, size = 14): { w: number; h: number; lines: string[] } {
    const lines = (txt || 'Note').split('\n').slice(0, 8);
    const w = Math.max(...lines.map(l => this.textW(l))) * (size / 14) + 18;
    return { w: Math.max(48, w), h: lines.length * (size + 5) + 12, lines };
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
  /** Pil label harga kecil di ujung garis (radius 4, teks putih). */
  private priceTag(ctx: Ctx, txt: string, color: string, at: S): void {
    ctx.save();
    ctx.font = '600 11px system-ui, Roboto, sans-serif';
    const w = ctx.measureText(txt).width + 10;
    ctx.fillStyle = color;
    rrect(ctx, at.x, at.y - 9, w, 18, 4);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, at.x + 5, at.y + 0.5);
    ctx.restore();
  }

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

  /** Label huruf/angka di tiap titik pola, dengan halo warna latar. */
  private patternLabels(ctx: Ctx, kind: DrawKind, P: S[], color: string): void {
    const labels = PATTERN_LABELS[kind];
    if (!labels) return;
    ctx.save();
    ctx.setLineDash([]);
    ctx.font = '700 12px system-ui, Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    const bg = this.env.theme() === 'dark' ? '#000000' : '#FFFFFF';
    P.forEach((q, i) => {
      const t = labels[i];
      if (!t) return;
      ctx.lineWidth = 3;
      ctx.strokeStyle = bg;
      ctx.strokeText(t, q.x, q.y - 7);
      ctx.fillStyle = color;
      ctx.fillText(t, q.x, q.y - 7);
    });
    ctx.restore();
  }

  /** Histogram profil volume di dalam kotak rentang: batang dari sisi kiri, POC paling pekat. */
  private volDraw(ctx: Ctx, pts: DPt[], P: S[], sty: ReturnType<typeof styleOf>): void {
    const x0 = Math.min(P[0].x, P[1].x);
    const x1 = Math.max(P[0].x, P[1].x);
    const prof = volProfile(this.env.bars(), pts[0].t, pts[1].t, 24);
    ctx.save();
    ctx.setLineDash([]);
    if (sty.fill) { ctx.fillStyle = sty.fill; ctx.fillRect(x0, Math.min(P[0].y, P[1].y), x1 - x0, Math.abs(P[1].y - P[0].y)); }
    if (!prof || !this.p) {
      ctx.font = '12px system-ui, Roboto, sans-serif';
      ctx.fillStyle = sty.color;
      ctx.fillText('No volume in range', x0 + 6, Math.min(P[0].y, P[1].y) + 16);
      ctx.restore();
      return;
    }
    prof.rows.forEach((r, i) => {
      if (!r.vol || !prof.max) return;
      const yHi = this.p.series.priceToCoordinate(r.hi);
      const yLo = this.p.series.priceToCoordinate(r.lo);
      if (yHi === null || yLo === null) return;
      const w = ((x1 - x0) * r.vol) / prof.max;
      ctx.fillStyle = i === prof.poc ? rgba('#FF9800', 0.85) : rgba(sty.color.startsWith('#') ? sty.color : '#2962FF', 0.45);
      ctx.fillRect(x0, Math.min(yHi, yLo), w, Math.max(1, Math.abs(yLo - yHi) - 1));
    });
    ctx.strokeStyle = sty.color;
    ctx.lineWidth = 1;
    ctx.strokeRect(x0, Math.min(P[0].y, P[1].y), x1 - x0, Math.abs(P[1].y - P[0].y));
    ctx.restore();
  }

  /** Kanal regresi: garis tengah + pita ±1σ (putus) dan ±2σ (titik), isi tipis di antara ±2σ. */
  private regDraw(ctx: Ctx, pts: DPt[], P: S[], sty: ReturnType<typeof styleOf>): void {
    const reg = regression(this.env.bars(), pts[0].t, pts[1].t);
    const x0 = Math.min(P[0].x, P[1].x);
    const x1 = Math.max(P[0].x, P[1].x);
    ctx.save();
    ctx.setLineDash([]);
    if (!reg || !this.p) {
      ctx.font = '12px system-ui, Roboto, sans-serif';
      ctx.fillStyle = sty.color;
      ctx.fillText('Not enough bars', x0 + 6, Math.min(P[0].y, P[1].y) + 16);
      ctx.restore();
      return;
    }
    const y = (price: number): number | null => this.p.series.priceToCoordinate(price);
    const seg = (off: number, dash: number[], w: number): void => {
      const ya = y(reg.a + off);
      const yb = y(reg.b + off);
      if (ya === null || yb === null) return;
      ctx.setLineDash(dash);
      ctx.lineWidth = w;
      ctx.strokeStyle = sty.color;
      line(ctx, { x: x0, y: ya }, { x: x1, y: yb });
    };
    if (sty.fill) {
      const t1 = y(reg.a + 2 * reg.sd); const t2 = y(reg.b + 2 * reg.sd);
      const b1 = y(reg.a - 2 * reg.sd); const b2 = y(reg.b - 2 * reg.sd);
      if (t1 !== null && t2 !== null && b1 !== null && b2 !== null) {
        ctx.fillStyle = sty.fill;
        ctx.beginPath();
        ctx.moveTo(x0, t1); ctx.lineTo(x1, t2); ctx.lineTo(x1, b2); ctx.lineTo(x0, b1);
        ctx.closePath(); ctx.fill();
      }
    }
    seg(2 * reg.sd, [2, 5], 1);
    seg(-2 * reg.sd, [2, 5], 1);
    seg(reg.sd, [8, 6], 1);
    seg(-reg.sd, [8, 6], 1);
    seg(0, sty.dash, sty.w);
    ctx.restore();
  }

  private paint(ctx: Ctx, size: Size): void {
    if (this.hideAll || this.env.key() !== this.store.key) return;
    const cur = this.cur;
    const list = this.store.items;
    if (!list.length && !cur) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const d of list) if (this.visibleOn(d)) this.one(ctx, size, d, d.id === this.sel, false);
    if (cur) {
      let pts = cur.float ? [...cur.pts, cur.float] : cur.pts;
      if (isPos(cur.kind) && pts.length > 1) pts = this.posNorm(cur.kind, pts);
      this.one(ctx, size, { kind: cur.kind, pts, txt: cur.txt }, true, true);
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
    ctx.globalAlpha = sty.opacity;
    ctx.strokeStyle = sty.color;
    ctx.fillStyle = sty.color;
    ctx.lineWidth = sty.w;
    ctx.setLineDash(sty.dash);
    // alat 1 titik: pratinjau + pegangan memakai titik TERAKHIR (mengikuti jari)
    const last = P[P.length - 1];
    switch (kind) {
      case 'trend':
        if (P.length > 1) {
          const a = d.style?.extendL ? rayEnd(P[1], P[0], size) : P[0];
          const b = d.style?.extendR ? rayEnd(P[0], P[1], size) : P[1];
          line(ctx, a, b);
          if (d.style?.priceLabel) this.priceTag(ctx, fmtPx(pts[1].p, this.env.dec()), sty.color, P[1]);
        }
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
        if (d.style?.priceLabel) this.priceTag(ctx, fmtPx(pts[pts.length - 1].p, this.env.dec()), sty.color, { x: 4, y: last.y });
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
        ctx.font = `${sty.italic ? 'italic ' : ''}${sty.bold ? 600 : 400} ${sty.size ?? 14}px system-ui, Roboto, sans-serif`;
        ctx.textBaseline = 'middle';
        if (sty.tbg) {
          const w = ctx.measureText(t).width;
          ctx.fillStyle = rgba(sty.tcolor.startsWith('#') ? sty.tcolor : '#2962FF', 0.18);
          rrect(ctx, last.x + 3, last.y - (sty.size ?? 14) / 2 - 4, w + 10, (sty.size ?? 14) + 8, 5);
          ctx.fill();
        }
        ctx.lineWidth = 3;
        ctx.strokeStyle = this.env.theme() === 'dark' ? '#000000' : '#FFFFFF';
        if (!sty.tbg) ctx.strokeText(t, last.x + 8, last.y);
        ctx.fillStyle = sty.tcolor;
        ctx.fillText(t, last.x + 8, last.y);
        break;
      }
      case 'long':
      case 'short':
        if (P.length > 1) this.posDraw(ctx, pts, d.tps, P);
        break;
      case 'hray':
        line(ctx, last, { x: size.width, y: last.y });
        break;
      case 'path':
      case 'polyline': {
        if (P.length > 1) {
          ctx.beginPath();
          P.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
          ctx.stroke();
          if (kind === 'path') arrow(ctx, P[P.length - 2], P[P.length - 1]);
        }
        ctx.setLineDash([]);
        for (const q of P) { ctx.beginPath(); ctx.arc(q.x, q.y, 2.6, 0, Math.PI * 2); ctx.fillStyle = sty.color; ctx.fill(); }
        break;
      }
      case 'triangle': {
        if (P.length < 2) break;
        ctx.beginPath();
        P.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
        if (P.length > 2) ctx.closePath();
        if (sty.fill && P.length > 2) { ctx.fillStyle = sty.fill; ctx.fill(); }
        ctx.stroke();
        break;
      }
      case 'curve': {
        if (P.length < 2) break;
        ctx.beginPath();
        ctx.moveTo(P[0].x, P[0].y);
        if (P.length > 2) ctx.quadraticCurveTo(P[2].x, P[2].y, P[1].x, P[1].y);
        else ctx.lineTo(P[1].x, P[1].y);
        ctx.stroke();
        if (ghost && P.length > 2) this.dashed(ctx, sty.color, [P[0], P[2], P[1]]);
        break;
      }
      case 'ellipse': {
        if (P.length < 2) break;
        ctx.beginPath();
        ctx.ellipse((P[0].x + P[1].x) / 2, (P[0].y + P[1].y) / 2, Math.abs(P[1].x - P[0].x) / 2, Math.abs(P[1].y - P[0].y) / 2, 0, 0, Math.PI * 2);
        if (sty.fill) { ctx.fillStyle = sty.fill; ctx.fill(); }
        ctx.stroke();
        break;
      }
      case 'pitchfork': {
        if (P.length < 2) break;
        const L = forkLines(P);
        if (!L) { line(ctx, P[0], P[1]); break; }
        if (sty.fill) {
          ctx.fillStyle = sty.fill;
          ctx.beginPath();
          const e1 = rayEnd(L[1][0], L[1][1], size);
          const e2 = rayEnd(L[2][0], L[2][1], size);
          ctx.moveTo(L[1][0].x, L[1][0].y); ctx.lineTo(e1.x, e1.y); ctx.lineTo(e2.x, e2.y); ctx.lineTo(L[2][0].x, L[2][0].y);
          ctx.closePath(); ctx.fill();
        }
        for (const [a, b] of L) line(ctx, a, rayEnd(a, b, size));
        this.dashed(ctx, sty.color, [P[1], P[2]]);
        break;
      }
      case 'xabcd':
      case 'abcd':
      case 'cypher':
      case 'elliott':
      case 'elliottabc':
      case 'headshoulders': {
        if (P.length > 1) {
          if (sty.fill && P.length > 2) {
            ctx.fillStyle = sty.fill;
            ctx.beginPath();
            P.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
            ctx.closePath(); ctx.fill();
          }
          ctx.beginPath();
          P.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
          ctx.stroke();
        }
        if (kind === 'headshoulders' && P.length > 3) {
          ctx.save(); ctx.setLineDash([6, 4]);
          line(ctx, rayEnd(P[3], P[1], size), rayEnd(P[1], P[3], size));
          ctx.restore();
        }
        this.patternLabels(ctx, kind, P, sty.color);
        break;
      }
      case 'sticker': {
        const t = d.txt || '🔥';
        ctx.font = `${sty.size ?? 28}px system-ui, "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(t, last.x, last.y);
        ctx.textAlign = 'left';
        break;
      }
      case 'note': {
        const sz = sty.size ?? 14;
        const b = this.noteBox(d.txt ?? (ghost ? 'Note' : ''), sz);
        if (sty.fill) { ctx.fillStyle = sty.fill; rrect(ctx, last.x, last.y, b.w, b.h, 6); ctx.fill(); }
        ctx.strokeStyle = sty.color;
        rrect(ctx, last.x, last.y, b.w, b.h, 6);
        ctx.stroke();
        ctx.font = `600 ${sz}px system-ui, Roboto, sans-serif`;
        ctx.textBaseline = 'middle';
        ctx.fillStyle = this.env.theme() === 'dark' ? '#FFFFFF' : '#131722';
        b.lines.forEach((l, i) => ctx.fillText(l, last.x + 9, last.y + 6 + (sz + 5) * (i + 0.5)));
        break;
      }
      case 'pricelabel': {
        const t = this.priceLabelText({ pts, txt: d.txt });
        ctx.font = `600 ${sty.size ?? 13}px system-ui, Roboto, sans-serif`;
        const w = ctx.measureText(t).width + 18;
        ctx.fillStyle = sty.color;
        ctx.beginPath();
        ctx.moveTo(last.x, last.y);
        ctx.lineTo(last.x + 7, last.y - 11);
        ctx.lineTo(last.x + w, last.y - 11);
        ctx.lineTo(last.x + w, last.y + 11);
        ctx.lineTo(last.x + 7, last.y + 11);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.textBaseline = 'middle';
        ctx.fillText(t, last.x + 11, last.y);
        break;
      }
      case 'volprofile':
        if (P.length > 1) this.volDraw(ctx, pts, P, sty);
        break;
      case 'fibchannel': {
        if (P.length < 2) break;
        const c4 = chanQuad(P);
        if (!c4) { line(ctx, P[0], P[1]); break; }
        const at = (r: number): [S, S] => [
          { x: c4[0].x + (c4[3].x - c4[0].x) * r, y: c4[0].y + (c4[3].y - c4[0].y) * r },
          { x: c4[1].x + (c4[2].x - c4[1].x) * r, y: c4[1].y + (c4[2].y - c4[1].y) * r },
        ];
        const [a5, b5] = at(0.5);
        const [a6, b6] = at(0.618);
        ctx.fillStyle = rgba('#089981', 0.13);
        ctx.beginPath();
        ctx.moveTo(a5.x, a5.y); ctx.lineTo(b5.x, b5.y); ctx.lineTo(b6.x, b6.y); ctx.lineTo(a6.x, a6.y);
        ctx.closePath(); ctx.fill();
        ctx.font = '11px system-ui, Roboto, sans-serif';
        ctx.textBaseline = 'bottom';
        for (const [r, color] of FIB_LV) {
          const [a, b] = at(r);
          ctx.lineWidth = 1;
          ctx.strokeStyle = color;
          line(ctx, a, b);
          ctx.fillStyle = color;
          ctx.fillText(String(r), Math.min(a.x, b.x) + 4, (a.x <= b.x ? a : b).y - 2);
        }
        this.dashed(ctx, sty.color, P);
        break;
      }
      case 'regression':
        if (P.length > 1) this.regDraw(ctx, pts, P, sty);
        break;
      case 'trendangle': {
        if (P.length < 2) break;
        line(ctx, P[0], P[1]);
        ctx.save(); ctx.setLineDash([5, 4]); ctx.lineWidth = 1;
        line(ctx, P[0], { x: P[1].x, y: P[0].y });
        const ang = Math.atan2(P[1].y - P[0].y, P[1].x - P[0].x);
        ctx.beginPath(); ctx.arc(P[0].x, P[0].y, 34, Math.min(0, ang), Math.max(0, ang)); ctx.stroke();
        ctx.restore();
        const sd = (-Math.atan2(P[1].y - P[0].y, Math.abs(P[1].x - P[0].x)) * 180) / Math.PI;
        ctx.font = '12px system-ui, Roboto, sans-serif'; ctx.textBaseline = 'bottom'; ctx.fillStyle = sty.color;
        ctx.fillText(`${sd.toFixed(1)}°`, P[0].x + 38, P[0].y - 4);
        break;
      }
      case 'crossline':
        line(ctx, { x: 0, y: last.y }, { x: size.width, y: last.y });
        line(ctx, { x: last.x, y: 0 }, { x: last.x, y: size.height });
        break;
      case 'flattopbottom': {
        if (P.length < 2) break;
        if (P.length > 2) {
          const quad = [P[0], P[1], { x: P[1].x, y: P[2].y }, { x: P[0].x, y: P[2].y }];
          if (sty.fill) { ctx.fillStyle = sty.fill; ctx.beginPath(); quad.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath(); ctx.fill(); }
          line(ctx, quad[3], quad[2]);
        }
        line(ctx, P[0], P[1]);
        break;
      }
      case 'disjointchannel': {
        if (P.length < 2) break;
        line(ctx, P[0], P[1]);
        if (P.length > 3) {
          const quad = [P[0], P[1], P[3], P[2]];
          if (sty.fill) { ctx.fillStyle = sty.fill; ctx.beginPath(); quad.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath(); ctx.fill(); }
          line(ctx, P[2], P[3]);
          ctx.save(); ctx.setLineDash([6, 4]); ctx.lineWidth = 1;
          line(ctx, { x: (P[0].x + P[2].x) / 2, y: (P[0].y + P[2].y) / 2 }, { x: (P[1].x + P[3].x) / 2, y: (P[1].y + P[3].y) / 2 });
          ctx.restore();
        } else if (P.length > 2) line(ctx, P[2], P[2]);
        break;
      }
      case 'fibtimezone': {
        if (P.length < 2) { line(ctx, { x: last.x, y: 0 }, { x: last.x, y: size.height }); break; }
        const dx = P[1].x - P[0].x;
        ctx.font = '11px system-ui, Roboto, sans-serif'; ctx.textBaseline = 'top';
        for (const n of [0, 1, 2, 3, 5, 8, 13, 21]) {
          const x = P[0].x + dx * n;
          if (x < -40 || x > size.width + 40) continue;
          ctx.lineWidth = 1; ctx.strokeStyle = n === 0 ? sty.color : rgba('#787B86', 0.75);
          line(ctx, { x, y: 0 }, { x, y: size.height });
          ctx.fillStyle = sty.color; ctx.fillText(String(n), x + 3, 4);
        }
        break;
      }
      case 'fibspeedfan':
      case 'gannfan': {
        if (P.length < 2) break;
        const items: Array<[number, string]> = kind === 'gannfan'
          ? [[0.125, '1x8'], [0.25, '1x4'], [1 / 3, '1x3'], [0.5, '1x2'], [1, '1x1'], [2, '2x1'], [3, '3x1'], [4, '4x1'], [8, '8x1']]
          : FIB_LV.map(([r]) => [r, String(r)] as [number, string]);
        ctx.font = '11px system-ui, Roboto, sans-serif'; ctx.textBaseline = 'bottom';
        for (const [r, lab] of items) {
          const e = { x: P[1].x, y: P[0].y + (P[1].y - P[0].y) * r };
          ctx.lineWidth = r === 1 ? 2 : 1;
          ctx.strokeStyle = kind === 'gannfan' ? sty.color : (FIB_LV.find(([x]) => x === r)?.[1] ?? sty.color);
          line(ctx, P[0], rayEnd(P[0], e, size));
          ctx.fillStyle = ctx.strokeStyle as string;
          if (e.x >= 0 && e.x <= size.width && e.y >= 0 && e.y <= size.height) ctx.fillText(lab, e.x + 3, e.y - 2);
        }
        this.dashed(ctx, sty.color, P);
        break;
      }
      case 'fibcircles':
      case 'fibarcs': {
        if (P.length < 2) break;
        const base = Math.hypot(P[1].x - P[0].x, P[1].y - P[0].y);
        const dir = Math.atan2(P[1].y - P[0].y, P[1].x - P[0].x);
        ctx.font = '11px system-ui, Roboto, sans-serif'; ctx.textBaseline = 'bottom';
        for (const [r, color] of [...FIB_LV.filter(([x]) => x > 0), [1.618, '#2962FF'] as [number, string]]) {
          ctx.beginPath(); ctx.lineWidth = 1; ctx.strokeStyle = color;
          if (kind === 'fibcircles') ctx.arc(P[0].x, P[0].y, base * r, 0, Math.PI * 2);
          else ctx.arc(P[0].x, P[0].y, base * r, dir - Math.PI / 2, dir + Math.PI / 2);
          ctx.stroke();
          ctx.fillStyle = color;
          ctx.fillText(String(r), P[0].x + base * r * Math.cos(dir) + 3, P[0].y + base * r * Math.sin(dir) - 2);
        }
        this.dashed(ctx, sty.color, P);
        break;
      }
      case 'fibwedge':
      case 'pitchfan': {
        if (P.length < 2) break;
        if (P.length < 3) { line(ctx, P[0], P[1]); break; }
        if (kind === 'pitchfan') {
          for (const [r, color] of FIB_LV) {
            const e = { x: P[1].x + (P[2].x - P[1].x) * r, y: P[1].y + (P[2].y - P[1].y) * r };
            ctx.lineWidth = r === 0.5 ? 2 : 1; ctx.strokeStyle = r === 0.5 ? sty.color : color;
            line(ctx, P[0], rayEnd(P[0], e, size));
          }
          this.dashed(ctx, sty.color, [P[1], P[2]]);
        } else {
          const a1 = Math.atan2(P[1].y - P[0].y, P[1].x - P[0].x); const a2 = Math.atan2(P[2].y - P[0].y, P[2].x - P[0].x);
          let da = a2 - a1; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
          const rad = Math.max(Math.hypot(P[1].x - P[0].x, P[1].y - P[0].y), Math.hypot(P[2].x - P[0].x, P[2].y - P[0].y));
          if (sty.fill) { ctx.fillStyle = sty.fill; ctx.beginPath(); ctx.moveTo(P[0].x, P[0].y); ctx.arc(P[0].x, P[0].y, rad, a1, a1 + da, da < 0); ctx.closePath(); ctx.fill(); }
          for (const [r, color] of FIB_LV) {
            const a = a1 + da * r;
            ctx.lineWidth = 1; ctx.strokeStyle = color;
            line(ctx, P[0], { x: P[0].x + rad * Math.cos(a), y: P[0].y + rad * Math.sin(a) });
          }
          ctx.beginPath(); ctx.strokeStyle = sty.color; ctx.arc(P[0].x, P[0].y, rad, a1, a1 + da, da < 0); ctx.stroke();
        }
        break;
      }
      case 'gannbox': {
        if (P.length < 2) break;
        const x0 = Math.min(P[0].x, P[1].x); const x1 = Math.max(P[0].x, P[1].x);
        const y0 = Math.min(P[0].y, P[1].y); const y1 = Math.max(P[0].y, P[1].y);
        if (sty.fill) { ctx.fillStyle = sty.fill; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); }
        ctx.lineWidth = 1;
        for (const r of [0, 0.25, 0.382, 0.5, 0.618, 0.75, 1]) {
          ctx.strokeStyle = r === 0.5 ? sty.color : rgba(sty.color.startsWith('#') ? sty.color : '#9C27B0', 0.55);
          line(ctx, { x: x0 + (x1 - x0) * r, y: y0 }, { x: x0 + (x1 - x0) * r, y: y1 });
          line(ctx, { x: x0, y: y0 + (y1 - y0) * r }, { x: x1, y: y0 + (y1 - y0) * r });
        }
        ctx.strokeStyle = sty.color;
        line(ctx, { x: x0, y: y0 }, { x: x1, y: y1 }); line(ctx, { x: x1, y: y0 }, { x: x0, y: y1 });
        break;
      }
      case 'threedrives': {
        if (P.length > 1) {
          if (sty.fill && P.length > 2) { ctx.fillStyle = sty.fill; ctx.beginPath(); P.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath(); ctx.fill(); }
          ctx.beginPath(); P.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.stroke();
          if (P.length > 5) { ctx.save(); ctx.setLineDash([6, 4]); ctx.lineWidth = 1; line(ctx, P[1], P[5]); if (P.length > 6) line(ctx, P[2], P[4]); ctx.restore(); }
        }
        this.patternLabels(ctx, kind, P, sty.color);
        break;
      }
      case 'cycliclines': {
        if (P.length < 2) { line(ctx, { x: last.x, y: 0 }, { x: last.x, y: size.height }); break; }
        const sp = Math.abs(P[1].x - P[0].x);
        cycleXs(P, size.width).forEach((x, i) => {
          if (i % 2 === 0 && sp >= 4) { ctx.fillStyle = rgba(sty.color.startsWith('#') ? sty.color : '#787B86', 0.07); ctx.fillRect(x, 0, sp, size.height); }
          ctx.lineWidth = 1; line(ctx, { x, y: 0 }, { x, y: size.height });
        });
        break;
      }
      case 'timecycles': {
        if (P.length < 2) break;
        const sp = Math.abs(P[1].x - P[0].x);
        if (sp < 4) { line(ctx, P[0], P[1]); break; }
        ctx.save(); ctx.setLineDash([5, 4]); ctx.lineWidth = 1; line(ctx, { x: 0, y: P[0].y }, { x: size.width, y: P[0].y }); ctx.restore();
        ctx.lineWidth = sty.w;
        for (const x of cycleXs(P, size.width)) { ctx.beginPath(); ctx.arc(x + sp / 2, P[0].y, sp / 2, Math.PI, 0); ctx.stroke(); }
        break;
      }
      case 'sine': {
        if (P.length < 2) break;
        ctx.save(); ctx.setLineDash([5, 4]); ctx.lineWidth = 1; line(ctx, { x: P[0].x, y: P[0].y }, { x: P[1].x, y: P[0].y }); ctx.restore();
        const L = sinePts(P);
        ctx.beginPath(); L.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.stroke();
        break;
      }
      case 'forecast': {
        if (P.length < 2) break;
        const up = pts[1].p >= pts[0].p; const col = up ? '#089981' : '#F23645';
        if (sty.fill) { ctx.fillStyle = rgba(col, 0.10); ctx.fillRect(Math.min(P[0].x, P[1].x), Math.min(P[0].y, P[1].y), Math.abs(P[1].x - P[0].x), Math.abs(P[1].y - P[0].y)); }
        ctx.save(); ctx.setLineDash([7, 5]); ctx.strokeStyle = col; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(P[0].x, P[0].y);
        ctx.quadraticCurveTo((P[0].x + P[1].x) / 2, P[0].y, P[1].x, P[1].y); ctx.stroke(); ctx.restore();
        ctx.strokeStyle = col; arrow(ctx, { x: P[1].x - 14, y: P[1].y + (up ? 8 : -8) }, P[1]);
        const pct = pts[0].p ? ((pts[1].p - pts[0].p) / pts[0].p) * 100 : NaN;
        this.tag(ctx, size, [`Target ${fmtPx(pts[1].p, this.env.dec())} (${pct >= 0 ? '+' : ''}${fmtNum(pct, 2)}%)`], col, P[1].x, P[1].y, up);
        break;
      }
      case 'projection': {
        if (P.length < 2) break;
        this.dashed(ctx, sty.color, [P[0], P[1]]);
        if (P.length > 2) {
          const tgt = { x: P[2].x + (P[1].x - P[0].x), y: P[2].y + (P[1].y - P[0].y) };
          ctx.save(); ctx.setLineDash([7, 5]); arrow(ctx, P[2], tgt); ctx.restore();
          const tp = pts[2].p + (pts[1].p - pts[0].p);
          const pct = pts[2].p ? ((tp - pts[2].p) / pts[2].p) * 100 : NaN;
          this.tag(ctx, size, [`${fmtPx(tp, this.env.dec())} (${pct >= 0 ? '+' : ''}${fmtNum(pct, 2)}%)`], sty.color, tgt.x, tgt.y, tp >= pts[2].p);
        }
        break;
      }
      case 'anchoredvwap': {
        ctx.save(); ctx.setLineDash([4, 4]); ctx.lineWidth = 1; line(ctx, { x: last.x, y: 0 }, { x: last.x, y: size.height }); ctx.restore();
        const L = this.anchoredVwapPts(pts);
        if (!L) {
          ctx.font = '12px system-ui, Roboto, sans-serif'; ctx.fillStyle = sty.color; ctx.textBaseline = 'middle';
          ctx.fillText('No volume from anchor', last.x + 8, last.y);
          break;
        }
        ctx.beginPath(); L.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.stroke();
        ctx.font = '11px system-ui, Roboto, sans-serif'; ctx.textBaseline = 'bottom'; ctx.fillStyle = sty.color;
        ctx.fillText('VWAP', L[L.length - 1].x - 34, L[L.length - 1].y - 4);
        break;
      }
      case 'anchoredvolprofile': {
        const w = Math.min(190, Math.max(60, size.width - last.x));
        const prof = this.anchoredProfile(pts);
        ctx.save(); ctx.setLineDash([4, 4]); ctx.lineWidth = 1; line(ctx, { x: last.x, y: 0 }, { x: last.x, y: size.height }); ctx.restore();
        if (!prof || !this.p) {
          ctx.font = '12px system-ui, Roboto, sans-serif'; ctx.fillStyle = sty.color; ctx.textBaseline = 'middle';
          ctx.fillText('No volume from anchor', last.x + 8, last.y);
          break;
        }
        const yHi = this.p.series.priceToCoordinate(prof.hi); const yLo = this.p.series.priceToCoordinate(prof.lo);
        if (sty.fill && yHi !== null && yLo !== null) { ctx.fillStyle = sty.fill; ctx.fillRect(last.x, Math.min(yHi, yLo), w, Math.abs(yLo - yHi)); }
        prof.rows.forEach((r, i) => {
          if (!r.vol || !prof.max || !this.p) return;
          const a = this.p.series.priceToCoordinate(r.hi); const b = this.p.series.priceToCoordinate(r.lo);
          if (a === null || b === null) return;
          ctx.fillStyle = i === prof.poc ? rgba('#FF9800', 0.85) : rgba(sty.color.startsWith('#') ? sty.color : '#2962FF', 0.45);
          ctx.fillRect(last.x, Math.min(a, b), (w * r.vol) / prof.max, Math.max(1, Math.abs(b - a) - 1));
        });
        if (yHi !== null && yLo !== null) { ctx.strokeStyle = sty.color; ctx.lineWidth = 1; ctx.strokeRect(last.x, Math.min(yHi, yLo), w, Math.abs(yLo - yHi)); }
        break;
      }
      case 'pricerange':
      case 'daterange':
      case 'datepricerange': {
        if (P.length < 2) break;
        const x0 = Math.min(P[0].x, P[1].x); const x1 = Math.max(P[0].x, P[1].x);
        const y0 = kind === 'daterange' ? 0 : Math.min(P[0].y, P[1].y);
        const y1 = kind === 'daterange' ? size.height : Math.max(P[0].y, P[1].y);
        if (sty.fill) { ctx.fillStyle = sty.fill; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); }
        ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
        const T: string[] = [];
        if (kind !== 'daterange') {
          const dp = pts[1].p - pts[0].p;
          T.push(`${dp >= 0 ? '+' : '-'}${fmtNum(Math.abs(dp), this.env.dec())} (${fmtPct(pts[0].p ? (dp / pts[0].p) * 100 : NaN)})`);
        }
        if (kind !== 'pricerange') {
          const mt = this.measureText(pts);
          T.push(mt ? mt[1] : spanText(pts[1].t - pts[0].t));
        }
        this.tag(ctx, size, T, sty.color, (x0 + x1) / 2, kind === 'daterange' ? 30 : y0, kind !== 'daterange');
        break;
      }
      case 'rotatedrect': {
        if (P.length < 2) break;
        const quad = rotRect(P);
        if (!quad) { line(ctx, P[0], P[1]); break; }
        ctx.beginPath(); quad.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath();
        if (sty.fill) { ctx.fillStyle = sty.fill; ctx.fill(); }
        ctx.stroke();
        break;
      }
      case 'doublecurve': {
        if (P.length < 2) break;
        if (P.length < 4) { line(ctx, P[0], P[1]); break; }
        const c1 = curvePts(P[0], P[1], P[2]); const c2 = curvePts(P[1], P[0], P[3]);
        if (sty.fill) { ctx.fillStyle = sty.fill; ctx.beginPath(); [...c1, ...c2].forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath(); ctx.fill(); }
        for (const c of [c1, curvePts(P[0], P[1], P[3])]) { ctx.beginPath(); c.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.stroke(); }
        break;
      }
      case 'highlighter': {
        ctx.save();
        ctx.globalAlpha = 0.35 * sty.opacity;
        ctx.lineWidth = Math.max(10, sty.w * 5);
        ctx.lineCap = 'round';
        ctx.beginPath(); P.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.stroke();
        ctx.restore();
        break;
      }
      case 'arrowup':
      case 'arrowdown': {
        const s = (sty.size ?? 28) / 2; const dir = kind === 'arrowup' ? -1 : 1;
        ctx.fillStyle = sty.color; ctx.beginPath();
        ctx.moveTo(last.x, last.y + dir * s);
        ctx.lineTo(last.x + s * 0.8, last.y - dir * s * 0.1);
        ctx.lineTo(last.x + s * 0.35, last.y - dir * s * 0.1);
        ctx.lineTo(last.x + s * 0.35, last.y - dir * s);
        ctx.lineTo(last.x - s * 0.35, last.y - dir * s);
        ctx.lineTo(last.x - s * 0.35, last.y - dir * s * 0.1);
        ctx.lineTo(last.x - s * 0.8, last.y - dir * s * 0.1);
        ctx.closePath(); ctx.fill();
        break;
      }
      case 'anchoredtext': {
        if (P.length < 2) break;
        this.dashed(ctx, sty.color, P);
        ctx.beginPath(); ctx.arc(P[0].x, P[0].y, 3, 0, Math.PI * 2); ctx.fillStyle = sty.color; ctx.fill();
        const t = d.txt ?? (ghost ? 'Text' : '');
        if (t) {
          ctx.font = `600 ${sty.size ?? 14}px system-ui, Roboto, sans-serif`; ctx.textBaseline = 'middle';
          ctx.lineWidth = 3; ctx.strokeStyle = this.env.theme() === 'dark' ? '#000000' : '#FFFFFF';
          ctx.strokeText(t, P[1].x + 6, P[1].y);
          ctx.fillStyle = sty.color; ctx.fillText(t, P[1].x + 6, P[1].y);
        }
        break;
      }
      case 'anchorednote':
      case 'callout':
      case 'balloon': {
        if (P.length < 2) break;
        const sz = sty.size ?? 14;
        const b = this.noteBox(d.txt ?? (ghost ? 'Note' : ''), sz);
        ctx.beginPath(); ctx.arc(P[0].x, P[0].y, 3, 0, Math.PI * 2); ctx.fillStyle = sty.color; ctx.fill();
        if (kind === 'balloon') {
          const cx = P[1].x; const cy = P[1].y; const rx = b.w / 2 + 8; const ry = b.h / 2 + 8;
          ctx.beginPath(); ctx.moveTo(P[0].x, P[0].y); ctx.lineTo(cx - 7, cy + ry * 0.7); ctx.lineTo(cx + 7, cy + ry * 0.7); ctx.closePath();
          if (sty.fill) { ctx.fillStyle = sty.fill; ctx.fill(); } ctx.stroke();
          ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          if (sty.fill) { ctx.fillStyle = sty.fill; ctx.fill(); } ctx.stroke();
          ctx.font = `600 ${sz}px system-ui, Roboto, sans-serif`; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
          ctx.fillStyle = this.env.theme() === 'dark' ? '#FFFFFF' : '#131722';
          b.lines.forEach((l, i) => ctx.fillText(l, cx, cy - b.h / 2 + 6 + (sz + 5) * (i + 0.5)));
          ctx.textAlign = 'left';
        } else {
          if (kind === 'callout') {
            ctx.beginPath(); ctx.moveTo(P[0].x, P[0].y); ctx.lineTo(P[1].x + 10, P[1].y + b.h); ctx.lineTo(P[1].x + 26, P[1].y + b.h); ctx.closePath();
            if (sty.fill) { ctx.fillStyle = sty.fill; ctx.fill(); } ctx.stroke();
          } else this.dashed(ctx, sty.color, P);
          if (sty.fill) { ctx.fillStyle = sty.fill; rrect(ctx, P[1].x, P[1].y, b.w, b.h, 6); ctx.fill(); }
          ctx.strokeStyle = sty.color; rrect(ctx, P[1].x, P[1].y, b.w, b.h, 6); ctx.stroke();
          ctx.font = `600 ${sz}px system-ui, Roboto, sans-serif`; ctx.textBaseline = 'middle';
          ctx.fillStyle = this.env.theme() === 'dark' ? '#FFFFFF' : '#131722';
          b.lines.forEach((l, i) => ctx.fillText(l, P[1].x + 9, P[1].y + 6 + (sz + 5) * (i + 0.5)));
        }
        break;
      }
      case 'signpost': {
        const sz = sty.size ?? 14;
        const b = this.noteBox(d.txt ?? (ghost ? 'Sign' : ''), sz);
        line(ctx, last, { x: last.x, y: last.y - 34 });
        ctx.beginPath(); ctx.arc(last.x, last.y, 3, 0, Math.PI * 2); ctx.fillStyle = sty.color; ctx.fill();
        const bx = last.x - b.w / 2; const by = last.y - 34 - b.h;
        if (sty.fill) { ctx.fillStyle = sty.fill; rrect(ctx, bx, by, b.w, b.h, 6); ctx.fill(); }
        rrect(ctx, bx, by, b.w, b.h, 6); ctx.stroke();
        ctx.font = `600 ${sz}px system-ui, Roboto, sans-serif`; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
        ctx.fillStyle = this.env.theme() === 'dark' ? '#FFFFFF' : '#131722';
        b.lines.forEach((l, i) => ctx.fillText(l, last.x, by + 6 + (sz + 5) * (i + 0.5)));
        ctx.textAlign = 'left';
        break;
      }
      case 'flag': {
        line(ctx, last, { x: last.x, y: last.y - 40 });
        const t = d.txt ?? '';
        const w = 18 + (t ? this.textW(t) * ((sty.size ?? 13) / 14) : 14);
        ctx.fillStyle = sty.color; ctx.beginPath();
        ctx.moveTo(last.x, last.y - 40); ctx.lineTo(last.x + w, last.y - 40); ctx.lineTo(last.x + w - 7, last.y - 29);
        ctx.lineTo(last.x + w, last.y - 18); ctx.lineTo(last.x, last.y - 18); ctx.closePath(); ctx.fill();
        if (t) {
          ctx.font = `600 ${sty.size ?? 13}px system-ui, Roboto, sans-serif`; ctx.textBaseline = 'middle'; ctx.fillStyle = '#FFFFFF';
          ctx.fillText(t, last.x + 6, last.y - 29);
        }
        break;
      }
      case 'table': {
        const sz = sty.size ?? 13;
        const b = this.tableBox(d.txt, sz);
        if (sty.fill) { ctx.fillStyle = sty.fill; ctx.fillRect(last.x, last.y, b.w, b.h); }
        ctx.lineWidth = 1; ctx.strokeRect(last.x, last.y, b.w, b.h);
        const rh = b.h / b.rows.length;
        let cx = last.x;
        ctx.font = `600 ${sz}px system-ui, Roboto, sans-serif`; ctx.textBaseline = 'middle';
        b.rows.forEach((row, ri) => {
          if (ri === 0) { ctx.fillStyle = rgba(sty.color.startsWith('#') ? sty.color : '#2962FF', 0.22); ctx.fillRect(last.x, last.y, b.w, rh); }
          if (ri) line(ctx, { x: last.x, y: last.y + rh * ri }, { x: last.x + b.w, y: last.y + rh * ri });
          cx = last.x;
          row.forEach((cell, ci) => {
            if (ci) line(ctx, { x: cx, y: last.y }, { x: cx, y: last.y + b.h });
            ctx.fillStyle = this.env.theme() === 'dark' ? '#FFFFFF' : '#131722';
            ctx.fillText(cell, cx + 8, last.y + rh * (ri + 0.5));
            cx += b.cw[ci];
          });
        });
        break;
      }
      default:
        break;
    }
    ctx.globalAlpha = 1;
    if (handles) {
      ctx.setLineDash([]);
      const bg = this.env.theme() === 'dark' ? '#000000' : '#FFFFFF';
      for (const q of NEED[kind] === 1 ? [last] : handlePts(kind, P)) dot(ctx, q);
    }
  }
}
