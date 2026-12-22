const a=`// Dragonfly Doji - Bullish (cp_dragonfly). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/candles.rs calc_dragonfly.
import { indicator, color, obj, rgb, shape } from '../../sdk';
import { calcSingle, DRAGONFLY } from './_pats';

export default indicator({
  id: 'cp_dragonfly', name: 'Dragonfly Doji - Bullish', overlay: true, precision: 0, calculation: false,
  inputs: {
    labelColor: color('Label Color', rgb(0x2196f3)),
  },
  plots: {
    pattern: shape('Dragonfly Doji - Bullish', rgb(0x2196f3), { visible: false, legend: false, chip: false, shape: 'triangleup', location: 'belowbar' }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/candles.rs calc_dragonfly (calc_single of PATS[DRAGONFLY]).
  calcRaw(c) {
    calcSingle(c, DRAGONFLY);
  },
});
`;export{a as default};
