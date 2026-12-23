/**
 * Indikator generik 0.4.0: registry (nama/kelompok/parameter) + rumus standar.
 * Semua rumus ditulis sendiri dari definisi publik indikatornya; diverifikasi numerik
 * terhadap hitungan Python independen (lihat HANDOFF). Vals: undefined = belum cukup data.
 */
import { atr, bollinger, ema, rsi, sma, stoch } from './indicators';
import type { IndKey, Vals } from './indicators';
import type { Candle } from './types';

export type IndGroup = 'Trend' | 'Momentum' | 'Volatility' | 'Volume';
export interface IndMeta {
  key: IndKey;
  name: string;
  desc: string;
  group: IndGroup;
  pane: boolean; // true = pane sendiri, false = overlay di pane harga
  /** [label, bawaan, min, max, desimal?] */
  params: Array<[string, number, number, number, boolean?]>;
  /** Garis level di pane (mis. 30/70). */
  bands?: number[];
  /** Indeks seri yang digambar histogram. */
  hist?: number;
  /** Pasangan [atas,bawah] yang diisi latar. */
  fill?: [number, number];
  /** Seri titik (bukan garis menyambung). */
  points?: boolean;
  /** Sambungkan titik jarang (zigzag). */
  sparse?: boolean;
  dec?: number; // desimal legenda; kosong = desimal harga
}

const M = (key: IndKey, name: string, desc: string, group: IndGroup, pane: boolean, params: IndMeta['params'] = [], extra: Partial<IndMeta> = {}): IndMeta =>
  ({ key, name, desc, group, pane, params, ...extra });
const L = (d: number): [string, number, number, number] => ['Length', d, 1, 1000];

