import type { Candle } from './types';

/** Indeks = indeks bar; undefined = belum cukup data. */
export type Vals = Array<number | undefined>;

export interface IndCfg {
  ema: boolean;
  emaLens: number[];
  sma: boolean;
  smaLens: number[];
  bb: boolean;
  bbLen: number;
  bbMult: number;
  vwap: boolean;
  rsi: boolean;
  rsiLen: number;
  /** RSI ala spec: source, smoothing MA (SMA/EMA/RMA/WMA) + panjang, BB stddev di atas MA. */
  rsiSrc?: string;
  rsiMaType?: string;
  rsiMaLen?: number;
  rsiBbMult?: number;
  rsiShowMa?: boolean;
  rsiShowBb?: boolean;
  rsiBands?: boolean;
  rsiFill?: boolean;
  rsiMaCol?: string;
  stoch: boolean;
  k: number;
  smooth: number;
  d: number;
  macd: boolean;
  macdFast: number;
  macdSlow: number;
  macdSignal: number;
  atr: boolean;
  atrLen: number;
  /** Indikator generik 0.4.0: nyala/mati per kunci (bawaan mati). */
  [k: string]: unknown;
  /** Parameter indikator generik (urutan sesuai IND_META di ind2.ts). */
  p?: Partial<Record<IndKey, number[]>>;
  /** Urutan pane indikator (visual order). */
  order?: IndKey[];
  /** Pin label nilai terakhir ke sumbu pane. */
  pin?: Partial<Record<IndKey, boolean>>;
  script?: string;
  scriptOn?: boolean;
  /** Mata di legend: indikator tetap terpasang tapi garis/pane disembunyikan. */
  hide?: Partial<Record<IndKey, boolean>>;
  /** Warna utama per indikator (gaya); kosong = warna bawaan. */
  col?: Partial<Record<IndKey, string>>;
  /** Ketebalan garis 1-4 per indikator. */
  wid?: Partial<Record<IndKey, number>>;
  /** Hanya tampil di TF ini; kosong/absen = semua TF. */
  vis?: Partial<Record<IndKey, string[]>>;
}

/** Kunci indikator yang bisa dinyalakan/dimatikan (panel Indicators + Object Tree). Volume terpisah di State.vol. */
export type IndKey = 'ema' | 'sma' | 'bb' | 'vwap' | 'rsi' | 'stoch' | 'macd' | 'atr' | 'adx' | 'cci' | 'willr' | 'mfi' | 'obv' | 'psar' | 'supertrend' | 'ichimoku' | 'donchian' | 'keltner' | 'momentum' | 'roc' | 'dema' | 'tema' | 'hma' | 'wma' | 'vwma' | 'envelopes' | 'pivot' | 'zigzag' | 'fractals' | 'ao' | 'cmf' | 'bbpb' | 'bbwidth' | 'stochrsi' | 'aroon' | 'vortex' | 'trix' | 'ultimate' | 'coppock' | 'choppiness' | 'histvol' | 'linreg' | 'alligator' | 'gator' | 'elder' | 'eom' | 'mass' | 'kst' | 'dpo' | 'fisher' | 'kama' | 'macross' | 'maribbon' | 'chaikinosc' | 'cmo' | 'connors' | 'mcginley' | 'netvol' | 'ppo' | 'rvi' | 'volosc';

/** Indikator baru (SMA/BB/VWAP/MACD/ATR) bawaan MATI supaya chart lama tidak makin ramai. */
export const IND_DEFAULTS: IndCfg = {
  ema: false, emaLens: [20, 50, 200],
  sma: false, smaLens: [20],
  bb: false, bbLen: 20, bbMult: 2,
  vwap: false,
  rsi: false, rsiLen: 14,
  stoch: false, k: 14, smooth: 1, d: 3,
  macd: false, macdFast: 12, macdSlow: 26, macdSignal: 9,
  atr: false, atrLen: 14,
};

/**
 * Bersihkan konfigurasi indikator dari penyimpanan. State lama (sebelum SMA/BB/VWAP/MACD/ATR ada)
 * tidak punya field baru: field itu diisi bawaan (mati), setelan lama dipertahankan apa adanya.
 * Nilai rusak (bukan angka, di luar rentang, larik kosong) diganti bawaan per field.
 */
