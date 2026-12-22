const n=`// Balance of Power (bop). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_bop.
import { indicator, line, rgb } from '../../sdk';

export default indicator({
  id: 'bop', name: 'Balance of Power', short: 'BOP', precision: 3,
  plots: {
    bop: line('Balance of Power', rgb(0xf23645)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_bop.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) out[i] = d.h[i] === d.l[i] ? NaN : (d.c[i]! - d.o[i]!) / (d.h[i]! - d.l[i]!);
    c.set('bop', out);
  },
});
`;export{n as default};
