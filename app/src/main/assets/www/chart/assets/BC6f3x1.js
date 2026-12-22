const n=`// Choppiness Index (chop). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_chop.
import { indicator, band, fill, int, line, rgb, rgba } from '../../sdk';
import * as ta from '../../ta';
import { log10 } from '../../num';
import { rollingSum } from './_lib';

export default indicator({
  id: 'chop', name: 'Choppiness Index', short: 'CHOP', precision: 2,
  inputs: {
    length: int('Length', 14),
    offset: int('Offset', 0, { min: -500, max: 500, legend: false }),
  },
  plots: {
    chop: line('CHOP', rgb(0x2962ff)),
  },
  bands: {
    upper: band('Upper Band', 61.8, rgb(0x787b86)),
    lower: band('Lower Band', 38.2, rgb(0x787b86)),
  },
  fills: {
    background: fill('Background', 'upper', 'lower', rgba(0x2196f3, 10)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_chop.
  calcRaw(c) {
    const len = c.i('length');
    const tr = ta.tr(c.d);
    const s = rollingSum(tr, len);
    const hh = ta.highest(c.d.h, len);
    const ll = ta.lowest(c.d.l, len);
    const lg = log10(len);
    const n = c.n;
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) out[i] = 100 * log10(s[i]! / (hh[i]! - ll[i]!)) / lg;
    c.set('chop', out);
    c.shift('chop', c.s('offset'));
  },
});
`;export{n as default};