export const IND_META: IndMeta[] = [
  M('adx', 'Average Directional Index', 'ADX with +DI / -DI (Wilder)', 'Trend', true, [L(14)], { dec: 2 }),
  M('cci', 'Commodity Channel Index', 'CCI of typical price', 'Momentum', true, [L(20)], { bands: [-100, 100], dec: 2 }),
  M('willr', 'Williams %R', 'Williams percent range', 'Momentum', true, [L(14)], { bands: [-80, -20], dec: 2 }),
  M('mfi', 'Money Flow Index', 'Volume-weighted RSI', 'Volume', true, [L(14)], { bands: [20, 80], dec: 2 }),
  M('obv', 'On Balance Volume', 'Cumulative signed volume', 'Volume', true, [], { dec: 0 }),
  M('psar', 'Parabolic SAR', 'Parabolic stop and reverse', 'Trend', false, [['Start', 0.02, 0.001, 1, true], ['Increment', 0.02, 0.001, 1, true], ['Maximum', 0.2, 0.01, 1, true]], { points: true }),
  M('supertrend', 'Supertrend', 'ATR trailing stop line', 'Trend', false, [['ATR length', 10, 1, 1000], ['Factor', 3, 0.1, 20, true]]),
  M('ichimoku', 'Ichimoku Cloud', 'Tenkan, Kijun, Senkou A/B, Chikou', 'Trend', false, [['Tenkan', 9, 1, 1000], ['Kijun', 26, 1, 1000], ['Senkou B', 52, 1, 1000], ['Displacement', 26, 0, 200]], { fill: [2, 3] }),
  M('donchian', 'Donchian Channels', 'Highest high / lowest low channel', 'Volatility', false, [L(20)], { fill: [0, 2] }),
  M('keltner', 'Keltner Channels', 'EMA ± ATR bands', 'Volatility', false, [['EMA length', 20, 1, 1000], ['ATR length', 10, 1, 1000], ['Multiplier', 2, 0.1, 20, true]], { fill: [0, 2] }),
  M('momentum', 'Momentum', 'Close minus close N bars ago', 'Momentum', true, [L(10)], { bands: [0] }),
  M('roc', 'Rate Of Change', 'Percent change over N bars', 'Momentum', true, [L(9)], { bands: [0], dec: 2 }),
  M('dema', 'Double EMA', 'Double exponential moving average', 'Trend', false, [L(20)]),
  M('tema', 'Triple EMA', 'Triple exponential moving average', 'Trend', false, [L(20)]),
  M('hma', 'Hull Moving Average', 'Hull MA (WMA based)', 'Trend', false, [L(20)]),
  M('wma', 'Weighted Moving Average', 'Linearly weighted moving average', 'Trend', false, [L(20)]),
  M('vwma', 'Volume Weighted MA', 'Volume weighted moving average', 'Volume', false, [L(20)]),
  M('envelopes', 'Envelopes', 'SMA ± percent bands', 'Volatility', false, [L(20), ['Percent', 10, 0.1, 100, true]], { fill: [0, 2] }),
  M('pivot', 'Pivot Points Standard', 'Daily pivots P, R1-R3, S1-S3 (UTC)', 'Trend', false),
  M('zigzag', 'Zig Zag', 'Swing lines by deviation percent', 'Trend', false, [['Deviation %', 5, 0.1, 50, true]], { sparse: true }),
  M('fractals', 'Fractals', 'Williams fractal highs and lows', 'Trend', false, [], { points: true }),
  M('ao', 'Awesome Oscillator', 'SMA5 - SMA34 of median price', 'Momentum', true, [['Fast', 5, 1, 1000], ['Slow', 34, 1, 1000]], { hist: 0 }),
  M('cmf', 'Chaikin Money Flow', 'Money flow volume ratio', 'Volume', true, [L(20)], { bands: [0], dec: 3 }),
  M('bbpb', 'Bollinger Bands %B', 'Position inside Bollinger Bands', 'Volatility', true, [L(20), ['StdDev', 2, 0.1, 10, true]], { bands: [0, 1], dec: 3 }),
  M('bbwidth', 'Bollinger Bands Width', 'Band width relative to basis', 'Volatility', true, [L(20), ['StdDev', 2, 0.1, 10, true]], { dec: 4 }),
  M('stochrsi', 'Stochastic RSI', 'Stochastic of RSI', 'Momentum', true, [['RSI length', 14, 1, 1000], ['Stochastic length', 14, 1, 1000], ['K smoothing', 3, 1, 100], ['D smoothing', 3, 1, 100]], { bands: [20, 80], dec: 2 }),
  M('aroon', 'Aroon', 'Aroon up / down', 'Trend', true, [L(14)], { bands: [50], dec: 2 }),
  M('vortex', 'Vortex Indicator', 'VI+ and VI- trend movement', 'Trend', true, [L(14)], { bands: [1], dec: 3 }),
  M('trix', 'TRIX', 'Triple-smoothed EMA rate of change', 'Momentum', true, [L(18)], { bands: [0], dec: 3 }),
  M('ultimate', 'Ultimate Oscillator', 'Buying pressure over 7/14/28', 'Momentum', true, [['Fast', 7, 1, 1000], ['Middle', 14, 1, 1000], ['Slow', 28, 1, 1000]], { bands: [30, 70], dec: 2 }),
  M('coppock', 'Coppock Curve', 'WMA of summed ROC', 'Momentum', true, [['WMA length', 10, 1, 1000], ['Long ROC', 14, 1, 1000], ['Short ROC', 11, 1, 1000]], { bands: [0], dec: 2 }),
  M('choppiness', 'Choppiness Index', 'Trend vs sideways measure', 'Volatility', true, [L(14)], { bands: [38.2, 61.8], dec: 2 }),
  M('histvol', 'Historical Volatility', 'Annualized log-return stdev %', 'Volatility', true, [L(10)], { dec: 2 }),
  M('linreg', 'Linear Regression', 'Regression line ± deviation bands', 'Trend', false, [L(100), ['Deviation', 2, 0.1, 10, true]], { fill: [0, 2] }),
  M('alligator', 'Williams Alligator', 'Jaw, teeth and lips (SMMA)', 'Trend', false, [['Jaw', 13, 1, 1000], ['Teeth', 8, 1, 1000], ['Lips', 5, 1, 1000]]),
  M('gator', 'Gator Oscillator', 'Alligator line distances', 'Trend', true, [['Jaw', 13, 1, 1000], ['Teeth', 8, 1, 1000], ['Lips', 5, 1, 1000]], { hist: 0 }),
  M('elder', 'Elder Force Index', 'Price change × volume (EMA)', 'Volume', true, [L(13)], { hist: 0, dec: 0 }),
  M('eom', 'Ease Of Movement', 'Price move per volume', 'Volume', true, [L(14)], { bands: [0], dec: 4 }),
  M('mass', 'Mass Index', 'EMA ratio of high-low range', 'Volatility', true, [['EMA length', 9, 1, 1000], ['Sum length', 25, 1, 1000]], { bands: [26.5, 27], dec: 2 }),
  M('kst', 'Know Sure Thing', 'Summed smoothed ROC', 'Momentum', true, [], { bands: [0], dec: 2 }),
  M('dpo', 'Detrended Price Oscillator', 'Close minus shifted SMA', 'Momentum', true, [L(21)], { bands: [0] }),
  M('fisher', 'Fisher Transform', 'Fisher transform of price position', 'Momentum', true, [L(9)], { bands: [0], dec: 3 }),
  M('kama', 'Moving Average Adaptive', 'Kaufman adaptive moving average', 'Trend', false, [['Efficiency length', 10, 1, 1000], ['Fast', 2, 1, 1000], ['Slow', 30, 1, 1000]]),
  M('macross', 'Moving Average Cross', 'Fast and slow EMA', 'Trend', false, [['Fast', 9, 1, 1000], ['Slow', 21, 1, 1000]]),
  M('maribbon', 'Moving Average Ribbon', 'EMA 20/30/40/50/60', 'Trend', false),
  M('chaikinosc', 'Chaikin Oscillator', 'EMA3 - EMA10 of accumulation/distribution', 'Volume', true, [['Fast', 3, 1, 1000], ['Slow', 10, 1, 1000]], { bands: [0], dec: 0 }),
  M('cmo', 'Chande Momentum Oscillator', 'Chande momentum of closes', 'Momentum', true, [L(14)], { bands: [-50, 50], dec: 2 }),
  M('connors', 'Connors RSI', 'RSI + streak RSI + percent rank', 'Momentum', true, [['RSI length', 3, 1, 1000], ['Streak length', 2, 1, 1000], ['Rank length', 100, 1, 1000]], { bands: [10, 90], dec: 2 }),
  M('mcginley', 'McGinley Dynamic', 'McGinley dynamic average', 'Trend', false, [L(14)]),
  M('netvol', 'Net Volume', 'Signed volume per bar', 'Volume', true, [], { hist: 0, dec: 0 }),
  M('ppo', 'Price Oscillator', 'EMA difference in percent', 'Momentum', true, [['Fast', 12, 1, 1000], ['Slow', 26, 1, 1000], ['Signal', 9, 1, 1000]], { bands: [0], dec: 3 }),
  M('rvi', 'Relative Vigor Index', 'Close-open vs high-low vigor', 'Momentum', true, [L(10)], { bands: [0], dec: 3 }),
  M('volosc', 'Volume Oscillator', 'Fast/slow volume SMA difference %', 'Volume', true, [['Fast', 5, 1, 1000], ['Slow', 10, 1, 1000]], { hist: 0, dec: 2 }),
];
export const metaOf = (k: IndKey): IndMeta | undefined => IND_META.find(m => m.key === k);
export const paramsOf = (m: IndMeta, p?: number[]): number[] =>
  m.params.map(([, d, lo, hi], i) => {
    const v = p?.[i];
    return typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
  });

