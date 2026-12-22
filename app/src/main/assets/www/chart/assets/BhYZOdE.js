const a=`// Spinning Top Black (cp_stblack). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/candles.rs calc_stblack.
import { indicator, color, obj, rgb, shape } from '../../sdk';
import { calcSingle, STBLACK } from './_pats';

export default indicator({
  id: 'cp_stblack', name: 'Spinning Top Black', overlay: true, precision: 0, calculation: false,
  inputs: {
    labelColor: color('Label Color', rgb(0x787b86)),
  },
  plots: {
    pattern: shape('Spinning Top Black', rgb(0x787b86), { visible: false, legend: false, chip: false, shape: 'diamond', location: 'belowbar' }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/candles.rs calc_stblack (calc_single of PATS[STBLACK]).
  calcRaw(c) {
    calcSingle(c, STBLACK);
  },
});
`;export{a as default};
