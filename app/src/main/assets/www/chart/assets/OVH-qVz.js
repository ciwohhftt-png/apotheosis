const n=`// Bollinger Bands %b (bbpctb). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_bb_pctb.
import { indicator, band, fill, float, int, line, rgb, rgba, source } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'bbpctb', name: 'Bollinger Bands %b', short: 'BB %b', precision: 2,
  inputs: {
    length: int('Length', 20, { max: 5000 }),
    source: source('Source', 'close'),
    mult: float('StdDev', 2, { min: 0.001, max: 50 }),
  },
  plots: {
    pctb: line('Bollinger Bands %b', rgb(0x22ab94)),
  },
  bands: {
    upper: band('Overbought', 1, rgb(0x787b86)),
    middle: band('Middle Band', 0.5, rgba(0x787b86, 50)),
    lower: band('Oversold', 0, rgb(0x787b86)),
  },
  fills: {
    background: fill('Background', 'upper', 'lower', rgba(0x26a69a, 10)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_bb_pctb.
  calcRaw(c) {
    const src = c.src('source');
    const len = c.i('length');
    const basis = ta.sma(src, len);
    const sd = ta.stdev(src, len);
    const m = c.f('mult');
    const n = c.n;
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const up = basis[i]! + m * sd[i]!;
      const lo = basis[i]! - m * sd[i]!;
      out[i] = up === lo ? NaN : (src[i]! - lo) / (up - lo);
    }
    c.set('pctb', out);
  },
});
`;export{n as default};
