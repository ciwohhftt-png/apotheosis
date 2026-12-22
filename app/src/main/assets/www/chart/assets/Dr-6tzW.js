const n=`// Stochastic RSI (stochrsi). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_stoch_rsi.
import { indicator, band, fill, int, line, rgb, rgba, source } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'stochrsi', name: 'Stochastic RSI', short: 'Stoch RSI', precision: 2,
  inputs: {
    smoothK: int('K', 3),
    smoothD: int('D', 3),
    lengthRsi: int('RSI Length', 14),
    lengthStoch: int('Stochastic Length', 14),
    source: source('RSI Source', 'close'),
  },
  plots: {
    k: line('K', rgb(0x2962ff)),
    d: line('D', rgb(0xff6d00)),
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
  // Ported from studies/src/studies.rs calc_stoch_rsi.
  calcRaw(c) {
    const src = c.src('source');
    const r = ta.rsi(src, c.i('lengthRsi'));
    const raw = ta.stoch(r, r, r, c.i('lengthStoch'));
    const k = ta.sma(raw, c.i('smoothK'));
    const d = ta.sma(k, c.i('smoothD'));
    c.set('k', k);
    c.set('d', d);
  },
});
`;export{n as default};