/* ---------------- pembantu ---------------- */
const C = (cs: Candle[]) => cs.map(c => c.close);
const H = (cs: Candle[]) => cs.map(c => c.high);
const Lo = (cs: Candle[]) => cs.map(c => c.low);
const V = (cs: Candle[]) => cs.map(c => c.volume);
const TP = (cs: Candle[]) => cs.map(c => (c.high + c.low + c.close) / 3);
const zip = (a: Vals, b: Vals, f: (x: number, y: number) => number): Vals =>
  a.map((x, i) => (x === undefined || b[i] === undefined ? undefined : f(x, b[i]!)));
const mapV = (a: Vals, f: (x: number, i: number) => number | undefined): Vals => a.map((x, i) => (x === undefined ? undefined : f(x, i)));
/** EMA dari Vals (benih nilai pertama yang ada). */
function emaV(v: Vals, n: number): Vals {
  const out: Vals = [];
  const a = 2 / (n + 1);
  let e: number | undefined;
  let seen = 0;
  v.forEach((x, i) => {
    if (x === undefined) return;
    e = e === undefined ? x : e + a * (x - e);
    if (++seen >= n) out[i] = e;
  });
  return out;
}
function smaV(v: Vals, n: number): Vals {
  const out: Vals = [];
  for (let i = n - 1; i < v.length; i++) {
    let s = 0;
    let ok = true;
    for (let j = 0; j < n; j++) {
      const x = v[i - j];
      if (x === undefined) { ok = false; break; }
      s += x;
    }
    if (ok) out[i] = s / n;
  }
  return out;
}
export function wma(v: number[], n: number): Vals {
  const out: Vals = [];
  const den = (n * (n + 1)) / 2;
  for (let i = n - 1; i < v.length; i++) {
    let s = 0;
    for (let j = 0; j < n; j++) s += v[i - j] * (n - j);
    out[i] = s / den;
  }
  return out;
}
const wmaV = (v: Vals, n: number): Vals => {
  const out: Vals = [];
  const den = (n * (n + 1)) / 2;
  for (let i = n - 1; i < v.length; i++) {
    let s = 0;
    let ok = true;
    for (let j = 0; j < n; j++) {
      const x = v[i - j];
      if (x === undefined) { ok = false; break; }
      s += x * (n - j);
    }
    if (ok) out[i] = s / den;
  }
  return out;
};
/** Wilder smoothing (RMA) dari deret angka. */
function rma(v: number[], n: number): Vals {
  const out: Vals = [];
  let s = 0;
  for (let i = 0; i < v.length; i++) {
    if (i < n) {
      s += v[i] / n;
      if (i === n - 1) out[i] = s;
    } else {
      s = (s * (n - 1) + v[i]) / n;
      out[i] = s;
    }
  }
  return out;
}
const rollMax = (v: number[], n: number): Vals => v.map((_, i) => (i < n - 1 ? undefined : Math.max(...v.slice(i - n + 1, i + 1))));
const rollMin = (v: number[], n: number): Vals => v.map((_, i) => (i < n - 1 ? undefined : Math.min(...v.slice(i - n + 1, i + 1))));
const shiftV = (v: Vals, k: number): Vals => {
  const out: Vals = new Array(v.length + Math.max(0, k));
  v.forEach((x, i) => { if (i + k >= 0) out[i + k] = x; });
  return out;
};
const trs = (cs: Candle[]): number[] => cs.map((c, i) => (i ? Math.max(c.high - c.low, Math.abs(c.high - cs[i - 1].close), Math.abs(c.low - cs[i - 1].close)) : c.high - c.low));

