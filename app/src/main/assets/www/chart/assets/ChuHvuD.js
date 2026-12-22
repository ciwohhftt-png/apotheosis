const n=`// Rank Correlation Index (rci). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_rci.
import { indicator, band, fill, int, line, rgb, rgba, source } from '../../sdk';
import { rciOf } from './_lib';

export default indicator({
  id: 'rci', name: 'Rank Correlation Index', short: 'RCI', precision: 2,
  inputs: {
    length: int('Length', 10, { max: 5000 }),
    source: source('Source', 'close'),
  },
  plots: {
    rci: line('RCI', rgb(0x2962ff)),
  },
  bands: {
    upper: band('Upper Band', 80, rgb(0x787b86)),
    middle: band('Zero Line', 0, rgba(0x787b86, 50)),
    lower: band('Lower Band', -80, rgb(0x787b86)),
  },
  fills: {
    background: fill('Background', 'upper', 'lower', rgba(0x2196f3, 10)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_rci.
  calcRaw(c) {
    const src = c.src('source');
    c.set('rci', rciOf(src, c.i('length')));
  },
});
`;export{n as default};
