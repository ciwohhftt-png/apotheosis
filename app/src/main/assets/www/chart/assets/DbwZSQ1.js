const n=`// Technical Ratings Strategy (st_techratings) as a strategy script: the Technical Ratings rating
// ("Rating is based on": MAs, Oscillators or All) above 0.5 (Strong Buy) buys, under -0.5 (Strong
// Sell) sells; every trade gets a stop loss 3 ATR(14) away and a trailing stop that starts 5 ATR in
// profit and trails 2 ATR behind the best price. Rules of scripts.rs \`TechRatings\`; the rating is
// indb.rs \`ratings\`, the same rules as the Technical Ratings indicator.
import { choice, columns, rgb, strategy } from '../../../sdk';
import * as ta from '../../../ta';
import { fmax, fmin, roundAway } from '../../../num';

type Candles = { t: ArrayLike<number>; h: Float64Array; l: Float64Array; c: Float64Array; v: Float64Array };

/** One rule's vote: 1 buy, -1 sell, 0 neutral, NaN without data. */
function vote(buy: boolean, sell: boolean, known: boolean): number {
  if (!known) return NaN;
  if (buy) return 1;
  if (sell) return -1;
  return 0;
}

/** Running sum and count of the votes with data, per candle. */
interface Votes { sum: Float64Array; cnt: Uint16Array }
const votes = (n: number): Votes => ({ sum: new Float64Array(n), cnt: new Uint16Array(n) });

function add(v: Votes, i: number, x: number) {
  if (!Number.isFinite(x)) return;
  v.sum[i] = v.sum[i]! + x;
  v.cnt[i] = v.cnt[i]! + 1;
}

/** The mean vote per candle (NaN without any). */
function mean(v: Votes): Float64Array {
  const n = v.sum.length;
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) out[i] = v.cnt[i]! > 0 ? v.sum[i]! / v.cnt[i]! : NaN;
  return out;
}

/** The previous candle's value (NaN on the first). */
const prev = (s: ArrayLike<number>, i: number) => (i > 0 ? s[i - 1]! : NaN);

/** Each value rounded to 9 decimals, in place (running sums leave 1e-13 noise). */
function tidy(s: Float64Array): Float64Array {
  for (let i = 0; i < s.length; i++) s[i] = roundAway(s[i]! * 1e9) / 1e9;
  return s;
}

/** Each value, or the latest finite one before it. */
function held(src: ArrayLike<number>): Float64Array {
  const out = new Float64Array(src.length);
  let last = NaN;
  for (let i = 0; i < src.length; i++) {
    if (Number.isFinite(src[i]!)) last = src[i]!;
    out[i] = last;
  }
  return out;
}

/** A moving average's vote: buy under the close, sell over it. */
function maRule(v: Votes, m: ArrayLike<number>, c: ArrayLike<number>) {
  for (let i = 0; i < v.sum.length; i++) add(v, i, vote(m[i]! < c[i]!, m[i]! > c[i]!, Number.isFinite(m[i]!)));
}

/** (highest high + lowest low) / 2 over \`len\` candles. */
function midline(d: Candles, len: number) {
  const hh = ta.highest(d.h, len);
  const ll = ta.lowest(d.l, len);
  for (let i = 0; i < hh.length; i++) hh[i] = (hh[i]! + ll[i]!) / 2;
  return hh;
}

/** Ichimoku: span A over B, base over A, conversion over base and the close over conversion: buy;
 * all the other way: sell (the spans as plotted 26 candles ahead). */
function cloudRule(v: Votes, d: Candles) {
  const c = d.c;
  const conv = midline(d, 9);
  const base = midline(d, 26);
  const lb = midline(d, 52);
  for (let i = 0; i < v.sum.length; i++) {
    const a = i >= 25 ? (conv[i - 25]! + base[i - 25]!) / 2 : NaN;
    const b = i >= 25 ? lb[i - 25]! : NaN;
    const known = Number.isFinite(a + b + conv[i]! + base[i]!);
    const buy = a > b && base[i]! > a && conv[i]! > base[i]! && c[i]! > conv[i]!;
    const sell = a < b && base[i]! < a && conv[i]! < base[i]! && c[i]! < conv[i]!;
    add(v, i, vote(buy, sell, known));
  }
}

/** A turning oscillator: under \`lo\` and rising: buy; over \`hi\` and falling: sell. */
function turnRule(v: Votes, s: ArrayLike<number>, lo: number, hi: number) {
  for (let i = 0; i < v.sum.length; i++) {
    const x = s[i]!;
    const p = prev(s, i);
    add(v, i, vote(x < lo && x > p, x > hi && x < p, Number.isFinite(x + p)));
  }
}

/** Stochastic (%K 14 smoothed 3, %D 3): %K over %D, both under 20: buy; under, both over 80: sell. */
function stochRule(v: Votes, d: Candles) {
  const k = tidy(ta.sma(ta.stoch(d.c, d.h, d.l, 14), 3));
  const dd = tidy(ta.sma(k, 3));
  for (let i = 0; i < v.sum.length; i++) {
    const a = k[i]!;
    const b = dd[i]!;
    add(v, i, vote(a < 20 && b < 20 && a > b, a > 80 && b > 80 && a < b, Number.isFinite(a + b)));
  }
}

/** CCI of a series over \`len\`. */
function cciOf(src: ArrayLike<number>, len: number) {
  const ma = ta.sma(src, len);
  const dv = ta.dev(src, len);
  const out = new Float64Array(src.length);
  for (let i = 0; i < src.length; i++) out[i] = dv[i] !== 0 ? (src[i]! - ma[i]!) / (0.015 * dv[i]!) : NaN;
  return out;
}

/** ADX 14 over 20 and rising, with +DI over -DI: buy; -DI over +DI: sell. */
function adxRule(v: Votes, d: Candles) {
  const n = v.sum.length;
  const { h, l, c } = d;
  const pdm = ta.nan(n);
  const mdm = ta.nan(n);
  const trn = ta.nan(n);
  for (let i = 1; i < n; i++) {
    const up = h[i]! - h[i - 1]!;
    const down = l[i - 1]! - l[i]!;
    pdm[i] = up > down && up > 0 ? up : 0;
    mdm[i] = down > up && down > 0 ? down : 0;
    const pc = c[i - 1]!;
    trn[i] = fmax(fmax(h[i]! - l[i]!, Math.abs(h[i]! - pc)), Math.abs(l[i]! - pc));
  }
  const trur = ta.rma(trn, 14);
  const rp = ta.rma(pdm, 14);
  const rm = ta.rma(mdm, 14);
  for (let i = 0; i < n; i++) {
    rp[i] = 100 * rp[i]! / trur[i]!;
    rm[i] = 100 * rm[i]! / trur[i]!;
  }
  const plus = held(rp);
  const minus = held(rm);
  const ratio = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const s = plus[i]! + minus[i]!;
    ratio[i] = Math.abs(plus[i]! - minus[i]!) / (s === 0 ? 1 : s);
  }
  const adx = ta.rma(ratio, 14);
  for (let i = 0; i < n; i++) adx[i] = 100 * adx[i]!;
  for (let i = 0; i < n; i++) {
    const a = adx[i]!;
    const p = prev(adx, i);
    const known = Number.isFinite(plus[i]! + minus[i]! + a + p);
    add(v, i, vote(plus[i]! > minus[i]! && a > 20 && a > p, plus[i]! < minus[i]! && a > 20 && a > p, known));
  }
}

/** Awesome Oscillator (SMA 5 minus SMA 34 of hl2): crossing above zero, or a saucer above it: buy;
 * the mirror image: sell. No vote on the first two candles. */
function aoRule(v: Votes, d: Candles) {
  const n = v.sum.length;
  const hl2 = new Float64Array(n);
  for (let i = 0; i < n; i++) hl2[i] = (d.h[i]! + d.l[i]!) / 2;
  const s5 = ta.sma(hl2, 5);
  const s34 = ta.sma(hl2, 34);
  for (let i = 2; i < n; i++) {
    const a0 = s5[i]! - s34[i]!;
    const a1 = s5[i - 1]! - s34[i - 1]!;
    const a2 = s5[i - 2]! - s34[i - 2]!;
    const buy = (a0 > 0 && a1 <= 0) || (a0 > 0 && a1 > 0 && a0 > a1 && a2 > a1);
    const sell = (a0 < 0 && a1 >= 0) || (a0 < 0 && a1 < 0 && a0 < a1 && a2 < a1);
    add(v, i, vote(buy, sell, Number.isFinite(a0 + a1 + a2)));
  }
}

/** Momentum (the close minus the close 10 candles back): rising: buy, falling: sell. */
function momRule(v: Votes, c: ArrayLike<number>) {
  const n = v.sum.length;
  const mom = ta.nan(n);
  for (let i = 10; i < n; i++) mom[i] = c[i]! - c[i - 10]!;
  for (let i = 0; i < n; i++) {
    const x = mom[i]!;
    const p = prev(mom, i);
    add(v, i, vote(x > p, x < p, Number.isFinite(x + p)));
  }
}

/** MACD (EMA 12 minus EMA 26) against its EMA 9: above: buy, below: sell. */
function macdRule(v: Votes, c: ArrayLike<number>) {
  const n = v.sum.length;
  const macd = ta.ema(c, 12);
  const e26 = ta.ema(c, 26);
  for (let i = 0; i < n; i++) macd[i] = macd[i]! - e26[i]!;
  const sig = ta.ema(macd, 9);
  for (let i = 0; i < n; i++) add(v, i, vote(macd[i]! > sig[i]!, macd[i]! < sig[i]!, Number.isFinite(macd[i]! + sig[i]!)));
}

/** Stochastic RSI (on RSI 14): the stochastic's vote, buying only under EMA 50, selling only over it. */
function stochRsiRule(v: Votes, rsi: Float64Array, c: ArrayLike<number>, ema50: Float64Array) {
  const k = tidy(ta.sma(ta.stoch(rsi, rsi, rsi, 14), 3));
  const dd = tidy(ta.sma(k, 3));
  for (let i = 0; i < v.sum.length; i++) {
    const up = c[i]! > ema50[i]!;
    const down = c[i]! < ema50[i]!;
    const a = k[i]!;
    const b = dd[i]!;
    add(v, i, vote(down && a < 20 && b < 20 && a > b, up && a > 80 && b > 80 && a < b, Number.isFinite(a + b + ema50[i]!)));
  }
}

/** Williams %R 14 (NaN on a flat window). */
function williamsR(d: Candles) {
  const hh = ta.highest(d.h, 14);
  const ll = ta.lowest(d.l, 14);
  const wr = new Float64Array(hh.length);
  for (let i = 0; i < wr.length; i++) wr[i] = hh[i]! > ll[i]! ? (100 * (d.c[i]! - hh[i]!)) / (hh[i]! - ll[i]!) : NaN;
  return wr;
}

/** Bull Bear Power (high and low minus EMA 13): over EMA 50 with bear power under zero and rising:
 * buy; under it with bull power over zero and falling: sell. */
function bbpRule(v: Votes, d: Candles, ema50: Float64Array) {
  const n = v.sum.length;
  const c = d.c;
  const e13 = ta.ema(c, 13);
  const bull = new Float64Array(n);
  const bear = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    bull[i] = d.h[i]! - e13[i]!;
    bear[i] = d.l[i]! - e13[i]!;
  }
  for (let i = 0; i < n; i++) {
    const up = c[i]! > ema50[i]!;
    const down = c[i]! < ema50[i]!;
    const known = Number.isFinite(bull[i]! + bear[i]! + prev(bull, i) + prev(bear, i) + ema50[i]!);
    add(v, i, vote(up && bear[i]! < 0 && bear[i]! > prev(bear, i), down && bull[i]! > 0 && bull[i]! < prev(bull, i), known));
  }
}

/** SMA \`len\` of a over SMA \`len\` of b. */
function avgRatio(a: Float64Array, b: Float64Array, len: number) {
  const x = ta.sma(a, len);
  const y = ta.sma(b, len);
  for (let i = 0; i < x.length; i++) x[i] = x[i]! / y[i]!;
  return x;
}

/** Ultimate Oscillator (buying pressure over true range over 7, 14 and 28 candles, weighted 4:2:1):
 * over 70: buy, under 30: sell. */
function uoRule(v: Votes, d: Candles) {
  const n = v.sum.length;
  const { h, l, c } = d;
  const bp = ta.nan(n);
  const trr = ta.nan(n);
  for (let i = 1; i < n; i++) {
    const lo = fmin(l[i]!, c[i - 1]!);
    bp[i] = c[i]! - lo;
    trr[i] = fmax(h[i]!, c[i - 1]!) - lo;
  }
  const a7 = avgRatio(bp, trr, 7);
  const a14 = avgRatio(bp, trr, 14);
  const a28 = avgRatio(bp, trr, 28);
  for (let i = 0; i < n; i++) {
    const uo = (100 * (4 * a7[i]! + 2 * a14[i]! + a28[i]!)) / 7;
    add(v, i, vote(uo > 70, uo < 30, Number.isFinite(uo)));
  }
}

/** The moving-average rating and the oscillator rating per candle: 15 moving averages and filters
 * (SMA and EMA 10 to 200, Ichimoku, VWMA 20, HMA 9) and 11 oscillators, each voting. */
function ratings(d: Candles): { ma: Float64Array; osc: Float64Array } {
  const n = d.c.length;
  const c = d.c;
  const ma = votes(n);
  for (const len of [10, 20, 30, 50, 100, 200]) {
    maRule(ma, ta.sma(c, len), c);
    maRule(ma, ta.ema(c, len), c);
  }
  cloudRule(ma, d);
  maRule(ma, ta.vwma(c, d.v, 20), c);
  maRule(ma, ta.hma(c, 9), c);
  const osc = votes(n);
  const rsi = ta.rsi(c, 14);
  turnRule(osc, rsi, 30, 70);
  stochRule(osc, d);
  turnRule(osc, cciOf(c, 20), -100, 100);
  adxRule(osc, d);
  aoRule(osc, d);
  momRule(osc, c);
  macdRule(osc, c);
  const ema50 = ta.ema(c, 50);
  stochRsiRule(osc, rsi, c, ema50);
  turnRule(osc, williamsR(d), -80, -20);
  bbpRule(osc, d, ema50);
  uoRule(osc, d);
  return { ma: mean(ma), osc: mean(osc) };
}

const BASES = ['MAs', 'Oscillators', 'All'];

export default strategy({
  id: 'st_techratings',
  name: 'Technical Ratings Strategy',
  inputs: {
    basis: choice('Rating is based on', ['MAs', 'Oscillators', 'All'], 'All'),
  },
  plots: {
    rating: columns('Technical Ratings', [rgb(0x2962ff), rgb(0x787b86), rgb(0xf23645)], { place: 'pane2' }),
  },
  account: { capital: 1000, currency: 'USD', size: 0.1, sizeIn: 'lots', stack: 1, marginLong: 1, marginShort: 1 },
  calc(inputs, bars, out) {
    const { ma, osc } = ratings(bars);
    const basis = BASES.indexOf(inputs.basis as string);
    const rating = new Float64Array(bars.n);
    for (let i = 0; i < bars.n; i++) rating[i] = basis === 0 ? ma[i]! : basis === 1 ? osc[i]! : (ma[i]! + osc[i]!) / 2;
    // Over 0.5 it buys, under -0.5 it sells.
    const zone = new Float64Array(bars.n);
    for (let i = 0; i < bars.n; i++) zone[i] = rating[i]! > 0.5 ? 0 : rating[i]! < -0.5 ? 2 : 1;
    out.rating = rating;
    out.color('rating', zone);
    return { rating, atr: ta.atr(bars, 14) };
  },
  onCandle(inputs, c, me) {
    const rating = c.at('rating');
    const atr = c.at('atr');
    if (rating > 0.5) me.buy('Long');
    if (rating < -0.5) me.sell('Short');
    if (Number.isFinite(atr) && atr > 0) {
      const t = c.tick;
      const ticks = (m: number) => roundAway(m * atr / t);
      me.bracket('Exit Long', { from: 'Long', stopTicks: ticks(3), trailTicks: ticks(5), trailGapTicks: ticks(2) });
      me.bracket('Exit Short', { from: 'Short', stopTicks: ticks(3), trailTicks: ticks(5), trailGapTicks: ticks(2) });
    }
  },
});
`;export{n as default};
