const n=`// Momentum (mom). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_mom.
import { indicator, int, line, rgb, source } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'mom', name: 'Momentum', short: 'Mom',
  inputs: {
    length: int('Length', 10, { max: 5000 }),
    source: source('Source', 'close'),
  },
  plots: {
    mom: line('Mom', rgb(0x2962ff)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_mom.
  calcRaw(c) {
    const src = c.src('source');
    c.set('mom', ta.change(src, c.i('length')));
  },
});
`;export{n as default};
