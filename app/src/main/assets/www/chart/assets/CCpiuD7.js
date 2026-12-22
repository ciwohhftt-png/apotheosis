const n=`// Relative Vigor Index (rvgi). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_rvgi.
import { indicator, int, line, rgb } from '../../sdk';
import { rollingSum, swma } from './_lib';

export default indicator({
  id: 'rvgi', name: 'Relative Vigor Index', short: 'RVGI', precision: 4,
  inputs: {
    length: int('Length', 10),
  },
  plots: {
    rvgi: line('RVGI', rgb(0x089981)),
    signal: line('Signal', rgb(0xf23645)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_rvgi.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    const co = new Float64Array(n);
    const hl = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      co[i] = d.c[i]! - d.o[i]!;
      hl[i] = d.h[i]! - d.l[i]!;
    }
    const len = c.i('length');
    const a = rollingSum(swma(co), len);
    const b = rollingSum(swma(hl), len);
    const r = new Float64Array(n);
    for (let i = 0; i < n; i++) r[i] = a[i]! / b[i]!;
    c.set('signal', swma(r));
    c.set('rvgi', r);
  },
});
`;export{n as default};
