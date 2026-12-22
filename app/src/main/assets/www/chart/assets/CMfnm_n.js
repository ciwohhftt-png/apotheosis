const n=`// Stochastic (stoch). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_stoch.
import { indicator, band, fill, int, line, rgb, rgba } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'stoch', name: 'Stochastic', short: 'Stoch', precision: 2,
  inputs: {
    periodK: int('%K Length', 14),
    smoothK: int('%K Smoothing', 1),
    periodD: int('%D Smoothing', 3),
  },
  plots: {
    k: line('%K', rgb(0x2962ff)),
    d: line('%D', rgb(0xff6d00)),
  },
  bands: {
    upper: band('Upper Band', 80, rgb(0x787b86)),
    middle: band('Middle Band', 50, rgba(0x787b86, 50)),
    lower: band('Lower Band', 20, rgb(0x787b86)),
  },
  fills: {
    background: fill('Background', 'upper', 'lower', rgba(0x2196f3, 10)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_stoch.
  calcRaw(c) {
    const d = c.d;
    const raw = ta.stoch(d.c, d.h, d.l, c.i('periodK'));
    const k = ta.sma(raw, c.i('smoothK'));
    const dd = ta.sma(k, c.i('periodD'));
    c.set('k', k);
    c.set('d', dd);
  },
});
`;export{n as default};
