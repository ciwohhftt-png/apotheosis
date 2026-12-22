const n=`// TRIX (trix). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_trix.
import { indicator, band, int, line, rgb } from '../../sdk';
import * as ta from '../../ta';
import { ln } from '../../num';

export default indicator({
  id: 'trix', name: 'TRIX', precision: 3,
  inputs: {
    length: int('Length', 18, { max: 2000 }),
  },
  plots: {
    trix: line('TRIX', rgb(0xb71c1c)),
  },
  bands: {
    zero: band('Zero', 0, rgb(0x787b86)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_trix.
  calcRaw(c) {
    const len = c.i('length');
    const cl = c.d.c;
    const n = c.n;
    const lg = new Float64Array(n);
    for (let i = 0; i < n; i++) lg[i] = ln(cl[i]!);
    const e = ta.ema(ta.ema(ta.ema(lg, len), len), len);
    // ta.change(e, 1) times 10000, in one pass.
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) out[i] = (i >= 1 ? e[i]! - e[i - 1]! : NaN) * 10000;
    c.set('trix', out);
  },
});
`;export{n as default};
