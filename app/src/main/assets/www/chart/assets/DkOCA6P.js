const e=`// Spinning Top White (cp_stwhite). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/candles.rs calc_stwhite.
import { indicator, color, obj, rgb, shape } from '../../sdk';
import { calcSingle, STWHITE } from './_pats';

export default indicator({
  id: 'cp_stwhite', name: 'Spinning Top White', overlay: true, precision: 0, calculation: false,
  inputs: {
    labelColor: color('Label Color', rgb(0x787b86)),
  },
  plots: {
    pattern: shape('Spinning Top White', rgb(0x787b86), { visible: false, legend: false, chip: false, shape: 'diamond', location: 'belowbar' }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/candles.rs calc_stwhite (calc_single of PATS[STWHITE]).
  calcRaw(c) {
    calcSingle(c, STWHITE);
  },
});
`;export{e as default};
