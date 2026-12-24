import type { Candle, ExId, MType, TF } from './types';

export type TfUnit = TF['unit'];

const M = 60e3;
const H = 60 * M;
const D = 24 * H;
const UNIT_MS: Record<TfUnit, number> = { m: M, h: H, D, W: 7 * D, M: 30 * D }; // M = perkiraan (kalender)

/** Batas TF kustom per jenis (agregasi di atas ini tidak masuk akal untuk data bursa). */
export const CUSTOM_MAX: Record<TfUnit, number> = { m: 1440, h: 168, D: 365, W: 52, M: 24 };

const mkTf = (n: number, unit: TfUnit, tok: Partial<TF> = {}): TF => ({ id: `${n}${unit}`, n, unit, ms: n * UNIT_MS[unit], ...tok });

/**
 * Peta timeframe -> token tiap exchange (terverifikasi dari dokumen/CCXT/respons live).
 * Bitget >= 6 jam memakai varian "utc" supaya selaras 00:00 UTC seperti TradingView
 * (varian tanpa "utc" selaras UTC+8). Token yang tidak ada = tidak native di pasar itu,
 * lalu dibuat lewat agregasi bar native yang lebih kecil (lihat baseFor). TF detik tidak ada:
 * data trade saja tidak cukup untuk candle detik yang benar, jadi tidak dipalsukan.
 */
export const TFS: TF[] = [
  mkTf(1, 'm', { bybit: '1', bgS: '1min', bgP: '1m', bn: '1m', ok: '1m' }),
  mkTf(2, 'm'),
  mkTf(3, 'm', { bybit: '3', bgP: '3m', bn: '3m', ok: '3m' }),
  mkTf(5, 'm', { bybit: '5', bgS: '5min', bgP: '5m', bn: '5m', ok: '5m' }),
  mkTf(10, 'm'),
  mkTf(15, 'm', { bybit: '15', bgS: '15min', bgP: '15m', bn: '15m', ok: '15m' }),
  mkTf(30, 'm', { bybit: '30', bgS: '30min', bgP: '30m', bn: '30m', ok: '30m' }),
  mkTf(45, 'm'),
  mkTf(1, 'h', { bybit: '60', bgS: '1h', bgP: '1H', bn: '1h', ok: '1H' }),
  mkTf(2, 'h', { bybit: '120', bgP: '2H', bn: '2h', ok: '2H' }),
  mkTf(3, 'h'),
  mkTf(4, 'h', { bybit: '240', bgS: '4h', bgP: '4H', bn: '4h', ok: '4H' }),
  mkTf(6, 'h', { bybit: '360', bgS: '6Hutc', bgP: '6Hutc', bn: '6h', ok: '6Hutc' }),
  mkTf(8, 'h', { bn: '8h' }), // hanya Binance native; Bybit/Bitget agregasi 4h/1h
  mkTf(12, 'h', { bybit: '720', bgS: '12Hutc', bgP: '12Hutc', bn: '12h', ok: '12Hutc' }),
  mkTf(1, 'D', { bybit: 'D', bgS: '1Dutc', bgP: '1Dutc', bn: '1d', ok: '1Dutc' }),
  mkTf(2, 'D', { ok: '2Dutc' }), // hanya OKX native; lain agregasi 1D
  mkTf(3, 'D', { bgS: '3Dutc', bgP: '3Dutc', bn: '3d', ok: '3Dutc' }), // Bybit tidak punya 3D: agregasi 1D
  mkTf(5, 'D'),
  mkTf(7, 'D'),
  mkTf(14, 'D'),
  mkTf(1, 'W', { bybit: 'W', bgS: '1Wutc', bgP: '1Wutc', bn: '1w', ok: '1Wutc' }),
  mkTf(1, 'M', { bybit: 'M', bgS: '1Mutc', bgP: '1Mutc', bn: '1M', ok: '1Mutc' }),
];

const BUILTIN = new Set(TFS.map(t => t.id));
export const isBuiltinTf = (id: string): boolean => BUILTIN.has(id);

/* ------------------------------ TF kustom ------------------------------ */

const CUSTOM_KEY = 'apo.tf.custom.v1';
let customIds: string[] = [];

function saveCustom(): void {
  try {
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(customIds));
  } catch {
    /* penyimpanan penuh/diblokir: TF kustom tetap jalan sesi ini */
  }
}

