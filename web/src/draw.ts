import { cacheGet, cacheSet } from './store';
import type { Candle, TF } from './types';

export type DrawKind =
  | 'trend' | 'extended' | 'arrow' | 'ray' | 'hline' | 'vline' | 'rect' | 'channel' | 'fib' | 'fibext' | 'measure' | 'text' | 'long' | 'short' | 'brush' | 'circle' | 'zoom'
  | 'hray' | 'path' | 'polyline' | 'triangle' | 'curve' | 'ellipse' | 'pitchfork' | 'xabcd' | 'abcd' | 'cypher' | 'headshoulders' | 'elliott' | 'elliottabc'
  | 'sticker' | 'note' | 'pricelabel' | 'volprofile' | 'fibchannel' | 'regression'
  | 'trendangle' | 'crossline' | 'flattopbottom' | 'disjointchannel' | 'fibtimezone' | 'fibspeedfan' | 'fibcircles' | 'fibarcs' | 'fibwedge' | 'pitchfan' | 'gannbox' | 'gannfan' | 'threedrives' | 'cycliclines' | 'timecycles' | 'sine' | 'forecast' | 'projection' | 'anchoredvwap' | 'anchoredvolprofile' | 'pricerange' | 'daterange' | 'datepricerange' | 'rotatedrect' | 'doublecurve' | 'highlighter' | 'arrowup' | 'arrowdown' | 'anchoredtext' | 'anchorednote' | 'callout' | 'balloon' | 'signpost' | 'flag' | 'table';

/** t = detik UTC (bebas TF), p = harga. */
export interface DPt {
  t: number;
  p: number;
}

/** Gaya per gambar (model v2); field kosong = bawaan alatnya. */
export interface DStyle {
  color?: string;
  width?: number;
  /** 0 = utuh, 1 = putus-putus, 2 = titik-titik. */
  dash?: number;
  /** false = rect/channel tanpa isi. */
  fill?: boolean;
  /** 0..1; kosong = 1 (penuh). */
  opacity?: number;
  /** Ukuran huruf px (text/note/sticker/pricelabel); kosong = bawaan alat. */
  size?: number;
  /** Warna teks terpisah dari warna garis; kosong = ikut color. */
  tcolor?: string;
  bold?: boolean;
  italic?: boolean;
  /** Latar teks (kotak translusen di belakang huruf). */
  tbg?: boolean;
  /** Perpanjang garis tren ke kiri/kanan (trend/ray). */
  extendL?: boolean;
  extendR?: boolean;
  /** Label harga di ujung garis (trend/hline/ray). */
  priceLabel?: boolean;
}

export interface Drawing {
  id: string;
  kind: DrawKind;
  pts: DPt[];
  txt?: string;
  style?: DStyle;
  /** Terkunci: bisa dipilih, tidak bisa digeser / diubah teksnya. */
  lock?: boolean;
  /** Disembunyikan lewat Object Tree. */
  hide?: boolean;
  /** Jumlah TP (posisi Long/Short); kosong = TP_DEF. */
  tps?: number;
  /** Hanya tampil di TF ini (id TF, mis. '15m'); kosong/kosong-array = semua TF. */
  vis?: string[];
}

/** Jumlah titik tiap alat (path/polyline/brush: NEED = minimal, jumlah bebas). */
export const NEED: Record<DrawKind, number> = {
  trend: 2, extended: 2, arrow: 2, ray: 2, hline: 1, vline: 1, rect: 2, channel: 3, fib: 2, fibext: 3, measure: 2, text: 1, long: 2, short: 2, brush: 2, circle: 2, zoom: 2,
  hray: 1, path: 2, polyline: 2, triangle: 3, curve: 3, ellipse: 2, pitchfork: 3, xabcd: 5, abcd: 4, cypher: 5, headshoulders: 5, elliott: 5, elliottabc: 3,
  sticker: 1, note: 1, pricelabel: 1, volprofile: 2, fibchannel: 3, regression: 2,
  trendangle: 2, crossline: 1, flattopbottom: 3, disjointchannel: 4, fibtimezone: 2, fibspeedfan: 2, fibcircles: 2, fibarcs: 2, fibwedge: 3, pitchfan: 3, gannbox: 2, gannfan: 2, threedrives: 7, cycliclines: 2, timecycles: 2, sine: 2, forecast: 2, projection: 3, anchoredvwap: 1, anchoredvolprofile: 1, pricerange: 2, daterange: 2, datepricerange: 2, rotatedrect: 3, doublecurve: 4, highlighter: 2, arrowup: 1, arrowdown: 1, anchoredtext: 2, anchorednote: 2, callout: 2, balloon: 2, signpost: 1, flag: 1, table: 1,
};
/** Brush: jumlah titik bebas, NEED = minimal. */
export const BRUSH_MAX = 300;
/** Path/polyline: titik bebas ketuk-ketuk, NEED = minimal. */
export const PATH_MAX = 60;
export const isVarPts = (k: DrawKind): boolean => k === 'brush' || k === 'highlighter' || k === 'path' || k === 'polyline';
export const maxPts = (k: DrawKind): number => (k === 'brush' || k === 'highlighter' ? BRUSH_MAX : PATH_MAX);

