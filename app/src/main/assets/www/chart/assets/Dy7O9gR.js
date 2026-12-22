const n=`// Chaikin Money Flow (cmf). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_cmf.
import { indicator, band, int, line, rgb } from '../../sdk';
import { accDistBar, rollingSum } from './_lib';

export default indicator({
  id: 'cmf', name: 'Chaikin Money Flow', short: 'CMF', precision: 3,
  inputs: {
    length: int('Length', 20, { max: 5000 }),
  },
  plots: {
    mf: line('MF', rgb(0x43a047)),
  },
  bands: {
    zero: band('Zero', 0, rgb(0x787b86)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_cmf.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    const ad = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      ad[i] = (d.c[i] === d.h[i] && d.c[i] === d.l[i]) || d.h[i] === d.l[i] ? 0 : accDistBar(d, i);
    }
    const len = c.i('length');
    const a = rollingSum(ad, len);
    const v = rollingSum(d.v, len);
    const mf = new Float64Array(n);
    for (let i = 0; i < n; i++) mf[i] = a[i]! / v[i]!;
    c.set('mf', mf);
  },
});
`;export{n as default};
