const n=`// Historical Volatility (hv). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_hv.
import { indicator, int, line, rgb } from '../../sdk';
import * as ta from '../../ta';
import { DAY } from '../../util';
import { ln } from '../../num';

export default indicator({
  id: 'hv', name: 'Historical Volatility', short: 'HV', precision: 2,
  inputs: {
    length: int('Length', 10),
  },
  plots: {
    hv: line('HV', rgb(0x2962ff)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_hv.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    // Log returns, annualized: 365 periods a year on bars up to a day, 365 / 7 above.
    const r = ta.nan(n);
    for (let i = 1; i < n; i++) r[i] = ln(d.c[i]! / d.c[i - 1]!);
    const per = c.tf <= DAY ? 1 : 7;
    const k = Math.sqrt(365 / per);
    const sd = ta.stdev(r, c.i('length'));
    for (let i = 0; i < sd.length; i++) sd[i] = 100 * sd[i]! * k;
    c.set('hv', sd);
  },
});
`;export{n as default};