export const IND_KEYS: IndKey[] = ['ema', 'sma', 'bb', 'vwap', 'rsi', 'stoch', 'macd', 'atr', 'adx', 'cci', 'willr', 'mfi', 'obv', 'psar', 'supertrend', 'ichimoku', 'donchian', 'keltner', 'momentum', 'roc', 'dema', 'tema', 'hma', 'wma', 'vwma', 'envelopes', 'pivot', 'zigzag', 'fractals', 'ao', 'cmf', 'bbpb', 'bbwidth', 'stochrsi', 'aroon', 'vortex', 'trix', 'ultimate', 'coppock', 'choppiness', 'histvol', 'linreg', 'alligator', 'gator', 'elder', 'eom', 'mass', 'kst', 'dpo', 'fisher', 'kama', 'macross', 'maribbon', 'chaikinosc', 'cmo', 'connors', 'mcginley', 'netvol', 'ppo', 'rvi', 'volosc'];
function cleanMap<T>(raw: unknown, f: (v: unknown) => T | undefined): Partial<Record<IndKey, T>> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const out: Partial<Record<IndKey, T>> = {};
  for (const k of IND_KEYS) {
    const v = f((raw as Record<string, unknown>)[k]);
    if (v !== undefined) out[k] = v;
  }
  return Object.keys(out).length ? out : undefined;
}

export function cleanInd(raw: unknown): IndCfg {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const bool = (v: unknown, def: boolean): boolean => (typeof v === 'boolean' ? v : def);
  const num = (v: unknown, def: number, min: number, max: number, int = true): number => {
    if (typeof v !== 'number' || !isFinite(v)) return def;
    const x = int ? Math.round(v) : v;
    return x >= min && x <= max ? x : def;
  };
  const lens = (v: unknown, def: number[]): number[] => {
    if (!Array.isArray(v)) return [...def];
    const out = v.filter((x): x is number => typeof x === 'number' && isFinite(x)).map(x => Math.round(x)).filter(x => x >= 1 && x <= 1000).slice(0, 5);
    return out.length ? out : [...def];
  };
  const d = IND_DEFAULTS;
  return {
    ema: bool(r.ema, d.ema), emaLens: lens(r.emaLens, d.emaLens),
    sma: bool(r.sma, d.sma), smaLens: lens(r.smaLens, d.smaLens),
    bb: bool(r.bb, d.bb), bbLen: num(r.bbLen, d.bbLen, 2, 1000), bbMult: num(r.bbMult, d.bbMult, 0.1, 10, false),
    vwap: bool(r.vwap, d.vwap),
    rsi: bool(r.rsi, d.rsi), rsiLen: num(r.rsiLen, d.rsiLen, 1, 1000),
    rsiSrc: ['close', 'open', 'high', 'low', 'hl2', 'hlc3', 'ohlc4'].includes(r.rsiSrc as string) ? (r.rsiSrc as string) : 'close',
    rsiMaType: ['SMA', 'EMA', 'RMA', 'WMA'].includes(r.rsiMaType as string) ? (r.rsiMaType as string) : 'SMA',
    rsiMaLen: num(r.rsiMaLen, 14, 1, 1000),
    rsiBbMult: num(r.rsiBbMult, 2, 0.1, 10, false),
    rsiShowMa: r.rsiShowMa !== false,
    rsiShowBb: r.rsiShowBb !== false,
    rsiBands: r.rsiBands !== false,
    rsiFill: r.rsiFill !== false,
    rsiMaCol: typeof r.rsiMaCol === 'string' && /^#[0-9a-f]{6}$/i.test(r.rsiMaCol) ? r.rsiMaCol : undefined,
    stoch: bool(r.stoch, d.stoch), k: num(r.k, d.k, 1, 1000), smooth: num(r.smooth, d.smooth, 1, 1000), d: num(r.d, d.d, 1, 1000),
    macd: bool(r.macd, d.macd), macdFast: num(r.macdFast, d.macdFast, 1, 500), macdSlow: num(r.macdSlow, d.macdSlow, 1, 500), macdSignal: num(r.macdSignal, d.macdSignal, 1, 500),
    atr: bool(r.atr, d.atr), atrLen: num(r.atrLen, d.atrLen, 1, 1000),
    hide: cleanMap(r.hide, v => v === true),
    col: cleanMap(r.col, v => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : undefined)),
    wid: cleanMap(r.wid, v => ([1, 2, 3, 4].includes(v as number) ? (v as number) : undefined)),
    vis: cleanMap(r.vis, v => (Array.isArray(v) && v.length && v.every(x => typeof x === 'string' && x.length <= 8) ? [...v] : undefined)),
    ...Object.fromEntries(IND_KEYS.slice(8).map(k => [k, r[k] === true])),
    p: cleanMap(r.p, v => (Array.isArray(v) && v.length && v.every(x => typeof x === 'number' && isFinite(x)) ? v.slice(0, 6) : undefined)),
    order: Array.isArray(r.order) ? (r.order.filter((x): x is IndKey => IND_KEYS.includes(x as IndKey)).slice(0, 60)) : undefined,
    pin: cleanMap(r.pin, v => v === true),
    script: typeof r.script === 'string' ? r.script.slice(0, 300) : undefined,
    scriptOn: r.scriptOn === true,
  } as IndCfg;
}