export const MAX_DRAW = 200;
const MAX_UNDO = 50;
export const DRAW_KEY = 'apo.draw.v2';
const KEY = DRAW_KEY;
/** Data lama hanya dibaca (tidak diubah) selama v2 belum ada. */
const OLD_KEY = 'apo.draw.v1';

export const newId = (): string => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------------- waktu <-> indeks logical ---------------- */

/** Posisi bulan pecahan (kalender UTC): tahun*12 + bulan + bagian bulan yang sudah lewat. */
function mon(ms: number): number {
  const d = new Date(ms);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth();
  const a = Date.UTC(y, m, 1);
  return y * 12 + m + (ms - a) / (Date.UTC(y, m + 1, 1) - a);
}

function monInv(v: number): number {
  const w = Math.floor(v);
  const y = Math.floor(w / 12);
  const m = w - y * 12;
  const a = Date.UTC(y, m, 1);
  return a + (v - w) * (Date.UTC(y, m + 1, 1) - a);
}

/** Selisih a -> b dalam satuan bar (pecahan); TF 1M memakai kalender. */
const span = (a: number, b: number, tf: TF): number => (tf.id === '1M' ? mon(b) - mon(a) : (b - a) / tf.ms);
const shift = (ms: number, k: number, tf: TF): number => (tf.id === '1M' ? monInv(mon(ms) + k) : ms + k * tf.ms);

/**
 * Indeks logical (pecahan) dari waktu t (detik). Di dalam data: interpolasi antar bar;
 * di luar data: ekstrapolasi selebar satu TF per bar. (timeToCoordinate LWC null di luar data, jadi tidak dipakai.)
 */
