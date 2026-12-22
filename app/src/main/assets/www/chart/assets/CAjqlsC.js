const n=`// Trend Strength Index (trendstrength). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_trend_strength.
import { indicator, band, int, line, rgb, rgba, source } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'trendstrength', name: 'Trend Strength Index', precision: 3,
  inputs: {
    length: int('Length', 14, { max: 5000 }),
    source: source('Source', 'close'),
  },
  plots: {
    tsi: line('Trend Strength Index', rgb(0x2962ff)),
  },
  bands: {
    upper: band('Upper Band', 0.5, rgb(0x787b86)),
    middle: band('Zero Line', 0, rgba(0x787b86, 50)),
    lower: band('Lower Band', -0.5, rgb(0x787b86)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_trend_strength.
  calcRaw(c) {
    const src = c.src('source');
    const n = c.n;
    const idx = new Float64Array(n);
    for (let i = 0; i < n; i++) idx[i] = i;
    c.set('tsi', ta.correlation(src, idx, c.i('length')));
  },
});
`;export{n as default};
