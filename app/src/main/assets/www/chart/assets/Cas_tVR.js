const n=`// Supertrend Strategy (st_supertrend) as a strategy script: the Supertrend's direction turning up
// buys, turning down sells. Rules of scripts.rs \`Supertrend\` and \`supertrend_dir\`.
import { float, int, lineBr, rgb, strategy } from '../../../sdk';
import * as ta from '../../../ta';

/** The Supertrend per candle: its direction (-1 up, the line under the candles; 1 down) and its line. */
function direction(bars: { h: ArrayLike<number>; l: ArrayLike<number>; c: ArrayLike<number>; n: number }, atr: Float64Array, factor: number): { dir: Float64Array; line: Float64Array } {
  const n = bars.n;
  const upperBand = ta.nan(n);
  const lowerBand = ta.nan(n);
  const line = ta.nan(n);
  const dir = new Float64Array(n).fill(1);
  const nz = (v: number) => (v !== v ? 0 : v);
  for (let i = 0; i < n; i++) {
    const src = (bars.h[i]! + bars.l[i]!) / 2;
    let up = src + factor * atr[i]!;
    let lo = src - factor * atr[i]!;
    const prevLo = i > 0 ? nz(lowerBand[i - 1]!) : 0;
    const prevUp = i > 0 ? nz(upperBand[i - 1]!) : 0;
    const prevClose = i > 0 ? bars.c[i - 1]! : NaN;
    lo = lo > prevLo || prevClose < prevLo ? lo : prevLo;
    up = up < prevUp || prevClose > prevUp ? up : prevUp;
    let d: number;
    if (i === 0 || atr[i - 1]! !== atr[i - 1]!) d = 1;
    else if (line[i - 1] === upperBand[i - 1]) d = bars.c[i]! > up ? -1 : 1;
    else d = bars.c[i]! < lo ? 1 : -1;
    line[i] = d < 0 ? lo : up;
    lowerBand[i] = lo;
    upperBand[i] = up;
    dir[i] = d;
  }
  return { dir, line };
}

export default strategy({
  id: 'st_supertrend',
  name: 'Supertrend Strategy',
  inputs: {
    atrPeriod: int('ATR Length', 10),
    factor: float('Factor', 3, { step: 0.01 }),
  },
  plots: {
    up: lineBr('Up Trend', rgb(0x4caf50)),
    down: lineBr('Down Trend', rgb(0xf23645)),
  },
  account: { capital: 1000, currency: 'USD', size: 0.1, sizeIn: 'lots', stack: 1, marginLong: 1, marginShort: 1 },
  calc(inputs, bars, out) {
    const atr = ta.atr(bars, Math.max(1, inputs.atrPeriod as number));
    const { dir, line } = direction(bars, atr, inputs.factor as number);
    // The line under the candles while it points up, over them while it points down. None on the first candle, as
    // the Supertrend indicator (studies.rs calc_supertrend): its bands start from 0 there, so the line is 0, and the
    // price scale fitted it whenever that candle was on screen, squeezing the candles to a thin line (owner, 10 Dec
    // 2026: Watch it trade starting on the chart's first candle). The direction keeps it, so the trades do not move.
    const up = ta.nan(bars.n);
    const down = ta.nan(bars.n);
    for (let i = 1; i < bars.n; i++) (dir[i]! < 0 ? up : down)[i] = line[i]!;
    out.up = up;
    out.down = down;
    return { dir };
  },
  onCandle(inputs, c, me) {
    const change = c.at('dir') - c.at('dir', 1);
    if (change < 0) me.buy('My Long Entry Id');
    if (change > 0) me.sell('My Short Entry Id');
  },
});
`;export{n as default};
