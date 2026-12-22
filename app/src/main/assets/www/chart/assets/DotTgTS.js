const t=`// Triple EMA (tema). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_tema.
import { indicator, int, line, rgb, source } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'tema', name: 'Triple EMA', short: 'TEMA', overlay: true,
  inputs: {
    length: int('Length', 9, { max: 5000 }),
    source: source('Source', 'close'),
  },
  plots: {
    ma: line('TEMA', rgb(0x2962ff)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_tema.
  calcRaw(c) {
    c.set('ma', ta.tema(c.src('source'), c.i('length')));
  },
});
`;export{t as default};
