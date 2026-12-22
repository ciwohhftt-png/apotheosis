const e=`// Smoothed Moving Average (smma). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_smma.
import { indicator, int, line, rgb, source } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'smma', name: 'Smoothed Moving Average', short: 'SMMA', overlay: true,
  inputs: {
    length: int('Length', 7, { max: 5000 }),
    source: source('Source', 'close'),
  },
  plots: {
    ma: line('SMMA', rgb(0x673ab7)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_smma.
  calcRaw(c) {
    c.set('ma', ta.rma(c.src('source'), c.i('length')));
  },
});
`;export{e as default};
