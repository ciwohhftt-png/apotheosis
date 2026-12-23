import { cacheGet, cacheSet } from './store';
import type { Candle, TF } from './types';

export type DrawKind = 'trend' | 'extended' | 'arrow' | 'ray' | 'hline' | 'vline' | 'rect' | 'channel' | 'fib' | 'fibext' | 'measure' | 'text' | 'long' | 'short' | 'brush' | 'circle' | 'zoom';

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
}

/** Jumlah titik tiap alat. */
export const NEED: Record<DrawKind, number> = { trend: 2, extended: 2, arrow: 2, ray: 2, hline: 1, vline: 1, rect: 2, channel: 3, fib: 2, fibext: 3, measure: 2, text: 1, long: 2, short: 2, brush: 2, circle: 2, zoom: 2 };
/** Brush: jumlah titik bebas, NEED = minimal. */
export const BRUSH_MAX = 300;

export const MAX_DRAW = 200;
const MAX_UNDO = 50;
const KEY = 'apo.draw.v2';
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

/* ---------------- model + simpan + undo/redo ---------------- */

function cleanStyle(v: unknown): DStyle | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const s = v as DStyle;
  const o: DStyle = {};
  if (typeof s.color === 'string' && /^#[0-9a-f]{6}$/i.test(s.color)) o.color = s.color;
  if ([1, 2, 3, 4].includes(s.width as number)) o.width = s.width;
  if ([0, 1, 2].includes(s.dash as number)) o.dash = s.dash;
  if (typeof s.fill === 'boolean') o.fill = s.fill;
  return Object.keys(o).length ? o : undefined;
}

function sanitize(a: unknown): Drawing[] {
  if (!Array.isArray(a)) return [];
  const out: Drawing[] = [];
  for (const d of a) {
    if (!d || typeof d.id !== 'string' || !Object.prototype.hasOwnProperty.call(NEED, d.kind) || !Array.isArray(d.pts) || (d.kind === 'brush' ? d.pts.length < 2 || d.pts.length > BRUSH_MAX : d.pts.length !== NEED[d.kind as DrawKind]) || d.kind === 'zoom') continue;
    if (!d.pts.every((p: DPt) => p && Number.isFinite(p.t) && Number.isFinite(p.p))) continue;
    const o: Drawing = { id: d.id, kind: d.kind, pts: d.pts.map((p: DPt) => ({ t: p.t, p: p.p })) };
    if (typeof d.txt === 'string') o.txt = d.txt.slice(0, 200);
    const st = cleanStyle(d.style);
    if (st) o.style = st;
    if (d.lock === true) o.lock = true;
    if (d.hide === true) o.hide = true;
    if ([1, 2, 3, 4].includes(d.tps)) o.tps = d.tps;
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
    this.items = sanitize(this.book()[key]);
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
    this.items = sanitize(JSON.parse(s));
    this.commit();
    return true;
  }

  redo(): boolean {
    const s = this.re.pop();
    if (s === undefined) return false;
    this.un.push(JSON.stringify(this.items));
    if (this.un.length > MAX_UNDO) this.un.shift();
    this.items = sanitize(JSON.parse(s));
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
