const n=`// Chande Momentum Oscillator (cmo). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_cmo.
import { indicator, band, int, line, rgb, source } from '../../sdk';
import { cmoOf } from './_lib';

export default indicator({
  id: 'cmo', name: 'Chande Momentum Oscillator', short: 'ChandeMO', precision: 2,
  inputs: {
    length: int('Length', 9),
    source: source('Source', 'close'),
  },
  plots: {
    cmo: line('ChandeMO', rgb(0x2962ff)),
  },
  bands: {
    zero: band('Zero', 0, rgb(0x787b86)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_cmo.
  calcRaw(c) {
    c.set('cmo', cmoOf(c.src('source'), c.i('length')));
  },
});
`;export{n as default};
