import type { Candle } from './types';

/** Indeks = indeks bar; undefined = belum cukup data. */
export type Vals = Array<number | undefined>;

export interface IndCfg {
  ema: boolean;
  emaLens: number[];
  rsi: boolean;
  rsiLen: number;
  stoch: boolean;
  k: number;
  smooth: number;
  d: number;
}

export const IND_DEFAULTS: IndCfg = { ema: true, emaLens: [20, 50, 200], rsi: true, rsiLen: 14, stoch: true, k: 14, smooth: 1, d: 3 };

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
    if (i >= n) out[i] = dn === 0 ? 100 : 100 - 100 / (1 + up / dn);
  }
  return out;
}

function sma(v: Vals, n: number): Vals {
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
  const kv = sma(raw, smooth);
  return [kv, sma(kv, d)];
}
