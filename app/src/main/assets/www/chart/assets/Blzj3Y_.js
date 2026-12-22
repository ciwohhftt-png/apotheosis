const n=`// Hull Moving Average (hma). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_hma.
import { indicator, int, line, rgb, source } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'hma', name: 'Hull Moving Average', short: 'HMA', overlay: true,
  inputs: {
    length: int('Length', 9, { max: 5000 }),
    source: source('Source', 'close'),
  },
  plots: {
    ma: line('HMA', rgb(0x2962ff)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_hma.
  calcRaw(c) {
    c.set('ma', ta.hma(c.src('source'), c.i('length')));
  },
});
`;export{n as default};