/** Sisipkan ke TFS urut ms (supaya roda TF/bar favorit lama ikut melihatnya), tanpa duplikat. */
function insertTf(tf: TF): void {
  if (TFS.some(t => t.id === tf.id)) return;
  const i = TFS.findIndex(t => t.ms > tf.ms);
  if (i < 0) TFS.push(tf);
  else TFS.splice(i, 0, tf);
}

/** Parse id seperti 45m/2D/20D/3W/2M (m kecil = menit, M besar = bulan). null bila tidak sah/di luar batas. */
export function parseTfId(id: string): TF | null {
  const m = /^([1-9]\d*)(m|h|D|W|M)$/.exec(id);
  if (!m) return null;
  const n = Number(m[1]);
  const unit = m[2] as TfUnit;
  if (n > CUSTOM_MAX[unit]) return null;
  const built = TFS.find(t => t.id === id);
  if (built) return built;
  return { ...mkTf(n, unit), custom: true };
}

try {
  const raw: unknown = JSON.parse(localStorage.getItem(CUSTOM_KEY) || '[]');
  if (Array.isArray(raw)) {
    for (const id of raw) {
      if (typeof id !== 'string' || BUILTIN.has(id) || customIds.includes(id)) continue;
      const tf = parseTfId(id);
      if (tf) {
        customIds.push(id);
        insertTf(tf);
      }
    }
  }
} catch {
  /* tidak ada localStorage (tes) / isi rusak: mulai tanpa TF kustom */
}

export const customTfIds = (): string[] => [...customIds];
export const isCustomTf = (id: string): boolean => customIds.includes(id);

/**
 * Tambah TF kustom. Mengembalikan TF-nya, atau string pesan galat (duplikat bawaan/kustom, di luar batas).
 * Tersimpan di localStorage dan langsung masuk TFS.
 */
export function addCustomTf(unit: TfUnit, n: number): TF | string {
  if (!Number.isInteger(n) || n < 1) return 'Enter a whole number of 1 or more.';
  if (n > CUSTOM_MAX[unit]) return `Maximum is ${CUSTOM_MAX[unit]} for this unit.`;
  const id = `${n}${unit}`;
  if (BUILTIN.has(id)) return `${id} is already a built-in timeframe.`;
  if (customIds.includes(id)) return `${id} already exists.`;
  const tf: TF = { ...mkTf(n, unit), custom: true };
  customIds.push(id);
  insertTf(tf);
  saveCustom();
  return tf;
}

/** Hapus TF kustom dari daftar + penyimpanan. tfById masih bisa merekonstruksinya (chart yang sedang memakainya tidak rusak). */
export function removeCustomTf(id: string): boolean {
  if (!customIds.includes(id)) return false;
  customIds = customIds.filter(x => x !== id);
  const i = TFS.findIndex(t => t.id === id);
  if (i >= 0) TFS.splice(i, 1);
  saveCustom();
  return true;
}

/**
 * TF dari id. Selain bawaan/kustom tersimpan, id kustom sah yang tidak tersimpan (mis. baru dihapus
 * tapi masih dipakai chart/setelan lama) tetap direkonstruksi supaya pemanggil tidak menabrak undefined.
 */
export const tfById = (id: string): TF | undefined => TFS.find(t => t.id === id) ?? parseTfId(id) ?? undefined;

/* ------------------------------ penyelarasan UTC ------------------------------ */

const MONDAY0 = 4 * D; // Senin pertama setelah epoch: 1970-01-05 UTC

/** Awal grup (bar) yang memuat ts, selaras UTC: menit/jam/hari dari epoch, minggu mulai Senin, bulan kalender. */
export function groupStart(ts: number, tf: TF): number {
  if (tf.unit === 'W') {
    const day = Math.floor(ts / D) * D;
    const monday = day - ((new Date(day).getUTCDay() + 6) % 7) * D;
    const weeks = Math.round((monday - MONDAY0) / (7 * D));
    return MONDAY0 + Math.floor(weeks / tf.n) * tf.n * 7 * D;
  }
  if (tf.unit === 'M') {
    const d = new Date(ts);
    const idx = (d.getUTCFullYear() - 1970) * 12 + d.getUTCMonth();
    const g = Math.floor(idx / tf.n) * tf.n;
    return Date.UTC(1970 + Math.floor(g / 12), g % 12, 1);
  }
  return Math.floor(ts / tf.ms) * tf.ms;
}

