const a=`// Doji (cp_doji). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/candles.rs calc_doji.
import { indicator, color, obj, rgb, shape } from '../../sdk';
import { calcSingle, DOJI } from './_pats';

export default indicator({
  id: 'cp_doji', name: 'Doji', overlay: true, precision: 0, calculation: false,
  inputs: {
    labelColor: color('Label Color', rgb(0x787b86)),
  },
  plots: {
    pattern: shape('Doji', rgb(0x787b86), { visible: false, legend: false, chip: false, shape: 'diamond', location: 'belowbar' }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/candles.rs calc_doji (calc_single of PATS[DOJI]).
  calcRaw(c) {
    calcSingle(c, DOJI);
  },
});
`;export{a as default};
