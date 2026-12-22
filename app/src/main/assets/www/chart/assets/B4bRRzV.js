const t=`// Rob Booker - ADX Breakout (st_adxbrk) as a strategy script: with the ADX under "ADX Lower Level",
// a close above the box (the highest high of the previous "BoxLookBack" candles) buys, below the
// box's low sells; take profit and stop loss at multiples of the box width from the entry. Plots the
// box. Rules of scripts.rs \`AdxBreakout\`.
import { float, int, lineBr, rgb, strategy } from '../../../sdk';
import * as ta from '../../../ta';
import { fmax, roundAway } from '../../../num';

/** The ADX the way the reference's DMI script computes it (+DI and -DI from Wilder averages of the
 * directional moves over the true range, the ADX a Wilder average of their spread). */
function adxOf(bars: { h: ArrayLike<number>; l: ArrayLike<number>; c: ArrayLike<number>; n: number }, diLen: number, adxLen: number): Float64Array {
  const n = bars.n;
  const { h, l, c } = bars;
  const plusMove = ta.nan(n);
  const minusMove = ta.nan(n);
  const range = ta.nan(n);
  for (let i = 1; i < n; i++) {
    const up = h[i]! - h[i - 1]!;
    const down = l[i - 1]! - l[i]!;
    plusMove[i] = up > down && up > 0 ? up : 0;
    minusMove[i] = down > up && down > 0 ? down : 0;
    const pc = c[i - 1]!;
    range[i] = fmax(fmax(h[i]! - l[i]!, Math.abs(h[i]! - pc)), Math.abs(l[i]! - pc));
  }
  const avgRange = ta.rma(range, diLen);
  const plus = held(scaled(ta.rma(plusMove, diLen), avgRange));
  const minus = held(scaled(ta.rma(minusMove, diLen), avgRange));
  const spread = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const s = plus[i]! + minus[i]!;
    spread[i] = Math.abs(plus[i]! - minus[i]!) / (s === 0 ? 1 : s);
  }
  const adx = ta.rma(spread, adxLen);
  for (let i = 0; i < n; i++) adx[i] = 100 * adx[i]!;
  return adx;
}

/** 100 * s / range, in place. */
function scaled(s: Float64Array, range: Float64Array): Float64Array {
  for (let i = 0; i < s.length; i++) s[i] = 100 * s[i]! / range[i]!;
  return s;
}

/** Each value, or the latest finite one before it (NaN until the first). */
function held(src: Float64Array): Float64Array {
  const out = new Float64Array(src.length);
  let last = NaN;
  for (let i = 0; i < src.length; i++) {
    if (Number.isFinite(src[i]!)) last = src[i]!;
    out[i] = last;
  }
  return out;
}

export default strategy({
  id: 'st_adxbrk',
  name: 'Rob Booker - ADX Breakout',
  short: 'ADX Breakout',
  inputs: {
    adxSmoothPeriod: int('ADX Smoothing', 14),
    adxPeriod: int('DI Length', 14),
    adxLowerLevel: float('ADX Lower Level', 18),
    boxLookBack: int('BoxLookBack', 20),
    profitTargetMultiple: float('Profit Target Box Width Multiple', 1),
    stopLossMultiple: float('Stop Loss Box Width Multiple', 0.5),
  },
  plots: {
    upper: lineBr('Box Upper Level', rgb(0x4caf50)),
    lower: lineBr('Box Lower Level', rgb(0xf44336)),
  },
  account: { capital: 1000, currency: 'USD', size: 0.1, sizeIn: 'lots', stack: 1, marginLong: 1, marginShort: 1 },
  calc(inputs, bars, out) {
    const n = bars.n;
    const box = Math.max(1, inputs.boxLookBack as number);
    const hh = ta.highest(bars.h, box);
    const ll = ta.lowest(bars.l, box);
    // The box of the candles before this one.
    const upper = new Float64Array(n);
    const lower = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      upper[i] = i > 0 ? hh[i - 1]! : NaN;
      lower[i] = i > 0 ? ll[i - 1]! : NaN;
    }
    out.upper = upper;
    out.lower = lower;
    return { adx: adxOf(bars, Math.max(1, inputs.adxPeriod as number), Math.max(1, inputs.adxSmoothPeriod as number)) };
  },
  onCandle(inputs, c, me) {
    const upper = c.at('upper');
    const lower = c.at('lower');
    const close = c.c(0);
    const quiet = c.at('adx') < (inputs.adxLowerLevel as number);
    const width = upper - lower;
    if (close > upper && quiet) me.buy('Long');
    if (close < lower && quiet) me.sell('Short');
    const pos = me.position;
    if (pos !== 0 && Number.isFinite(width)) {
      const t = c.tick;
      const ticks = (m: number) => roundAway(m * width / t);
      me.bracket('Take Profit / Stop Loss', {
        from: pos > 0 ? 'Long' : 'Short',
        takeTicks: ticks(inputs.profitTargetMultiple as number),
        stopTicks: ticks(inputs.stopLossMultiple as number),
      });
    }
  },
});
`;export{t as default};