/** Awal bar berikutnya setelah bar yang mulai di prevStart (bulan = kalender UTC, minggu = Senin UTC). */
export function nextStart(prevStart: number, tf: TF): number {
  const g = groupStart(prevStart, tf);
  if (g !== prevStart) {
    // Bar native yang jangkarnya beda (mis. 3D Bitget): hormati awal barnya sendiri.
    if (tf.unit === 'M') {
      const d = new Date(prevStart);
      return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + tf.n, 1);
    }
    return prevStart + tf.ms;
  }
  if (tf.unit === 'M') {
    const d = new Date(prevStart);
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + tf.n, 1);
  }
  return prevStart + tf.ms; // W: ms = n*7 hari, tepat
}

/** Awal bar yang memuat ts. lastStart dipakai hanya bila bar terakhir berjangkar non-epoch (native). */
export function barStartFor(ts: number, lastStart: number, tf: TF): number {
  if (tf.unit !== 'M' && groupStart(lastStart, tf) !== lastStart) {
    return lastStart + Math.floor((ts - lastStart) / tf.ms) * tf.ms;
  }
  return groupStart(ts, tf);
}

/* ------------------------------ agregasi ------------------------------ */

/** Token native TF ini di pasar tersebut, bila ada. */
export const tokenFor = (tf: TF, ex: ExId, type: MType): string | undefined =>
  ex === 'bybit' ? tf.bybit : ex === 'binance' ? tf.bn : ex === 'okx' ? tf.ok : type === 'spot' ? tf.bgS : tf.bgP;

/**
 * Base native terbesar yang membagi habis TF ini di pasar tersebut (rasio = bar base per bar hasil).
 * Bar base tidak boleh melintasi batas grup hasil: base tetap (m/h/D) untuk target tetap/W/M,
 * base W hanya untuk target W, base M hanya untuk target M. null bila TF-nya sendiri native
 * atau tidak ada base (seharusnya tidak terjadi: 1m/1h/1D/1W/1M native di semua pasar).
 */
export function baseFor(tf: TF, ex: ExId, type: MType): { base: TF; ratio: number } | null {
  if (tokenFor(tf, ex, type)) return null;
  let best: { base: TF; ratio: number } | null = null;
  for (const b of TFS) {
    if (b.custom || b.id === '3D' || !tokenFor(b, ex, type)) continue; // 3D native tidak jadi base: jangkar harinya tidak pasti
    let ratio = 0;
    if (tf.unit === 'W' && b.unit === 'W' && tf.n % b.n === 0) ratio = tf.n / b.n;
    else if (tf.unit === 'M' && b.unit === 'M' && tf.n % b.n === 0) ratio = tf.n / b.n;
    else if (b.unit !== 'W' && b.unit !== 'M' && tf.ms % b.ms === 0) {
      // target W/M dari base tetap: rasio perkiraan untuk memilih base terbesar saja
      ratio = tf.unit === 'W' || tf.unit === 'M' ? Math.round(tf.ms / b.ms) : tf.ms / b.ms;
    }
    if (ratio >= 1 && (!best || b.ms > best.base.ms)) best = { base: b, ratio };
  }
  return best;
}

/** TF bisa ditampilkan di pasar ini: native, atau bisa diagregasi dari base native. */
export const supportsTf = (tf: TF, ex: ExId, type: MType): boolean => !!tokenFor(tf, ex, type) || !!baseFor(tf, ex, type);

/**
 * Gabungkan candle base (urut naik) jadi candle TF hasil, selaras UTC.
 * Waktu bar hasil = awal grupnya, walau segmen pertama grup itu kosong (listing di tengah grup).
 * dropLeftPartial: buang grup paling kiri bila segmen pertamanya bukan awal grup — dipakai saat
 * pengambilan base terpotong batas halaman, jadi grup itu mungkin belum lengkap (open/high/low/vol
 * bisa salah). Bila riwayat memang habis di situ, jangan dibuang.
 */
export function aggregateCandles(base: Candle[], tf: TF, dropLeftPartial: boolean): Candle[] {
  const out: Candle[] = [];
  let firstSeg = 0;
  for (const c of base) {
    const g = groupStart(c.time, tf);
    const last = out[out.length - 1];
    if (!last || last.time !== g) {
      if (!out.length) firstSeg = c.time;
      out.push({ time: g, open: c.open, high: c.high, low: c.low, close: c.close, volume: c.volume });
    } else {
      if (c.high > last.high) last.high = c.high;
      if (c.low < last.low) last.low = c.low;
      last.close = c.close;
      last.volume += c.volume;
    }
  }
  if (dropLeftPartial && out.length && firstSeg > out[0].time) out.shift();
  return out;
}
