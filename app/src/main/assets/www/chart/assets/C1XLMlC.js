const n=`// Chandelier Exit (chandelier). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/indb.rs calc_chandelier.
import { indicator, float, int, line, rgb } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'chandelier', name: 'Chandelier Exit', short: 'Chandelier', overlay: true,
  inputs: {
    length: int('Length', 22),
    atrLength: int('ATR length', 22),
    mult: float('ATR multiplier', 3, { min: 0, max: 1000000 }),
  },
  plots: {
    long: line('Long exit', rgb(0x2962ff)),
    short: line('Short exit', rgb(0xff6d00)),
  },
  ready: true,
  // Ported from studies/src/indb.rs calc_chandelier.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    const atr = ta.atr(d, c.i('atrLength'));
    const hh = ta.highest(d.h, c.i('length'));
    const ll = ta.lowest(d.l, c.i('length'));
    const m = c.f('mult');
    const long = new Float64Array(n);
    const short = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      long[i] = hh[i]! - m * atr[i]!;
      short[i] = ll[i]! + m * atr[i]!;
    }
    c.set('long', long);
    c.set('short', short);
  },
});
`;export{n as default};
