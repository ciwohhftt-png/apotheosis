const r=`// Williams Percent Range (willr). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_willr.
import { indicator, band, fill, grad, int, line, rgb, rgba, source } from '../../sdk';
import { wprOf } from './_lib';

export default indicator({
  id: 'willr', name: 'Williams Percent Range', short: '%R', precision: 2,
  inputs: {
    length: int('Length', 14, { max: 5000 }),
    source: source('Source', 'close'),
  },
  plots: {
    r: line('%R', rgb(0x7e57c2)),
  },
  bands: {
    upper: band('Upper Band', -20, rgb(0x787b86)),
    middle: band('Middle Level', -50, rgba(0x787b86, 50)),
    lower: band('Lower Band', -80, rgb(0x787b86)),
  },
  fills: {
    background: fill('Background', 'upper', 'lower', rgba(0x7e57c2, 10)),
    overbought: grad('Overbought Gradient Fill', 'r', -50, 0, -20, rgb(0x4caf50), rgba(0x4caf50, 0)),
    oversold: grad('Oversold Gradient Fill', 'r', -50, -80, -100, rgba(0xf23645, 0), rgb(0xf23645)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_willr.
  calcRaw(c) {
    c.set('r', wprOf(c.src('source'), c.d.h, c.d.l, c.i('length')));
  },
});
`;export{r as default};