/* ---------------- rumus ---------------- */
export function computeInd(key: IndKey, cs: Candle[], rawP?: number[]): Vals[] {
  const meta = metaOf(key);
  if (!meta || !cs.length) return [];
  const p = paramsOf(meta, rawP).map((v, i) => (meta.params[i]?.[4] ? v : Math.max(1, Math.round(v))));
  const c = C(cs), hi = H(cs), lo = Lo(cs), vol = V(cs), tp = TP(cs);
  switch (key) {
    case 'adx': {
      const n = p[0];
      const pdm: number[] = [0], mdm: number[] = [0];
      for (let i = 1; i < cs.length; i++) {
        const up = hi[i] - hi[i - 1], dn = lo[i - 1] - lo[i];
        pdm.push(up > dn && up > 0 ? up : 0);
        mdm.push(dn > up && dn > 0 ? dn : 0);
      }
      const tr = rma(trs(cs), n), ps = rma(pdm, n), ms = rma(mdm, n);
      const pdi = zip(ps, tr, (a, b) => (b ? (100 * a) / b : 0));
      const mdi = zip(ms, tr, (a, b) => (b ? (100 * a) / b : 0));
      const dx = zip(pdi, mdi, (a, b) => (a + b ? (100 * Math.abs(a - b)) / (a + b) : 0));
      // ADX = RMA dari DX (benih rata-rata n DX pertama yang ada)
      const adx: Vals = [];
      let s = 0, seen = 0;
      dx.forEach((x, i) => {
        if (x === undefined) return;
        seen++;
        if (seen <= n) { s += x / n; if (seen === n) adx[i] = s; }
        else { s = (s * (n - 1) + x) / n; adx[i] = s; }
      });
      return [adx, pdi, mdi];
    }
    case 'cci': {
      const n = p[0], ma = sma(tp, n), out: Vals = [];
      for (let i = n - 1; i < cs.length; i++) {
        let md = 0;
        for (let j = i - n + 1; j <= i; j++) md += Math.abs(tp[j] - ma[i]!);
        md /= n;
        out[i] = md ? (tp[i] - ma[i]!) / (0.015 * md) : 0;
      }
      return [out];
    }
    case 'willr': {
      const n = p[0], hh = rollMax(hi, n), ll = rollMin(lo, n);
      return [c.map((x, i) => (hh[i] === undefined ? undefined : hh[i]! > ll[i]! ? (-100 * (hh[i]! - x)) / (hh[i]! - ll[i]!) : -50))];
    }
    case 'mfi': {
      const n = p[0], out: Vals = [];
      for (let i = n; i < cs.length; i++) {
        let pos = 0, neg = 0;
        for (let j = i - n + 1; j <= i; j++) {
          const mf = tp[j] * vol[j];
          if (tp[j] > tp[j - 1]) pos += mf; else if (tp[j] < tp[j - 1]) neg += mf;
        }
        out[i] = neg === 0 ? 100 : 100 - 100 / (1 + pos / neg);
      }
      return [out];
    }
    case 'obv': {
      const out: Vals = [];
      let s = 0;
      cs.forEach((x, i) => {
        if (i) s += x.close > cs[i - 1].close ? x.volume : x.close < cs[i - 1].close ? -x.volume : 0;
        out[i] = s;
      });
      return [out];
    }
    case 'psar': {
      const [start, inc, max] = p;
      const out: Vals = [];
      let up = cs.length > 1 ? cs[1].close >= cs[0].close : true;
      let sar = up ? lo[0] : hi[0];
      let ep = up ? hi[0] : lo[0];
      let af = start;
      for (let i = 1; i < cs.length; i++) {
        sar = sar + af * (ep - sar);
        if (up) {
          sar = Math.min(sar, lo[i - 1], i > 1 ? lo[i - 2] : lo[i - 1]);
          if (lo[i] < sar) { up = false; sar = ep; ep = lo[i]; af = start; }
          else if (hi[i] > ep) { ep = hi[i]; af = Math.min(max, af + inc); }
        } else {
          sar = Math.max(sar, hi[i - 1], i > 1 ? hi[i - 2] : hi[i - 1]);
          if (hi[i] > sar) { up = true; sar = ep; ep = hi[i]; af = start; }
          else if (lo[i] < ep) { ep = lo[i]; af = Math.min(max, af + inc); }
        }
        out[i] = sar;
      }
      return [out];
    }
    case 'supertrend': {
      const a = atr(cs, p[0]), out: Vals = [];
      let up = true, fu = 0, fl = 0;
      cs.forEach((x, i) => {
        if (a[i] === undefined) return;
        const mid = (x.high + x.low) / 2;
        let bu = mid + p[1] * a[i]!, bl = mid - p[1] * a[i]!;
        if (i && out[i - 1] !== undefined) {
          bu = bu < fu || cs[i - 1].close > fu ? bu : fu;
          bl = bl > fl || cs[i - 1].close < fl ? bl : fl;
        }
        fu = bu; fl = bl;
        if (up && x.close < fl) up = false;
        else if (!up && x.close > fu) up = true;
        out[i] = up ? fl : fu;
      });
      return [out];
    }
    case 'ichimoku': {
      const mid = (n: number): Vals => zip(rollMax(hi, n), rollMin(lo, n), (a, b) => (a + b) / 2);
      const ten = mid(p[0]), kij = mid(p[1]);
      const sa = shiftV(zip(ten, kij, (a, b) => (a + b) / 2), p[3]);
      const sb = shiftV(mid(p[2]), p[3]);
      return [ten, kij, sa, sb, shiftV(c.map(x => x), -p[3])];
    }
    case 'donchian': {
      const up = rollMax(hi, p[0]), dn = rollMin(lo, p[0]);
      return [up, zip(up, dn, (a, b) => (a + b) / 2), dn];
    }
    case 'keltner': {
      const basis = ema(c, p[0]), a = atr(cs, p[1]);
      return [zip(basis, a, (x, y) => x + p[2] * y), basis, zip(basis, a, (x, y) => x - p[2] * y)];
    }
    case 'momentum':
      return [c.map((x, i) => (i >= p[0] ? x - c[i - p[0]] : undefined))];
    case 'roc':
      return [c.map((x, i) => (i >= p[0] && c[i - p[0]] ? (100 * (x - c[i - p[0]])) / c[i - p[0]] : undefined))];
    case 'dema': {
      const e1 = ema(c, p[0]);
      return [zip(e1, emaV(e1, p[0]), (a, b) => 2 * a - b)];
    }
    case 'tema': {
      const e1 = ema(c, p[0]), e2 = emaV(e1, p[0]), e3 = emaV(e2, p[0]);
      return [e1.map((x, i) => (x === undefined || e2[i] === undefined || e3[i] === undefined ? undefined : 3 * x - 3 * e2[i]! + e3[i]!))];
    }
    case 'hma': {
      const n = p[0];
      const half = wma(c, Math.max(1, Math.round(n / 2)));
      const full = wma(c, n);
      const diff = zip(half, full, (a, b) => 2 * a - b);
      return [wmaV(diff, Math.max(1, Math.round(Math.sqrt(n))))];
    }
    case 'wma':
      return [wma(c, p[0])];
    case 'vwma': {
      const pv = sma(c.map((x, i) => x * vol[i]), p[0]), vv = sma(vol, p[0]);
      return [zip(pv, vv, (a, b) => (b ? a / b : NaN)).map(x => (x !== undefined && isFinite(x) ? x : undefined))];
    }
    case 'envelopes': {
      const basis = sma(c, p[0]);
      return [mapV(basis, x => x * (1 + p[1] / 100)), basis, mapV(basis, x => x * (1 - p[1] / 100))];
    }
    case 'pivot': {
      const out: Vals[] = [[], [], [], [], [], [], []];
      let day = -1, dh = 0, dl = 0, dc = 0, prev: [number, number, number] | null = null;
      cs.forEach((x, i) => {
        const d = Math.floor(x.time / 86400000);
        if (d !== day) {
          if (day >= 0) prev = [dh, dl, dc];
          day = d; dh = x.high; dl = x.low;
        }
        dh = Math.max(dh, x.high); dl = Math.min(dl, x.low); dc = x.close;
        if (prev) {
          const [ph, pl, pc] = prev;
          const pp = (ph + pl + pc) / 3, range = ph - pl;
          const vals = [pp, 2 * pp - pl, 2 * pp - ph, pp + range, pp - range, ph + 2 * (pp - pl), pl - 2 * (ph - pp)];
          vals.forEach((v, j) => (out[j][i] = v));
        }
      });
      return out;
    }
    case 'zigzag': {
      const out: Vals = [];
      let dir = 0, extI = 0, ext = c[0];
      for (let i = 1; i < cs.length; i++) {
        if (dir >= 0 && c[i] > ext) { ext = c[i]; extI = i; }
        if (dir <= 0 && c[i] < ext) { ext = c[i]; extI = i; }
        const dev = ext ? Math.abs(c[i] - ext) / Math.abs(ext) * 100 : 0;
        if (dev >= p[0] && i > extI) {
          out[extI] = ext;
          dir = c[i] > ext ? 1 : -1;
          ext = c[i]; extI = i;
        }
      }
      out[extI] = ext;
      if (!out.some(v => v !== undefined && v !== ext)) out[0] = c[0];
      return [out];
    }
    case 'fractals': {
      const up: Vals = [], dn: Vals = [];
      for (let i = 2; i < cs.length - 2; i++) {
        if (hi[i] > hi[i - 1] && hi[i] > hi[i - 2] && hi[i] > hi[i + 1] && hi[i] > hi[i + 2]) up[i] = hi[i];
        if (lo[i] < lo[i - 1] && lo[i] < lo[i - 2] && lo[i] < lo[i + 1] && lo[i] < lo[i + 2]) dn[i] = lo[i];
      }
      return [up, dn];
    }
    case 'ao': {
      const med = cs.map(x => (x.high + x.low) / 2);
      return [zip(sma(med, p[0]), sma(med, p[1]), (a, b) => a - b)];
    }
    case 'cmf': {
      const n = p[0], out: Vals = [];
      const mfv = cs.map(x => (x.high > x.low ? ((x.close - x.low) - (x.high - x.close)) / (x.high - x.low) * x.volume : 0));
      const a = sma(mfv, n), b = sma(vol, n);
      for (let i = 0; i < cs.length; i++) if (a[i] !== undefined && b[i]) out[i] = a[i]! / b[i]!;
      return [out];
    }
    case 'bbpb': {
      const [up, , dn] = bollinger(c, p[0], p[1]);
      return [c.map((x, i) => (up[i] === undefined ? undefined : up[i]! > dn[i]! ? (x - dn[i]!) / (up[i]! - dn[i]!) : 0.5))];
    }
    case 'bbwidth': {
      const [up, mid, dn] = bollinger(c, p[0], p[1]);
      return [up.map((x, i) => (x === undefined || !mid[i] ? undefined : (x - dn[i]!) / mid[i]!))];
    }
    case 'stochrsi': {
      const r = rsi(c, p[0]);
      const fake: Candle[] = cs.map((x, i) => ({ ...x, high: r[i] ?? NaN, low: r[i] ?? NaN, close: r[i] ?? NaN }));
      const valid = fake.filter(x => isFinite(x.close));
      const [k, d] = stoch(valid, p[1], p[2], p[3]);
      const off = cs.length - valid.length;
      const place = (v: Vals): Vals => { const o: Vals = []; v.forEach((x, i) => (o[i + off] = x)); return o; };
      return [place(k), place(d)];
    }
    case 'aroon': {
      const n = p[0], up: Vals = [], dn: Vals = [];
      for (let i = n; i < cs.length; i++) {
        let hiI = i, loI = i;
        for (let j = i - n; j <= i; j++) {
          if (hi[j] >= hi[hiI]) hiI = j;
          if (lo[j] <= lo[loI]) loI = j;
        }
        up[i] = (100 * (n - (i - hiI))) / n;
        dn[i] = (100 * (n - (i - loI))) / n;
      }
      return [up, dn];
    }
    case 'vortex': {
      const n = p[0];
      const vmp: number[] = [0], vmm: number[] = [0];
      for (let i = 1; i < cs.length; i++) {
        vmp.push(Math.abs(hi[i] - lo[i - 1]));
        vmm.push(Math.abs(lo[i] - hi[i - 1]));
      }
      const sum = (v: number[]) => sma(v, n).map(x => (x === undefined ? undefined : x * n));
      const tr = sum(trs(cs));
      return [zip(sum(vmp), tr, (a, b) => (b ? a / b : 0)), zip(sum(vmm), tr, (a, b) => (b ? a / b : 0))];
    }
    case 'trix': {
      const e = emaV(emaV(ema(c, p[0]), p[0]), p[0]);
      return [e.map((x, i) => (x === undefined || i === 0 || e[i - 1] === undefined || !e[i - 1] ? undefined : (100 * (x - e[i - 1]!)) / e[i - 1]!))];
    }
    case 'ultimate': {
      const bp: number[] = [], tr: number[] = [];
      cs.forEach((x, i) => {
        const pc = i ? cs[i - 1].close : x.close;
        bp.push(x.close - Math.min(x.low, pc));
        tr.push(Math.max(x.high, pc) - Math.min(x.low, pc));
      });
      const avg = (n: number) => zip(sma(bp, n), sma(tr, n), (a, b) => (b ? a / b : 0));
      const a1 = avg(p[0]), a2 = avg(p[1]), a3 = avg(p[2]);
      return [a1.map((x, i) => (x === undefined || a2[i] === undefined || a3[i] === undefined ? undefined : (100 * (4 * x + 2 * a2[i]! + a3[i]!)) / 7))];
    }
    case 'coppock': {
      const roc = (n: number): Vals => c.map((x, i) => (i >= n && c[i - n] ? (100 * (x - c[i - n])) / c[i - n] : undefined));
      return [wmaV(zip(roc(p[1]), roc(p[2]), (a, b) => a + b), p[0])];
    }
    case 'choppiness': {
      const n = p[0], a = atr(cs, 1);
      const sumTr = sma(trs(cs), n).map(x => (x === undefined ? undefined : x * n));
      const hh = rollMax(hi, n), ll = rollMin(lo, n);
      void a;
      return [sumTr.map((x, i) => (x === undefined || hh[i] === undefined || hh[i]! <= ll[i]! ? undefined : (100 * Math.log10(x / (hh[i]! - ll[i]!))) / Math.log10(n)))];
    }
    case 'histvol': {
      const n = p[0], out: Vals = [];
      const lr = c.map((x, i) => (i && c[i - 1] > 0 && x > 0 ? Math.log(x / c[i - 1]) : 0));
      // perkiraan bar per tahun dari jarak bar median
      const dt = cs.length > 1 ? (cs[cs.length - 1].time - cs[0].time) / (cs.length - 1) : 3600000;
      const perYear = dt > 0 ? (365.25 * 86400000) / dt : 8760;
      for (let i = n; i < cs.length; i++) {
        const seg = lr.slice(i - n + 1, i + 1);
        const m = seg.reduce((s, x) => s + x, 0) / n;
        const sd = Math.sqrt(seg.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1 || 1));
        out[i] = sd * Math.sqrt(perYear) * 100;
      }
      return [out];
    }
    case 'linreg': {
      const n = p[0], up: Vals = [], mid: Vals = [], dn: Vals = [];
      for (let i = n - 1; i < cs.length; i++) {
        const seg = c.slice(i - n + 1, i + 1);
        const mx = (n - 1) / 2, my = seg.reduce((s, x) => s + x, 0) / n;
        let sxx = 0, sxy = 0;
        seg.forEach((y, j) => { sxx += (j - mx) ** 2; sxy += (j - mx) * (y - my); });
        const slope = sxx ? sxy / sxx : 0;
        const at = (j: number) => my + slope * (j - mx);
        const sd = Math.sqrt(seg.reduce((s, y, j) => s + (y - at(j)) ** 2, 0) / n);
        mid[i] = at(n - 1);
        up[i] = mid[i]! + p[1] * sd;
        dn[i] = mid[i]! - p[1] * sd;
      }
      return [up, mid, dn];
    }
  }
  return computeInd2(key, cs, p);
}

