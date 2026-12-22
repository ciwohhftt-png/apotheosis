const t=`// Pivot Extension Strategy (st_pivext) as a strategy script: a confirmed pivot low buys, a pivot
// high sells (market orders, \`rightBars\` candles after the pivot). Rules of scripts.rs \`PivotExt\`.
import { circles, int, rgb, strategy } from '../../../sdk';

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
  id: 'st_pivext',
  name: 'Pivot Extension Strategy',
  inputs: {
    leftBars: int('leftBars', 4),
    rightBars: int('rightBars', 2),
  },
  plots: {
    high: circles('Pivot High', rgb(0xf23645), { width: 3 }),
    low: circles('Pivot Low', rgb(0x089981), { width: 3 }),
  },
  account: { capital: 1000, currency: 'USD', size: 0.1, sizeIn: 'lots', stack: 1, marginLong: 1, marginShort: 1 },
  calc(inputs, bars, out) {
    const n = bars.n;
    const left = Math.max(1, inputs.leftBars as number);
    const right = Math.max(1, inputs.rightBars as number);
    const highs = new Float64Array(n);
    const lows = new Float64Array(n);
    for (let j = 0; j < n; j++) highs[j] = pivot(bars.h, j, left, right, true);
    for (let j = 0; j < n; j++) lows[j] = pivot(bars.l, j, left, right, false);
    // Found \`right\` candles after the pivot: drawn on the pivot's own candle.
    out.high = highs;
    out.low = lows;
    out.shift('high', -right);
    out.shift('low', -right);
    return { highs, lows };
  },
  onCandle(inputs, c, me) {
    if (Number.isFinite(c.at('lows'))) me.buy('PivExtLE');
    if (Number.isFinite(c.at('highs'))) me.sell('PivExtSE');
  },
});
`;export{t as default};
