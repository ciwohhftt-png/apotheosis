const n=`// Ulcer Index (ulcer). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_ulcer.
import { indicator, int, line, rgb, source } from '../../sdk';
import * as ta from '../../ta';
import { rollingSum } from './_lib';

export default indicator({
  id: 'ulcer', name: 'Ulcer Index', precision: 2,
  inputs: {
    length: int('Length', 14, { max: 5000 }),
    source: source('Source', 'close'),
  },
  plots: {
    ulcer: line('Ulcer Index', rgb(0x2962ff)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_ulcer.
  calcRaw(c) {
    const src = c.src('source');
    const len = c.i('length');
    const hh = ta.highest(src, len);
    const n = c.n;
    const dd = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const x = 100 * (src[i]! - hh[i]!) / hh[i]!;
      dd[i] = x * x;
    }
    const out = rollingSum(dd, len);
    // The running sum of squares can drift a hair below 0 on a window with no drawdown; that window's index is 0, not empty.
    for (let i = 0; i < out.length; i++) { const x = out[i]! / len; out[i] = x < 0 ? 0 : Math.sqrt(x); }
    c.set('ulcer', out);
  },
});
`;export{n as default};