function smma(v: number[], n: number, shift: number): Vals {
  return shiftV(rma(v, n), shift);
}

function computeInd2(key: IndKey, cs: Candle[], p: number[]): Vals[] {
  const c = C(cs), hi = H(cs), lo = Lo(cs), vol = V(cs);
  switch (key) {
    case 'alligator': {
      const med = cs.map(x => (x.high + x.low) / 2);
      return [smma(med, p[0], 8), smma(med, p[1], 5), smma(med, p[2], 3)];
    }
    case 'gator': {
      const med = cs.map(x => (x.high + x.low) / 2);
      const jaw = smma(med, p[0], 8), teeth = smma(med, p[1], 5), lips = smma(med, p[2], 3);
      return [zip(jaw, teeth, (a, b) => Math.abs(a - b)), zip(teeth, lips, (a, b) => -Math.abs(a - b))];
    }
    case 'elder': {
      const raw = cs.map((x, i) => (i ? (x.close - cs[i - 1].close) * x.volume : 0));
      return [ema(raw, p[0])];
    }
    case 'eom': {
      const raw = cs.map((x, i) => {
        if (!i || !x.volume || x.high === x.low) return 0;
        const midMove = (x.high + x.low) / 2 - (cs[i - 1].high + cs[i - 1].low) / 2;
        return midMove / (x.volume / (x.high - x.low));
      });
      return [sma(raw, p[0])];
    }
    case 'mass': {
      const range = cs.map(x => x.high - x.low);
      const e1 = ema(range, p[0]);
      const ratio = zip(e1, emaV(e1, p[0]), (a, b) => (b ? a / b : 0));
      return [smaV(ratio, p[1]).map(x => (x === undefined ? undefined : x * p[1]))];
    }
    case 'kst': {
      const roc = (n: number): Vals => c.map((x, i) => (i >= n && c[i - n] ? (100 * (x - c[i - n])) / c[i - n] : undefined));
      const parts = [smaV(roc(10), 10), smaV(roc(15), 10), smaV(roc(20), 10), smaV(roc(30), 15)];
      const kst: Vals = c.map((_, i) => (parts.some(s => s[i] === undefined) ? undefined : parts[0][i]! + 2 * parts[1][i]! + 3 * parts[2][i]! + 4 * parts[3][i]!));
      return [kst, smaV(kst, 9)];
    }
    case 'dpo': {
      const n = p[0], ma = sma(c, n), shift = Math.floor(n / 2) + 1;
      return [c.map((x, i) => (i - shift >= 0 && ma[i - shift] !== undefined ? x - ma[i - shift]! : undefined))];
    }
    case 'fisher': {
      const n = p[0], hh = rollMax(hi, n), ll = rollMin(lo, n);
      const out: Vals = [], sig: Vals = [];
      let v = 0, f = 0;
      cs.forEach((x, i) => {
        if (hh[i] === undefined) return;
        const mid = (x.high + x.low) / 2;
        const raw = hh[i]! > ll[i]! ? 2 * ((mid - ll[i]!) / (hh[i]! - ll[i]!)) - 1 : 0;
        v = Math.max(-0.999, Math.min(0.999, 0.33 * raw + 0.67 * v));
        const nf = 0.5 * Math.log((1 + v) / (1 - v)) + 0.5 * f;
        sig[i] = f;
        f = nf;
        out[i] = f;
      });
      return [out, sig];
    }
    case 'kama': {
      const n = p[0], fast = 2 / (p[1] + 1), slow = 2 / (p[2] + 1);
      const out: Vals = [];
      let k: number | undefined;
      c.forEach((x, i) => {
        if (i < n) return;
        let noise = 0;
        for (let j = i - n + 1; j <= i; j++) noise += Math.abs(c[j] - c[j - 1]);
        const er = noise ? Math.abs(x - c[i - n]) / noise : 0;
        const sc = (er * (fast - slow) + slow) ** 2;
        k = k === undefined ? x : k + sc * (x - k);
        out[i] = k;
      });
      return [out];
    }
    case 'macross':
      return [ema(c, p[0]), ema(c, p[1])];
    case 'maribbon':
      return [20, 30, 40, 50, 60].map(n => ema(c, n));
    case 'chaikinosc': {
      const ad: number[] = [];
      let s = 0;
      cs.forEach(x => {
        s += x.high > x.low ? ((x.close - x.low) - (x.high - x.close)) / (x.high - x.low) * x.volume : 0;
        ad.push(s);
      });
      return [zip(ema(ad, p[0]), ema(ad, p[1]), (a, b) => a - b)];
    }
    case 'cmo': {
      const n = p[0], out: Vals = [];
      for (let i = n; i < cs.length; i++) {
        let up = 0, dn = 0;
        for (let j = i - n + 1; j <= i; j++) {
          const d = c[j] - c[j - 1];
          if (d > 0) up += d; else dn -= d;
        }
        out[i] = up + dn ? (100 * (up - dn)) / (up + dn) : 0;
      }
      return [out];
    }
    case 'connors': {
      const r1 = rsi(c, p[0]);
      const streak: number[] = [];
      let s = 0;
      c.forEach((x, i) => {
        if (!i || x === c[i - 1]) s = 0;
        else if (x > c[i - 1]) s = s > 0 ? s + 1 : 1;
        else s = s < 0 ? s - 1 : -1;
        streak.push(s);
      });
      const r2 = rsi(streak, p[1]);
      const rank: Vals = c.map((x, i) => {
        if (i < p[2]) return undefined;
        let below = 0;
        for (let j = i - p[2]; j < i; j++) if (c[j] < x) below++;
        return (100 * below) / p[2];
      });
      return [r1.map((x, i) => (x === undefined || r2[i] === undefined || rank[i] === undefined ? undefined : (x + r2[i]! + rank[i]!) / 3))];
    }
    case 'mcginley': {
      const n = p[0], out: Vals = [];
      let m: number | undefined;
      c.forEach((x, i) => {
        m = m === undefined ? x : m + (x - m) / (n * Math.pow(x / m, 4));
        if (i >= n - 1) out[i] = m;
      });
      return [out];
    }
    case 'netvol':
      return [cs.map((x, i) => (!i || x.close === cs[i - 1].close ? 0 : x.close > cs[i - 1].close ? x.volume : -x.volume))];
    case 'ppo': {
      const f = ema(c, p[0]), s = ema(c, p[1]);
      const line = zip(f, s, (a, b) => (b ? (100 * (a - b)) / b : 0));
      const sig = emaV(line, p[2]);
      return [line, sig, zip(line, sig, (a, b) => a - b)];
    }
    case 'rvi': {
      const n = p[0];
      const num = cs.map(x => x.close - x.open), den = cs.map(x => x.high - x.low);
      const sym = (v: number[]) => v.map((x, i) => (i >= 3 ? (x + 2 * v[i - 1] + 2 * v[i - 2] + v[i - 3]) / 6 : 0));
      const a = sma(sym(num), n), b = sma(sym(den), n);
      const line = zip(a, b, (x, y) => (y ? x / y : 0));
      const sig = line.map((x, i) => (x === undefined || i < 3 || line[i - 1] === undefined || line[i - 2] === undefined || line[i - 3] === undefined ? undefined : (x + 2 * line[i - 1]! + 2 * line[i - 2]! + line[i - 3]!) / 6));
      return [line, sig];
    }
    case 'volosc': {
      const f = sma(vol, p[0]), s = sma(vol, p[1]);
      return [zip(f, s, (a, b) => (b ? (100 * (a - b)) / b : 0))];
    }
    default:
      return [];
  }
}

