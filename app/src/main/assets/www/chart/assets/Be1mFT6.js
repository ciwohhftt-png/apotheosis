const e=`// Double EMA (dema). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_dema.
import { indicator, int, line, rgb, source } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'dema', name: 'Double EMA', short: 'DEMA', overlay: true,
  inputs: {
    length: int('Length', 9, { max: 5000 }),
    source: source('Source', 'close'),
  },
  plots: {
    ma: line('DEMA', rgb(0x43a047)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_dema.
  calcRaw(c) {
    c.set('ma', ta.dema(c.src('source'), c.i('length')));
  },
});
`;export{e as default};
