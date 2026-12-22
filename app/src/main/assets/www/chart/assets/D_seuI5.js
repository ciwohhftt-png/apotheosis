const n=`// Price Momentum Oscillator (pmo). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_pmo.
import { indicator, band, int, line, rgb } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'pmo', name: 'Price Momentum Oscillator', short: 'PMO', precision: 2,
  inputs: {
    first: int('1st Smoothing Length', 35),
    second: int('2nd Smoothing Length', 20),
    signal: int('Signal Smoothing Length', 10),
  },
  plots: {
    pmo: line('PMO', rgb(0x2962ff)),
    signal: line('Signal', rgb(0xff6d00)),
  },
  bands: {
    zero: band('Zero', 0, rgb(0x787b86)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_pmo.
  calcRaw(c) {
    const cl = c.d.c;
    const n = c.n;
    const roc = ta.nan(n);
    for (let i = 1; i < n; i++) roc[i] = (cl[i]! / cl[i - 1]! - 1) * 100;
    const l1 = c.i('first');
    const l2 = c.i('second');
    const ten = ta.smooth(roc, l1, 2 / l1);
    for (let i = 0; i < n; i++) ten[i] = ten[i]! * 10;
    const pmo = ta.smooth(ten, l2, 2 / l2);
    c.set('signal', ta.ema(pmo, c.i('signal')));
    c.set('pmo', pmo);
  },
});
`;export{n as default};