/** Script editor sederhana jujur: ekspresi deret close/open/high/low/volume/hl2/hlc3/ohlc4,
 *  + - * / kurung, sma(x,n) ema(x,n) rsi(x,n) wma(x,n) highest(x,n) lowest(x,n) change(x,n). */
export function evalScript(expr: string, cs: Candle[]): Vals {
  const vars: Record<string, Vals> = {
    close: C(cs), open: cs.map(x => x.open), high: H(cs), low: Lo(cs), volume: V(cs),
    hl2: cs.map(x => (x.high + x.low) / 2), hlc3: TP(cs), ohlc4: cs.map(x => (x.open + x.high + x.low + x.close) / 4),
  };
  let i = 0;
  const peek = () => expr[i] || '';
  const skip = () => { while (peek() === ' ') i++; };
  const bin = (a: Vals, b: Vals, f: (x: number, y: number) => number): Vals =>
    cs.map((_, j) => (a[j] === undefined || b[j] === undefined ? undefined : f(a[j]!, b[j]!)));
  function parseExpr(): Vals {
    let a = parseTerm();
    for (;;) { skip(); const op = peek(); if (op !== '+' && op !== '-') return a; i++; const b = parseTerm(); a = bin(a, b, op === '+' ? (x, y) => x + y : (x, y) => x - y); }
  }
  function parseTerm(): Vals {
    let a = parseFactor();
    for (;;) { skip(); const op = peek(); if (op !== '*' && op !== '/') return a; i++; const b = parseFactor(); a = bin(a, b, op === '*' ? (x, y) => x * y : (x, y) => (y ? x / y : NaN)); }
  }
  function parseFactor(): Vals {
    skip();
    if (peek() === '-') { i++; return mapV(parseFactor(), x => -x); }
    if (peek() === '(') { i++; const a = parseExpr(); skip(); if (peek() === ')') i++; return a; }
    const num = /^[0-9]*\.?[0-9]+/.exec(expr.slice(i));
    if (num) { i += num[0].length; return cs.map(() => Number(num[0])); }
    const id = /^[a-zA-Z_][a-zA-Z0-9_]*/.exec(expr.slice(i));
    if (!id) throw new Error('Ekspresi tidak valid di posisi ' + i);
    const name = id[0].toLowerCase();
    i += id[0].length;
    skip();
    if (peek() === '(') {
      i++;
      const arg = parseExpr();
      skip();
      let n = 14;
      if (peek() === ',') { i++; const nv = parseExpr(); n = Math.max(1, Math.round(nv.find(x => x !== undefined) ?? 14)); }
      skip(); if (peek() === ')') i++;
      const nums = arg.map(x => x ?? NaN);
      if (name === 'sma') return smaV(arg, n);
      if (name === 'ema') return emaV(arg, n);
      if (name === 'wma') return wmaV(arg, n);
      if (name === 'rsi') return rsi(nums, n);
      if (name === 'highest') return rollMax(nums, n);
      if (name === 'lowest') return rollMin(nums, n);
      if (name === 'change') return arg.map((x, j) => (x === undefined || arg[j - n] === undefined ? undefined : x - arg[j - n]!));
      if (name === 'abs') return mapV(arg, x => Math.abs(x));
      throw new Error('Fungsi tidak dikenal: ' + name);
    }
    if (!(name in vars)) throw new Error('Variabel tidak dikenal: ' + name);
    return vars[name];
  }
  const out = parseExpr();
  skip();
  if (i < expr.length) throw new Error('Ekspresi tidak valid di posisi ' + i);
  return out.map(x => (x !== undefined && isFinite(x) ? x : undefined));
}
