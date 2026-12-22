const n=`// Ultimate Oscillator (uo). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_uo.
import { indicator, int, line, rgb } from '../../sdk';
import * as ta from '../../ta';
import { fmax, fmin } from '../../num';
import { rollingSum } from './_lib';

export default indicator({
  id: 'uo', name: 'Ultimate Oscillator', short: 'UO', precision: 2,
  inputs: {
    fast: int('Fast Length', 7),
    middle: int('Middle Length', 14),
    slow: int('Slow Length', 28),
  },
  plots: {
    uo: line('UO', rgb(0xf23645)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_uo.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    const bp = ta.nan(n);
    const tr = ta.nan(n);
    for (let i = 1; i < n; i++) {
      const hi = fmax(d.h[i]!, d.c[i - 1]!);
      const lo = fmin(d.l[i]!, d.c[i - 1]!);
      bp[i] = d.c[i]! - lo;
      tr[i] = hi - lo;
    }
    const avg = (len: number) => {
      const a = rollingSum(bp, len);
      const b = rollingSum(tr, len);
      for (let i = 0; i < n; i++) a[i] = a[i]! / b[i]!;
      return a;
    };
    const a7 = avg(c.i('fast'));
    const a14 = avg(c.i('middle'));
    const a28 = avg(c.i('slow'));
    const uo = new Float64Array(n);
    for (let i = 0; i < n; i++) uo[i] = 100 * (4 * a7[i]! + 2 * a14[i]! + a28[i]!) / 7;
    c.set('uo', uo);
  },
});
`;export{n as default};
