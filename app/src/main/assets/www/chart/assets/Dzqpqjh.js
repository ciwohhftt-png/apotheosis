const n=`// Vortex Indicator (vortex). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_vortex.
import { indicator, int, line, rgb } from '../../sdk';
import * as ta from '../../ta';
import { rollingSum } from './_lib';

export default indicator({
  id: 'vortex', name: 'Vortex Indicator', short: 'VI', precision: 4,
  inputs: {
    period: int('Length', 14, { min: 2, max: 5000 }),
  },
  plots: {
    plus: line('VI +', rgb(0x2962ff)),
    minus: line('VI -', rgb(0xe91e63)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_vortex.
  calcRaw(c) {
    const { h, l } = c.d;
    const n = c.n;
    const vp = ta.nan(n);
    const vm = ta.nan(n);
    for (let i = 1; i < n; i++) {
      vp[i] = Math.abs(h[i]! - l[i - 1]!);
      vm[i] = Math.abs(l[i]! - h[i - 1]!);
    }
    const len = c.i('period');
    const st = rollingSum(ta.tr(c.d), len);
    const sp = rollingSum(vp, len);
    const sm = rollingSum(vm, len);
    for (let i = 0; i < n; i++) {
      sp[i] = sp[i]! / st[i]!;
      sm[i] = sm[i]! / st[i]!;
    }
    c.set('plus', sp);
    c.set('minus', sm);
  },
});
`;export{n as default};
