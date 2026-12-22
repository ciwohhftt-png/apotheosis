const n=`// Rate Of Change (roc). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_roc.
import { indicator, band, int, line, rgb, source } from '../../sdk';
import { rocOf } from './_lib';

export default indicator({
  id: 'roc', name: 'Rate Of Change', short: 'ROC', precision: 2,
  inputs: {
    length: int('Length', 9, { max: 5000 }),
    source: source('Source', 'close'),
  },
  plots: {
    roc: line('ROC', rgb(0x2962ff)),
  },
  bands: {
    zero: band('Zero Line', 0, rgb(0x787b86)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_roc.
  calcRaw(c) {
    const src = c.src('source');
    c.set('roc', rocOf(src, c.i('length')));
  },
});
`;export{n as default};
