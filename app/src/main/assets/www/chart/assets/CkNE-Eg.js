const n=`// Bull Bear Power (bbpower). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_bb_power.
import { indicator, columns, int, rgb } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'bbpower', name: 'Bull Bear Power', short: 'BBPower',
  inputs: {
    length: int('Length', 13),
  },
  plots: {
    power: columns('BBPower', rgb(0x2962ff)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_bb_power.
  calcRaw(c) {
    const d = c.d;
    const e = ta.ema(d.c, c.i('length'));
    const n = c.n;
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) out[i] = (d.h[i]! - e[i]!) + (d.l[i]! - e[i]!);
    c.set('power', out);
  },
});
`;export{n as default};
