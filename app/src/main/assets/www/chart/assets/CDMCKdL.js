const n=`// Mass Index (massi). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_mass_index.
import { indicator, int, line, rgb } from '../../sdk';
import * as ta from '../../ta';
import { rollingSum, span } from './_lib';

export default indicator({
  id: 'massi', name: 'Mass Index', precision: 2,
  inputs: {
    length: int('Length', 10),
  },
  plots: {
    mi: line('Mass Index', rgb(0x2962ff)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_mass_index.
  calcRaw(c) {
    const e1 = ta.ema(span(c.d), 9);
    const e2 = ta.ema(e1, 9);
    const n = c.n;
    const r = new Float64Array(n);
    for (let i = 0; i < n; i++) r[i] = e1[i]! / e2[i]!;
    c.set('mi', rollingSum(r, c.i('length')));
  },
});
`;export{n as default};