/** Sama dengan pandas ewm(span=n, adjust=False) / `ta`: benih nilai pertama, tampil mulai bar ke-n. */
export function ema(v: number[], n: number): Vals {
  const a = 2 / (n + 1);
  const out: Vals = [];
  let e = 0;
  v.forEach((x, i) => {
    e = i ? e + a * (x - e) : x;
    out[i] = i >= n - 1 ? e : undefined;
  });
  return out;
}

/** SMA (moving average sederhana) n bar terakhir; tampil mulai bar ke-n. Jendela geser O(n). */
export function sma(v: number[], n: number): Vals {
  const out: Vals = [];
  let s = 0;
  for (let i = 0; i < v.length; i++) {
    s += v[i];
    if (i >= n) s -= v[i - n];
    if (i >= n - 1) out[i] = s / n;
  }
  return out;
}

/**
 * Bollinger Bands: basis = SMA n, pita = basis ± mult × simpangan baku POPULASI (dibagi n, bukan n-1)
 * dari n close terakhir — sama dengan TradingView/ta. Mengembalikan [atas, basis, bawah].
 */
export function bollinger(c: number[], n: number, mult: number): [Vals, Vals, Vals] {
  const up: Vals = [];
  const mid: Vals = [];
  const lo: Vals = [];
  let s = 0;
  let sq = 0;
  for (let i = 0; i < c.length; i++) {
    s += c[i];
    sq += c[i] * c[i];
    if (i >= n) {
      s -= c[i - n];
      sq -= c[i - n] * c[i - n];
    }
    if (i >= n - 1) {
      const m = s / n;
      const sd = Math.sqrt(Math.max(0, sq / n - m * m));
      mid[i] = m;
      up[i] = m + mult * sd;
      lo[i] = m - mult * sd;
    }
  }
  return [up, mid, lo];
}

/**
 * VWAP harian: Σ(typical price × volume) / Σvolume sejak awal hari UTC berjalan
 * (typical price = (high+low+close)/3). Reset tiap pergantian hari UTC — pas untuk crypto 24 jam.
 * Bar tanpa volume kumulatif (Σvolume = 0) = undefined.
 */
export function vwap(cs: Candle[]): Vals {
  const out: Vals = [];
  let day = -1;
  let pv = 0;
  let vol = 0;
  cs.forEach((c, i) => {
    const d = Math.floor(c.time / 86400000);
    if (d !== day) {
      day = d;
      pv = 0;
      vol = 0;
    }
    pv += ((c.high + c.low + c.close) / 3) * c.volume;
    vol += c.volume;
    out[i] = vol > 0 ? pv / vol : undefined;
  });
  return out;
}

/**
 * MACD(fast, slow, signal): garis = EMA fast − EMA slow (EMA sama seperti ema() di atas,
 * tampil setelah slow bar), sinyal = EMA signal dari garis MACD (benih = nilai MACD pertama,
 * tampil setelah signal nilai), histogram = garis − sinyal. Mengembalikan [garis, sinyal, histogram].
 */
export function macd(c: number[], fast: number, slow: number, signal: number): [Vals, Vals, Vals] {
  const f = ema(c, fast);
  const s = ema(c, slow);
  const line: Vals = [];
  const sig: Vals = [];
  const hist: Vals = [];
  const a = 2 / (signal + 1);
  let e = 0;
  let seen = 0;
  for (let i = 0; i < c.length; i++) {
    if (f[i] === undefined || s[i] === undefined) continue;
    const m = f[i]! - s[i]!;
    line[i] = m;
    e = seen ? e + a * (m - e) : m;
    seen++;
    if (seen >= signal) {
      sig[i] = e;
      hist[i] = m - e;
    }
  }
  return [line, sig, hist];
}

/**
 * ATR Wilder n: true range = max(high−low, |high−close kemarin|, |low−close kemarin|);
 * nilai pertama (bar ke-n, indeks n) = rata-rata n TR pertama, sesudahnya
 * ATR = (ATR kemarin × (n−1) + TR) / n — sama dengan ta.atr TradingView.
 */
export function atr(cs: Candle[], n: number): Vals {
  const out: Vals = [];
  let a = 0;
  for (let i = 1; i < cs.length; i++) {
    const c = cs[i];
    const pc = cs[i - 1].close;
    const tr = Math.max(c.high - c.low, Math.abs(c.high - pc), Math.abs(c.low - pc));
    if (i <= n) {
      a += tr / n;
      if (i === n) out[i] = a;
    } else {
      a = (a * (n - 1) + tr) / n;
      out[i] = a;
    }
  }
  return out;
}

