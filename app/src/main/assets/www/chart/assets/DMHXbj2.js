const t=`// Pivot Reversal Strategy (st_pivrev) as a strategy script: after a pivot high, a buy stop one tick
// above it until a high breaks it; after a pivot low, a sell stop one tick under it until a low
// breaks it. Rules of scripts.rs \`PivotRev\`.
import { int, lineBr, rgb, strategy } from '../../../sdk';

/** The pivot at candle p = j - right: beyond the \`left\` candles before it and at least level with
 * the \`right\` candles after it (the reference's pivot rule); NaN or its value. */
function pivot(src: ArrayLike<number>, j: number, left: number, right: number, high: boolean): number {
  if (j < right) return NaN;
  const p = j - right;
  if (p < left || !Number.isFinite(src[p]!)) return NaN;
  const v = src[p]!;
  const beats = (x: number, strict: boolean) =>
    Number.isFinite(x) && (high ? (strict ? v > x : v >= x) : strict ? v < x : v <= x);
  for (let k = 1; k <= left; k++) if (!beats(src[p - k]!, true)) return NaN;
  for (let k = 1; k <= right; k++) if (!beats(src[p + k]!, false)) return NaN;
  return v;
}

export default strategy({
  id: 'st_pivrev',
  name: 'Pivot Reversal Strategy',
  inputs: {
    leftBars: int('leftBars', 4),
    rightBars: int('rightBars', 2),
  },
  plots: {
    high: lineBr('Pivot High', rgb(0x089981)),
    low: lineBr('Pivot Low', rgb(0xf23645)),
  },
  account: { capital: 1000, currency: 'USD', size: 0.1, sizeIn: 'lots', stack: 1, marginLong: 1, marginShort: 1 },
  calc(inputs, bars, out) {
    const n = bars.n;
    const left = Math.max(1, inputs.leftBars as number);
    const right = Math.max(1, inputs.rightBars as number);
    // The latest pivot high and low, and whether each still waits for its break.
    const highAt = new Float64Array(n);
    const longOn = new Float64Array(n);
    const lowAt = new Float64Array(n);
    const shortOn = new Float64Array(n);
    for (let j = 0; j < n; j++) {
      const swingHigh = pivot(bars.h, j, left, right, true);
      const swingLow = pivot(bars.l, j, left, right, false);
      const ph = j > 0 ? highAt[j - 1]! : 0;
      const pl = j > 0 ? longOn[j - 1]! : 0;
      const pw = j > 0 ? lowAt[j - 1]! : 0;
      const ps = j > 0 ? shortOn[j - 1]! : 0;
      highAt[j] = Number.isFinite(swingHigh) ? swingHigh : ph;
      longOn[j] = Number.isFinite(swingHigh) ? 1 : pl === 1 && bars.h[j]! > highAt[j]! ? 0 : pl;
      lowAt[j] = Number.isFinite(swingLow) ? swingLow : pw;
      shortOn[j] = Number.isFinite(swingLow) ? 1 : ps === 1 && bars.l[j]! < lowAt[j]! ? 0 : ps;
    }
    // Its stop orders' levels while they wait: over the last swing high, under the last swing low.
    const waitHigh = new Float64Array(n).fill(NaN);
    const waitLow = new Float64Array(n).fill(NaN);
    for (let j = 0; j < n; j++) {
      if (longOn[j] === 1) waitHigh[j] = highAt[j]!;
      if (shortOn[j] === 1) waitLow[j] = lowAt[j]!;
    }
    out.high = waitHigh;
    out.low = waitLow;
    return { highAt, longOn, lowAt, shortOn };
  },
  onCandle(inputs, c, me) {
    const t = c.tick;
    if (c.at('longOn') === 1) me.buy('PivRevLE', { stop: c.at('highAt') + t });
    if (c.at('shortOn') === 1) me.sell('PivRevSE', { stop: c.at('lowAt') - t });
  },
});
`;export{t as default};
