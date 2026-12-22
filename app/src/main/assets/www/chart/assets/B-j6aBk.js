const n=`// Ease of Movement (eom). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_eom.
import { indicator, int, line, rgb } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'eom', name: 'Ease of Movement', short: 'EOM',
  inputs: {
    length: int('Length', 14),
    divisor: int('Divisor', 10000),
  },
  plots: {
    eom: line('EOM', rgb(0x43a047)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_eom.
  calcRaw(c) {
    const d = c.d;
    const hl2 = ta.source(d, 4);
    const ch = ta.change(hl2, 1);
    const div = c.f('divisor');
    const n = c.n;
    const raw = new Float64Array(n);
    for (let i = 0; i < n; i++) raw[i] = d.v[i] === 0 ? NaN : div * ch[i]! * (d.h[i]! - d.l[i]!) / d.v[i]!;
    c.set('eom', ta.sma(raw, c.i('length')));
  },
});
`;export{n as default};
