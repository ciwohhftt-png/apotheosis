const n=`// Bollinger Bands Strategy (st_bb) as a strategy script: the close crossing up through the lower
// band places a buy stop at that band, crossing down through the upper band a sell stop at it, one
// cancelling the other; without a cross the pending order is cancelled. Rules of scripts.rs
// \`Bollinger\` (direction 0: both sides).
import { float, int, line, rgb, strategy } from '../../../sdk';
import * as ta from '../../../ta';

export default strategy({
  id: 'st_bb',
  name: 'Bollinger Bands Strategy',
  inputs: {
    length: int('length', 20),
    mult: float('mult', 2, { min: 0.001, max: 50 }),
  },
  plots: {
    basis: line('Basis', rgb(0x2962ff)),
    upper: line('Upper', rgb(0xf23645)),
    lower: line('Lower', rgb(0x089981)),
  },
  account: { capital: 1000, currency: 'USD', size: 0.1, sizeIn: 'lots', stack: 1, marginLong: 1, marginShort: 1 },
  calc(inputs, bars, out) {
    const n = bars.n;
    const len = Math.max(1, inputs.length as number);
    const mult = inputs.mult as number;
    const basis = ta.sma(bars.c, len);
    const dev = ta.stdev(bars.c, len);
    const upper = new Float64Array(n);
    const lower = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      upper[i] = basis[i]! + mult * dev[i]!;
      lower[i] = basis[i]! - mult * dev[i]!;
    }
    out.basis = basis;
    out.upper = upper;
    out.lower = lower;
    return { upper, lower, close: bars.c.slice() };
  },
  onCandle(inputs, c, me) {
    if (c.crossUp('close', 'lower')) me.buy('BBandLE', { stop: c.at('lower'), group: 'BollingerBands', groupRule: 'cancel' });
    else me.cancel('BBandLE');
    if (c.crossDown('close', 'upper')) me.sell('BBandSE', { stop: c.at('upper'), group: 'BollingerBands', groupRule: 'cancel' });
    else me.cancel('BBandSE');
  },
});
`;export{n as default};
