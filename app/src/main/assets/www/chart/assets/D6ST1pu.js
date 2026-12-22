const n=`// Detrended Price Oscillator (dpo). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_dpo.
import { indicator, band, bool, int, line, rgb } from '../../sdk';
import * as ta from '../../ta';
import { idiv } from '../../num';

export default indicator({
  id: 'dpo', name: 'Detrended Price Oscillator', short: 'DPO',
  inputs: {
    period: int('Length', 21),
    centered: bool('Centered', false),
  },
  plots: {
    dpo: line('Detrended Price Oscillator', rgb(0x43a047)),
  },
  bands: {
    zero: band('Zero Line', 0, rgb(0x787b86)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_dpo.
  calcRaw(c) {
    const p = c.i('period');
    const back = idiv(p, 2) + 1;
    const cl = c.d.c;
    const ma = ta.sma(cl, p);
    const centered = c.b('centered');
    const out = ta.nan(c.n);
    for (let i = back; i < c.n; i++) out[i] = centered ? cl[i - back]! - ma[i]! : cl[i]! - ma[i - back]!;
    c.set('dpo', out);
    if (centered) c.shift('dpo', -back);
  },
});
`;export{n as default};
