const n=`// Bollinger Bands Strategy directed (st_bbdir) as a strategy script: Bollinger Bands Strategy with
// "Strategy Direction" 1 long only, -1 short only, 0 both (an entry on the other side closes an
// opposite position instead). Rules of scripts.rs \`Bollinger\`.
import { float, int, line, rgb, strategy } from '../../../sdk';
import * as ta from '../../../ta';

export default strategy({
  id: 'st_bbdir',
  name: 'Bollinger Bands Strategy directed',
  inputs: {
    length: int('length', 20),
    mult: float('mult', 2, { min: 0.001, max: 50 }),
    direction: int('Strategy Direction', 0, { min: -1, max: 1 }),
  },
  plots: {
    basis: line('Basis', rgb(0x2962ff)),
    upper: line('Upper', rgb(0xf23645)),
    lower: line('Lower', rgb(0x089981)),
  },
  account: { capital: 1000, currency: 'USD', size: 0.1, sizeIn: 'lots', stack: 1, marginLong: 1, marginShort: 1 },
  onStart(inputs, me) {
    const direction = Math.min(1, Math.max(-1, inputs.direction as number));
    if (direction > 0) me.only('long');
    else if (direction < 0) me.only('short');
  },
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
