const n=`// Technical Ratings (techratings). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/indb.rs calc_tech_ratings.
import { indicator, band, bool, choice, color, columns, obj, on, rgb, rgba, SZ_AUTO, SZ_HUGE, SZ_LARGE, SZ_NORMAL, SZ_SMALL, SZ_TINY } from '../../sdk';
import { fmax, fmin, roundAway } from '../../num';
import * as ta from '../../ta';
import type { Bars } from '../../types';
import { DAY, HOUR, MINUTE } from '../../util';
import { cciOf, dmiParts } from '../plain/_lib';
import { aggregate, monthsSpan, msSpan, spanKeys, spanMs, WEEK, WHITE } from './_lib';

/** TF_OPTS: the timeframe options ("Chart" = the chart's). */
const TF_OPTS = [
  'Chart', '1 second', '5 seconds', '10 seconds', '15 seconds', '30 seconds', '45 seconds', '1 minute', '3 minutes', '5 minutes', '15 minutes',
  '30 minutes', '45 minutes', '1 hour', '2 hours', '3 hours', '4 hours', '1 day', '1 week', '1 month', '3 months', '6 months', '12 months',
];
const SEC = 1000;
/** tf_span: the span of each timeframe option (null: "Chart"). */
const TF_SPANS = [
  null, msSpan(SEC), msSpan(5 * SEC), msSpan(10 * SEC), msSpan(15 * SEC), msSpan(30 * SEC), msSpan(45 * SEC), msSpan(MINUTE), msSpan(3 * MINUTE),
  msSpan(5 * MINUTE), msSpan(15 * MINUTE), msSpan(30 * MINUTE), msSpan(45 * MINUTE), msSpan(HOUR), msSpan(2 * HOUR), msSpan(3 * HOUR), msSpan(4 * HOUR),
  msSpan(DAY), WEEK, monthsSpan(1), monthsSpan(3), monthsSpan(6), monthsSpan(12),
];
const tfSpan = (opt: number) => TF_SPANS[opt] ?? null;

/** span_text: short interval text of an option, the way the reference's table prints it. */
function spanText(opt: number): string {
  const [num, unit] = (TF_OPTS[opt] ?? '').split(' ');
  const n = num !== undefined && /^[+-]?[0-9]+$/.test(num) ? Number(num) : 1;
  switch (unit ?? '') {
    case 'second': case 'seconds': return \`\${n}S\`;
    case 'minute': case 'minutes': return \`\${n}\`;
    case 'hour': case 'hours': return \`\${n * 60}\`;
    case 'day': case 'days': return \`\${n}D\`;
    case 'week': case 'weeks': return \`\${n}W\`;
    case 'month': case 'months': return \`\${n}M\`;
    default: return '';
  }
}

/** vote: of one rule: 1 buy, -1 sell, 0 neutral, NaN without data. */
function vote(buy: boolean, sell: boolean, known: boolean): number {
  if (!known) return NaN;
  if (buy) return 1;
  if (sell) return -1;
  return 0;
}

// Every per-bar step below is an index loop into a preallocated array: Float64Array.from
// or .map with a callback per bar cost several times the calc itself (see plain/_lib.ts dmiParts).

/** Votes: running sum and count of the votes with data, per bar. */
interface Votes { sum: Float64Array; cnt: Uint16Array }
const votes = (n: number): Votes => ({ sum: new Float64Array(n), cnt: new Uint16Array(n) });

/** Votes::push, one bar at a time (no vote series is built): a rule's vote at bar i, NaN not
 * counted. The rules come in the Rust order, so every bar adds up its votes the same way. */
function add(v: Votes, i: number, x: number) {
  if (!Number.isFinite(x)) return;
  v.sum[i] = v.sum[i]! + x;
  v.cnt[i] = v.cnt[i]! + 1;
}

/** Votes::mean: the mean vote per bar (NaN without any). */
function mean(v: Votes): Float64Array {
  const n = v.sum.length;
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) out[i] = v.cnt[i]! > 0 ? v.sum[i]! / v.cnt[i]! : NaN;
  return out;
}

/** The previous bar's value of a series (NaN on the first bar). */
const prev = (s: ArrayLike<number>, i: number) => (i > 0 ? s[i - 1]! : NaN);

/** tidy: each value rounded to 9 decimals, in place (running sums leave 1e-13 noise: a flat
 * %K of 100 must equal its %D). */
function tidy(s: Float64Array): Float64Array {
  for (let i = 0; i < s.length; i++) s[i] = roundAway(s[i]! * 1e9) / 1e9;
  return s;
}

// The rules, one function each, called in the Rust order: one hot loop per small function
// (with every rule's loop inside one big function, the first run took a third longer).

/** A moving average's vote: buy below the close, sell above it. */
function maRule(v: Votes, m: ArrayLike<number>, c: ArrayLike<number>) {
  const n = v.sum.length;
  for (let i = 0; i < n; i++) add(v, i, vote(m[i]! < c[i]!, m[i]! > c[i]!, Number.isFinite(m[i]!)));
}

/** A Donchian midline: (highest high + lowest low) / 2 over \`len\` bars. */
function midline(d: Bars, len: number) {
  const hh = ta.highest(d.h, len);
  const ll = ta.lowest(d.l, len);
  for (let i = 0; i < hh.length; i++) hh[i] = (hh[i]! + ll[i]!) / 2;
  return hh;
}

/** Ichimoku's vote: leading span A over B, base line over A, conversion line over the base
 * line and the close over the conversion line: buy; all the other way: sell. */
function cloudRule(v: Votes, d: Bars) {
  const n = v.sum.length;
  const c = d.c;
  const conv = midline(d, 9);
  const base = midline(d, 26);
  const lb = midline(d, 52);
  for (let i = 0; i < n; i++) {
    // The cloud at the bar: leading spans plotted 26 bars ahead (span A: the mean of the
    // conversion and base lines).
    const a = i >= 25 ? (conv[i - 25]! + base[i - 25]!) / 2 : NaN;
    const b = i >= 25 ? lb[i - 25]! : NaN;
    const known = Number.isFinite(a + b + conv[i]! + base[i]!);
    const buy = a > b && base[i]! > a && conv[i]! > base[i]! && c[i]! > conv[i]!;
    const sell = a < b && base[i]! < a && conv[i]! < base[i]! && c[i]! < conv[i]!;
    add(v, i, vote(buy, sell, known));
  }
}

/** A turning oscillator's vote (RSI, CCI, Williams %R): under \`lo\` and rising: buy; over
 * \`hi\` and falling: sell. */
function turnRule(v: Votes, s: ArrayLike<number>, lo: number, hi: number) {
  const n = v.sum.length;
  for (let i = 0; i < n; i++) {
    const x = s[i]!;
    const p = prev(s, i);
    add(v, i, vote(x < lo && x > p, x > hi && x < p, Number.isFinite(x + p)));
  }
}

/** Stochastic's vote (%K 14 smoothed 3, %D 3): %K over %D, both under 20: buy; %K under %D,
 * both over 80: sell. */
function stochRule(v: Votes, d: Bars) {
  const n = v.sum.length;
  const k = tidy(ta.sma(ta.stoch(d.c, d.h, d.l, 14), 3));
  const dd = tidy(ta.sma(k, 3));
  for (let i = 0; i < n; i++) {
    const a = k[i]!;
    const b = dd[i]!;
    add(v, i, vote(a < 20 && b < 20 && a > b, a > 80 && b > 80 && a < b, Number.isFinite(a + b)));
  }
}

/** ADX's vote: ADX over 20 and rising, with +DI over -DI: buy; -DI over +DI: sell. */
function adxRule(v: Votes, d: Bars) {
  const n = v.sum.length;
  const { plus, minus, adx } = dmiParts(d, 14, 14);
  for (let i = 0; i < n; i++) {
    const a = adx[i]!;
    const p = prev(adx, i);
    const known = Number.isFinite(plus[i]! + minus[i]! + a + p);
    add(v, i, vote(plus[i]! > minus[i]! && a > 20 && a > p, plus[i]! < minus[i]! && a > 20 && a > p, known));
  }
}

/** Awesome Oscillator's vote (SMA 5 minus SMA 34 of hl2): crossing above zero, or a saucer
 * above it: buy; the mirror image: sell. No vote on the first two bars. */
function aoRule(v: Votes, d: Bars) {
  const n = v.sum.length;
  const hl2 = ta.source(d, 4);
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

/** Momentum's vote (the close minus the close 10 bars back): rising: buy, falling: sell. */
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

/** MACD's vote (EMA 12 minus EMA 26, against its EMA 9): above: buy, below: sell. */
function macdRule(v: Votes, c: ArrayLike<number>) {
  const n = v.sum.length;
  const macd = ta.ema(c, 12);
  const e26 = ta.ema(c, 26);
  for (let i = 0; i < n; i++) macd[i] = macd[i]! - e26[i]!;
  const sig = ta.ema(macd, 9);
  for (let i = 0; i < n; i++) add(v, i, vote(macd[i]! > sig[i]!, macd[i]! < sig[i]!, Number.isFinite(macd[i]! + sig[i]!)));
}

/** Stochastic RSI's vote (on RSI 14): the stochastic's, buying only below EMA 50 and
 * selling only above it. */
function stochRsiRule(v: Votes, rsi: Float64Array, c: ArrayLike<number>, ema50: Float64Array) {
  const n = v.sum.length;
  const k = tidy(ta.sma(ta.stoch(rsi, rsi, rsi, 14), 3));
  const dd = tidy(ta.sma(k, 3));
  for (let i = 0; i < n; i++) {
    const up = c[i]! > ema50[i]!;
    const down = c[i]! < ema50[i]!;
    const a = k[i]!;
    const b = dd[i]!;
    add(v, i, vote(down && a < 20 && b < 20 && a > b, up && a > 80 && b > 80 && a < b, Number.isFinite(a + b + ema50[i]!)));
  }
}

/** Williams %R 14 (NaN on a flat window). */
function williamsR(d: Bars) {
  const hh = ta.highest(d.h, 14);
  const ll = ta.lowest(d.l, 14);
  const c = d.c;
  const wr = new Float64Array(hh.length);
  for (let i = 0; i < wr.length; i++) wr[i] = hh[i]! > ll[i]! ? (100 * (c[i]! - hh[i]!)) / (hh[i]! - ll[i]!) : NaN;
  return wr;
}

/** Bull Bear Power's vote (high and low minus EMA 13): above EMA 50, bear power under zero
 * and rising: buy; below it, bull power over zero and falling: sell. */
function bbpRule(v: Votes, d: Bars, ema50: Float64Array) {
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

/** Ultimate Oscillator's vote (buying pressure over true range, averaged over 7, 14 and 28
 * bars, weighted 4:2:1): over 70: buy, under 30: sell. */
function uoRule(v: Votes, d: Bars) {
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

/** rating_votes: each rule's vote per bar: 15 moving averages and filters (SMA and EMA 10
 * to 200, Ichimoku, VWMA 20, HMA 9) and 11 oscillators, each voting buy, sell or neutral. */
function ratingVotes(d: Bars) {
  const n = d.t.length;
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
  // CCI of the close (the reference's rating votes match it, not hlc3).
  turnRule(osc, cciOf(c, 20), -100, 100);
  adxRule(osc, d);
  aoRule(osc, d);
  momRule(osc, c);
  macdRule(osc, c);
  // Trend for Stochastic RSI and Bull Bear Power: close against EMA 50.
  const ema50 = ta.ema(c, 50);
  stochRsiRule(osc, rsi, c, ema50);
  turnRule(osc, williamsR(d), -80, -20);
  bbpRule(osc, d, ema50);
  uoRule(osc, d);
  return { ma, osc };
}

/** ratings: moving-average and oscillator ratings per bar (reference help rules). */
function ratings(d: Bars) {
  const { ma, osc } = ratingVotes(d);
  return { ma: mean(ma), osc: mean(osc) };
}

/** combine: the rating the basis input picks (0 MAs, 1 oscillators, else both). */
function combine(basis: number, ma: number, osc: number): number {
  if (basis === 0) return ma;
  if (basis === 1) return osc;
  return (ma + osc) / 2;
}

/** rating_state: 0 strong sell, 1 sell, 2 neutral, 3 buy, 4 strong buy (NaN: 4). */
function ratingState(v: number): number {
  if (v < -0.5) return 0;
  if (v < -0.1) return 1;
  if (v <= 0.1) return 2;
  if (v <= 0.5) return 3;
  return 4;
}

/** The plotted rating: the one the basis picks per bar (NaN without ratings). */
function ratingSeries(n: number, basis: number, r: { ma: Float64Array; osc: Float64Array } | null): Float64Array {
  const rating = ta.nan(n);
  if (r) for (let i = 0; i < n; i++) rating[i] = combine(basis, r.ma[i]!, r.osc[i]!);
  return rating;
}

/** rating_state of each bar. */
function ratingStates(rating: Float64Array): Uint8Array {
  const states = new Uint8Array(rating.length);
  for (let i = 0; i < rating.length; i++) states[i] = ratingState(rating[i]!);
  return states;
}

const VERDICTS = ['Strong\\nSell', 'Sell', 'Neutral', 'Buy', 'Strong\\nBuy'];

/** ratings_on: the ratings on a higher timeframe per chart bar (the merged bar containing
 * it, or with \`confirmed\` the last closed one); null when the span is below the chart's. */
function ratingsOn(d: Bars, tf: number, span: { kind: string; v: number } | null, confirmed: boolean) {
  if (span === null) return ratings(d);
  if (spanMs(span) < tf - 1) return null;
  if (spanMs(span) <= tf + 1 && span.kind === 'ms') return ratings(d);
  const { a, map } = aggregate(d, spanKeys(d.t, span));
  const r = ratings(a);
  const pick = (s: Float64Array) => {
    const out = new Float64Array(map.length);
    for (let i = 0; i < map.length; i++) {
      const k = map[i]!;
      out[i] = confirmed ? (k > 0 ? s[k - 1]! : NaN) : s[k]!;
    }
    return out;
  };
  return { ma: pick(r.ma), osc: pick(r.osc) };
}

export default indicator({
  id: 'techratings', name: 'Technical Ratings', short: 'Technicals', precision: 2, calculation: false,
  inputs: {
    tf: choice('Indicator Timeframe', ['Chart', '1 second', '5 seconds', '10 seconds', '15 seconds', '30 seconds', '45 seconds', '1 minute', '3 minutes', '5 minutes', '15 minutes', '30 minutes', '45 minutes', '1 hour', '2 hours', '3 hours', '4 hours', '1 day', '1 week', '1 month', '3 months', '6 months', '12 months'], 'Chart', { tip: 'The timeframe the rating is calculated on. It must be the chart\\'s or higher: Apotheosis builds it from the chart\\'s bars.' }),
    basis: choice('Rating is based on', ['MAs', 'Oscillators', 'All'], 'All'),
    confirmed: bool('Plot confirmed ratings only', false, { tip: 'With a higher indicator timeframe, each bar shows the rating of the last closed bar of that timeframe.' }),
    mtf1: bool('', false, { group: 'Show MTF', inline: 'm1' }),
    tf1: choice('', ['Chart', '1 second', '5 seconds', '10 seconds', '15 seconds', '30 seconds', '45 seconds', '1 minute', '3 minutes', '5 minutes', '15 minutes', '30 minutes', '45 minutes', '1 hour', '2 hours', '3 hours', '4 hours', '1 day', '1 week', '1 month', '3 months', '6 months', '12 months'], '1 hour', { legendAlways: true, group: 'Show MTF', inline: 'm1', when: on('mtf1') }),
    mtf2: bool('', false, { group: 'Show MTF', inline: 'm2' }),
    tf2: choice('', ['Chart', '1 second', '5 seconds', '10 seconds', '15 seconds', '30 seconds', '45 seconds', '1 minute', '3 minutes', '5 minutes', '15 minutes', '30 minutes', '45 minutes', '1 hour', '2 hours', '3 hours', '4 hours', '1 day', '1 week', '1 month', '3 months', '6 months', '12 months'], '4 hours', { legendAlways: true, group: 'Show MTF', inline: 'm2', when: on('mtf2') }),
    mtf3: bool('', true, { group: 'Show MTF', inline: 'm3' }),
    tf3: choice('', ['Chart', '1 second', '5 seconds', '10 seconds', '15 seconds', '30 seconds', '45 seconds', '1 minute', '3 minutes', '5 minutes', '15 minutes', '30 minutes', '45 minutes', '1 hour', '2 hours', '3 hours', '4 hours', '1 day', '1 week', '1 month', '3 months', '6 months', '12 months'], '1 day', { legendAlways: true, group: 'Show MTF', inline: 'm3', when: on('mtf3') }),
    mtf4: bool('', true, { group: 'Show MTF', inline: 'm4' }),
    tf4: choice('', ['Chart', '1 second', '5 seconds', '10 seconds', '15 seconds', '30 seconds', '45 seconds', '1 minute', '3 minutes', '5 minutes', '15 minutes', '30 minutes', '45 minutes', '1 hour', '2 hours', '3 hours', '4 hours', '1 day', '1 week', '1 month', '3 months', '6 months', '12 months'], '1 week', { legendAlways: true, group: 'Show MTF', inline: 'm4', when: on('mtf4') }),
    mtf5: bool('', true, { group: 'Show MTF', inline: 'm5' }),
    tf5: choice('', ['Chart', '1 second', '5 seconds', '10 seconds', '15 seconds', '30 seconds', '45 seconds', '1 minute', '3 minutes', '5 minutes', '15 minutes', '30 minutes', '45 minutes', '1 hour', '2 hours', '3 hours', '4 hours', '1 day', '1 week', '1 month', '3 months', '6 months', '12 months'], '1 month', { legendAlways: true, group: 'Show MTF', inline: 'm5', when: on('mtf5') }),
    size: choice('Size', ['tiny', 'small', 'normal', 'large', 'huge', 'auto'], 'small', { group: 'Table Settings' }),
    posY: choice('Position', ['top', 'middle', 'bottom'], 'middle', { group: 'Table Settings', inline: 'pos' }),
    posX: choice('', ['left', 'center', 'right'], 'right', { group: 'Table Settings', inline: 'pos' }),
    text: color('Text', rgb(0xffffff), { group: 'Table Settings' }),
    buy: color('Buy', rgb(0x5b9cf6), { group: 'Table Settings', inline: 'buy' }),
    strongBuy: color('', rgb(0x2962ff), { group: 'Table Settings', inline: 'buy' }),
    neutral: color('Neutral', rgb(0xa8adbc), { group: 'Table Settings' }),
    sell: color('Sell', rgb(0xef9a9a), { group: 'Table Settings', inline: 'sell' }),
    strongSell: color('', rgb(0xf44336), { group: 'Table Settings', inline: 'sell' }),
    headers: color('Headers', rgb(0x295b79), { group: 'Table Settings' }),
  },
  plots: {
    rating: columns('Rating (indicator timeframe)', [rgb(0xf44336), rgb(0xef9a9a), rgb(0xa8adbc), rgb(0x5b9cf6), rgb(0x2962ff)], { colorNames: ['Strong Sell', 'Sell', 'Neutral', 'Buy', 'Strong Buy'], colorInputs: ['strongSell', 'sell', 'neutral', 'buy', 'strongBuy'] }),
  },
  bands: {
    level1: band('Level', 1, rgba(0x5b9cf6, 50), { style: 'solid' }),
    level05: band('Level', 0.5, rgba(0x5b9cf6, 50)),
    levelm1: band('Level', -1, rgba(0xef9a9a, 50), { style: 'solid' }),
    levelm05: band('Level', -0.5, rgba(0xef9a9a, 50)),
  },
  objects: {
    tables: obj('Tables', 'tables'),
  },
  ready: true,
  // Ported from studies/src/indb.rs calc_tech_ratings.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    const basis = c.e('basis');
    const confirmed = c.b('confirmed');
    const main = ratingsOn(d, c.tf, tfSpan(c.e('tf')), confirmed);
    const rating = ratingSeries(n, basis, main);
    c.colors('rating', ratingStates(rating));
    c.set('rating', rating);
    if (n === 0) return;
    // By rating state: strong sell, sell, neutral, buy, strong buy.
    const colors = [c.color('strongSell'), c.color('sell'), c.color('neutral'), c.color('buy'), c.color('strongBuy')];
    const textC = c.color('text');
    const head = c.color('headers');
    const cells = [];
    const heads = ['TF', 'MAs', 'Osc', 'All'];
    for (let col = 0; col < 4; col++) cells.push({ col, row: 0, text: heads[col], bg: head, color: textC });
    let row = 1;
    for (let m = 0; m < 5; m++) {
      const at = 3 + m * 2;
      if (!c.b(at)) continue;
      const opt = c.e(at + 1);
      // The chart's own timeframe reuses the plotted ratings.
      const span = tfSpan(opt);
      const same = span === null || (span.kind === 'ms' && Math.abs(spanMs(span) - c.tf) < 1);
      const r = same && tfSpan(c.e('tf')) === null ? main : ratingsOn(d, c.tf, span, false);
      if (!r) continue;
      const vm = r.ma[n - 1]!;
      const vo = r.osc[n - 1]!;
      cells.push({ col: 0, row, text: opt === 0 ? '' : spanText(opt), bg: head, color: textC });
      const vs = [vm, vo, (vm + vo) / 2];
      for (let col = 0; col < 3; col++) {
        const v = vs[col]!;
        const known = Number.isFinite(v);
        cells.push({ col: col + 1, row, text: known ? VERDICTS[ratingState(v)] : '\\u2014', bg: colors[known ? ratingState(v) : 2], color: textC });
      }
      row += 1;
    }
    if (row > 1) {
      const position = Math.min(c.e('posY'), 2) * 3 + Math.min(c.e('posX'), 2);
      const size = [SZ_TINY, SZ_SMALL, SZ_NORMAL, SZ_LARGE, SZ_HUGE, SZ_AUTO][Math.min(c.e('size'), 5)];
      c.draw.group(0);
      c.draw.table({ position, cols: 4, rows: row, border: WHITE, border_width: 1, size, cells });
    }
  },
});
`;export{n as default};