export function timeToLogical(bars: Candle[], tf: TF, t: number): number | null {
  const n = bars.length;
  if (!n) return null;
  const ms = t * 1000;
  let lo = 0;
  let hi = n - 1;
  let i = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (bars[mid].time <= ms) {
      i = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  if (i < 0) return span(bars[0].time, ms, tf);
  if (i === n - 1) return n - 1 + span(bars[i].time, ms, tf);
  return i + (ms - bars[i].time) / (bars[i + 1].time - bars[i].time);
}

/** Kebalikan timeToLogical; hasil dalam detik. */
export function logicalToTime(bars: Candle[], tf: TF, l: number): number | null {
  const n = bars.length;
  if (!n) return null;
  let ms: number;
  if (l <= 0) ms = shift(bars[0].time, l, tf);
  else if (l >= n - 1) ms = shift(bars[n - 1].time, l - (n - 1), tf);
  else {
    const i = Math.floor(l);
    ms = bars[i].time + (l - i) * (bars[i + 1].time - bars[i].time);
  }
  return ms / 1000;
}

/** Rentang waktu ringkas dari detik: "2d 5h 30m" (bagian nol dilewati; 0 -> "0m"). */
export function spanText(sec: number): string {
  let s = Math.round(Math.abs(sec));
  const d = Math.floor(s / 86400);
  s -= d * 86400;
  const hr = Math.floor(s / 3600);
  s -= hr * 3600;
  const m = Math.floor(s / 60);
  const out = [d ? `${d}d` : '', hr ? `${hr}h` : '', m ? `${m}m` : ''].filter(Boolean);
  return out.length ? out.join(' ') : '0m';
}

/* ---------------- profil volume + regresi (murni, dites unit) ---------------- */

export interface VolRow { lo: number; hi: number; vol: number }
export interface VolProfile { lo: number; hi: number; rows: VolRow[]; max: number; total: number; poc: number }

/**
 * Profil volume rentang tetap: bar yang waktu bukanya di dalam [t0,t1] (detik, urutan bebas).
 * Volume tiap bar dibagi ke baris harga sebanding tumpang-tindih [low,high] bar dengan barisnya
 * (high==low: semua ke baris yang memuat harga itu). poc = indeks baris volume terbesar (-1 bila total 0).
 */
export function volProfile(bars: Candle[], t0: number, t1: number, nRows = 24): VolProfile | null {
  const a = Math.min(t0, t1) * 1000;
  const b = Math.max(t0, t1) * 1000;
  const inR = bars.filter(c => c.time >= a && c.time <= b);
  if (!inR.length) return null;
  let lo = Infinity;
  let hi = -Infinity;
  for (const c of inR) { lo = Math.min(lo, c.low); hi = Math.max(hi, c.high); }
  if (!(hi > lo)) { const pad = Math.abs(lo) * 0.001 || 1; lo -= pad; hi += pad; }
  const n = Math.max(1, Math.min(60, Math.floor(nRows) || 24));
  const step = (hi - lo) / n;
  const rows: VolRow[] = Array.from({ length: n }, (_, i) => ({ lo: lo + i * step, hi: lo + (i + 1) * step, vol: 0 }));
  let total = 0;
  for (const c of inR) {
    const v = Number.isFinite(c.volume) && c.volume > 0 ? c.volume : 0;
    if (!v) continue;
    total += v;
    if (!(c.high > c.low)) {
      const i = Math.max(0, Math.min(n - 1, Math.floor((c.low - lo) / step)));
      rows[i].vol += v;
      continue;
    }
    for (let i = 0; i < n; i++) {
      const ov = Math.min(c.high, rows[i].hi) - Math.max(c.low, rows[i].lo);
      if (ov > 0) rows[i].vol += (v * ov) / (c.high - c.low);
    }
  }
  let max = 0;
  let poc = -1;
  rows.forEach((r, i) => { if (r.vol > max) { max = r.vol; poc = i; } });
  return { lo, hi, rows, max, total, poc };
}

export interface Regression { /** Harga garis regresi di t awal / t akhir rentang. */ a: number; b: number; /** Simpangan baku residual (populasi). */ sd: number; n: number; slope: number }

/** Regresi linear close terhadap waktu (bar dalam [t0,t1] detik); null bila < 2 bar. */
export function regression(bars: Candle[], t0: number, t1: number): Regression | null {
  const lo = Math.min(t0, t1);
  const hi = Math.max(t0, t1);
  const inR = bars.filter(c => c.time / 1000 >= lo && c.time / 1000 <= hi);
  const n = inR.length;
  if (n < 2) return null;
  let mx = 0;
  let my = 0;
  for (const c of inR) { mx += c.time / 1000 - lo; my += c.close; }
  mx /= n; my /= n;
  let sxx = 0;
  let sxy = 0;
  for (const c of inR) { const dx = c.time / 1000 - lo - mx; sxx += dx * dx; sxy += dx * (c.close - my); }
  const slope = sxx > 0 ? sxy / sxx : 0;
  const at = (t: number): number => my + slope * (t - lo - mx);
  let ss = 0;
  for (const c of inR) { const r = c.close - at(c.time / 1000); ss += r * r; }
  return { a: at(lo), b: at(hi), sd: Math.sqrt(ss / n), n, slope };
}

/* ---------------- model + simpan + undo/redo ---------------- */

function cleanStyle(v: unknown): DStyle | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const s = v as DStyle;
  const o: DStyle = {};
  if (typeof s.color === 'string' && /^#[0-9a-f]{6}$/i.test(s.color)) o.color = s.color;
  if ([1, 2, 3, 4].includes(s.width as number)) o.width = s.width;
  if ([0, 1, 2].includes(s.dash as number)) o.dash = s.dash;
  if (typeof s.fill === 'boolean') o.fill = s.fill;
  if (typeof s.opacity === 'number' && Number.isFinite(s.opacity)) o.opacity = Math.max(0, Math.min(1, s.opacity));
  if (typeof s.size === 'number' && Number.isFinite(s.size)) o.size = Math.max(10, Math.min(48, Math.round(s.size)));
  return Object.keys(o).length ? o : undefined;
}

/** vis hanya id TF yang masuk akal ('15m','1D','1W','1M', juga TF kustom '45m'/'2D'); kosong = semua TF. */
function cleanVis(v: unknown): string[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const out = [...new Set(v.filter((x): x is string => typeof x === 'string' && /^\d{1,3}[mDhWM]$/.test(x)))].slice(0, 30);
  return out.length ? out : undefined;
}

export function sanitizeDrawings(a: unknown): Drawing[] {
  if (!Array.isArray(a)) return [];
  const out: Drawing[] = [];
  for (const d of a) {
    if (!d || typeof d.id !== 'string' || !Object.prototype.hasOwnProperty.call(NEED, d.kind) || !Array.isArray(d.pts) || d.kind === 'zoom') continue;
    const k = d.kind as DrawKind;
    if (isVarPts(k) ? d.pts.length < NEED[k] || d.pts.length > maxPts(k) : d.pts.length !== NEED[k]) continue;
    if (!d.pts.every((p: DPt) => p && Number.isFinite(p.t) && Number.isFinite(p.p))) continue;
    const o: Drawing = { id: d.id, kind: d.kind, pts: d.pts.map((p: DPt) => ({ t: p.t, p: p.p })) };
    if (typeof d.txt === 'string') o.txt = d.txt.slice(0, 200);
    const st = cleanStyle(d.style);
    if (st) o.style = st;
    if (d.lock === true) o.lock = true;
    if (d.hide === true) o.hide = true;
    if ([1, 2, 3, 4].includes(d.tps)) o.tps = d.tps;
    const vis = cleanVis(d.vis);
    if (vis) o.vis = vis;
    out.push(o);
    if (out.length >= MAX_DRAW) break;
  }
  return out;
}

/** Daftar gambar simbol aktif (satu daftar per simbol, tampil di semua TF), disimpan di localStorage `apo.draw.v2`. */
export class DrawStore {
  key = '';
  items: Drawing[] = [];
  /** Dipanggil setelah daftar berubah (render ulang + tray). */
  onChange: () => void = () => {};
  private all: Record<string, unknown> | null = null;
  private un: string[] = [];
  private re: string[] = [];

  private book(): Record<string, unknown> {
    if (!this.all) {
      const v = cacheGet<Record<string, unknown>>(KEY) ?? cacheGet<Record<string, unknown>>(OLD_KEY);
      this.all = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    }
    return this.all;
  }

  /** Ganti simbol: muat daftarnya, reset undo/redo. Simbol sama = tidak ada efek. */
  setSymbol(key: string): void {
    if (key === this.key) return;
    this.key = key;
    this.items = sanitizeDrawings(this.book()[key]);
    this.un = [];
    this.re = [];
    this.onChange();
  }

  private persist(): void {
    const b = this.book();
    if (this.items.length) b[this.key] = this.items;
    else delete b[this.key];
    cacheSet(KEY, b);
  }

  /** Simpan keadaan sekarang ke tumpukan undo; panggil SEBELUM mengubah daftar/titik. */
  checkpoint(): void {
    this.un.push(JSON.stringify(this.items));
    if (this.un.length > MAX_UNDO) this.un.shift();
    this.re = [];
  }

  /** Setelah perubahan titik langsung di `items` (seret): simpan + render ulang. */
  commit(): void {
    this.persist();
    this.onChange();
  }

  add(d: Drawing): boolean {
    if (this.items.length >= MAX_DRAW) return false;
    this.checkpoint();
    this.items.push(d);
    this.commit();
    return true;
  }

  remove(id: string): boolean {
    const i = this.items.findIndex(d => d.id === id);
    if (i < 0) return false;
    this.checkpoint();
    this.items.splice(i, 1);
    this.commit();
    return true;
  }

  /** Kembalikan satu perubahan (snapshot terakhir). */
  undo(): boolean {
    const s = this.un.pop();
    if (s === undefined) return false;
    this.re.push(JSON.stringify(this.items));
    this.items = sanitizeDrawings(JSON.parse(s));
    this.commit();
    return true;
  }

  redo(): boolean {
    const s = this.re.pop();
    if (s === undefined) return false;
    this.un.push(JSON.stringify(this.items));
    if (this.un.length > MAX_UNDO) this.un.shift();
    this.items = sanitizeDrawings(JSON.parse(s));
    this.commit();
    return true;
  }

  /** Urutan tumpukan = urutan array: pindah ke paling atas (akhir) / paling bawah (awal). Bisa di-undo. */
  reorder(id: string, to: 'front' | 'back'): boolean {
    const i = this.items.findIndex(d => d.id === id);
    if (i < 0 || (to === 'front' && i === this.items.length - 1) || (to === 'back' && i === 0)) return false;
    this.checkpoint();
    const [d] = this.items.splice(i, 1);
    if (to === 'front') this.items.push(d);
    else this.items.unshift(d);
    this.commit();
    return true;
  }

  /** Hapus semua gambar simbol aktif (bisa di-undo). */
  clear(): boolean {
    if (!this.items.length) return false;
    this.checkpoint();
    this.items = [];
    this.commit();
    return true;
  }

  get canUndo(): boolean {
    return this.un.length > 0;
  }
  get canRedo(): boolean {
    return this.re.length > 0;
  }
}
