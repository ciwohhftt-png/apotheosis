const l=`// Kicking - Bullish (cp_kickbull). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/candles.rs calc_kickbull.
import { indicator, color, obj, rgb, shape } from '../../sdk';
import { calcSingle, KICKBULL } from './_pats';

export default indicator({
  id: 'cp_kickbull', name: 'Kicking - Bullish', overlay: true, precision: 0, calculation: false,
  inputs: {
    labelColor: color('Label Color', rgb(0x2196f3)),
  },
  plots: {
    pattern: shape('Kicking - Bullish', rgb(0x2196f3), { visible: false, legend: false, chip: false, shape: 'triangleup', location: 'belowbar' }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/candles.rs calc_kickbull (calc_single of PATS[KICKBULL]).
  calcRaw(c) {
    calcSingle(c, KICKBULL);
  },
});
`;export{l as default};