/** RSI Wilder seperti TradingView (ta.rsi): rata-rata awal = SMA n perubahan pertama. */
export function rsi(c: number[], n: number): Vals {
  const out: Vals = [];
  let up = 0;
  let dn = 0;
  for (let i = 1; i < c.length; i++) {
    const u = Math.max(c[i] - c[i - 1], 0);
    const w = Math.max(c[i - 1] - c[i], 0);
    if (i <= n) {
      up += u / n;
      dn += w / n;
    } else {
      up += (u - up) / n;
      dn += (w - dn) / n;
    }
    if (i >= n) out[i] = dn === 0 ? (up === 0 ? 50 : 100) : 100 - 100 / (1 + up / dn); // datar total = netral 50, naik tanpa turun = 100 (D-10)
  }
  return out;
}

/** Seri sumber indikator: close/open/high/low/hl2/hlc3/ohlc4 (nyata dari candle). */
export function srcVals(cs: Candle[], src: string | undefined): number[] {
  switch (src) {
    case 'open': return cs.map(c => c.open);
    case 'high': return cs.map(c => c.high);
    case 'low': return cs.map(c => c.low);
    case 'hl2': return cs.map(c => (c.high + c.low) / 2);
    case 'hlc3': return cs.map(c => (c.high + c.low + c.close) / 3);
    case 'ohlc4': return cs.map(c => (c.open + c.high + c.low + c.close) / 4);
    default: return cs.map(c => c.close);
  }
}

/** MA atas seri bernilai sebagian (RSI smoothing): SMA/EMA/RMA/WMA, tampil sesudah n nilai. */
export function maVals(v: Vals, n: number, type: string): Vals {
  const out: Vals = [];
  if (type === 'EMA' || type === 'RMA') {
    const a = type === 'EMA' ? 2 / (n + 1) : 1 / n;
    let e = 0;
    let seen = 0;
    v.forEach((x, i) => {
      if (x === undefined) return;
      e = seen ? e + a * (x - e) : x;
      seen++;
      if (seen >= n) out[i] = e;
    });
    return out;
  }
  for (let i = 0; i < v.length; i++) {
    if (i < n - 1) continue;
    let s = 0;
    let wsum = 0;
    let ok = true;
    for (let j = 0; j < n; j++) {
      const x = v[i - j];
      if (x === undefined) { ok = false; break; }
      const w = type === 'WMA' ? n - j : 1;
      s += x * w;
      wsum += w;
    }
    if (ok) out[i] = s / wsum;
  }
  return out;
}

/** Bollinger di atas seri sebagian (RSI): basis = MA yang diberikan, pita ± mult × sd populasi jendela n. */
export function bbVals(v: Vals, basis: Vals, n: number, mult: number): [Vals, Vals] {
  const up: Vals = [];
  const lo: Vals = [];
  for (let i = n - 1; i < v.length; i++) {
    if (basis[i] === undefined) continue;
    let s = 0;
    let sq = 0;
    let ok = true;
    for (let j = 0; j < n; j++) {
      const x = v[i - j];
      if (x === undefined) { ok = false; break; }
      s += x;
      sq += x * x;
    }
    if (!ok) continue;
    const m = s / n;
    const sd = Math.sqrt(Math.max(0, sq / n - m * m));
    up[i] = basis[i]! + mult * sd;
    lo[i] = basis[i]! - mult * sd;
  }
  return [up, lo];
}

function smaVals(v: Vals, n: number): Vals {
  const out: Vals = [];
  for (let i = n - 1; i < v.length; i++) {
    let s = 0;
    let j = 0;
    for (; j < n; j++) {
      const x = v[i - j];
      if (x === undefined) break;
      s += x;
    }
    if (j === n) out[i] = s / n;
  }
  return out;
}

export function stoch(cs: Candle[], k: number, smooth: number, d: number): [Vals, Vals] {
  const raw: Vals = [];
  for (let i = k - 1; i < cs.length; i++) {
    let hi = -Infinity;
    let lo = Infinity;
    for (let j = i - k + 1; j <= i; j++) {
      hi = Math.max(hi, cs[j].high);
      lo = Math.min(lo, cs[j].low);
    }
    raw[i] = hi > lo ? (100 * (cs[i].close - lo)) / (hi - lo) : 50;
  }
  const kv = smaVals(raw, smooth);
  return [kv, smaVals(kv, d)];
}
