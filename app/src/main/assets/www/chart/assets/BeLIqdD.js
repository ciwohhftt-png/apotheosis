const a=`// Kicking - Bearish (cp_kickbear). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/candles.rs calc_kickbear.
import { indicator, color, obj, rgb, shape } from '../../sdk';
import { calcSingle, KICKBEAR } from './_pats';

export default indicator({
  id: 'cp_kickbear', name: 'Kicking - Bearish', overlay: true, precision: 0, calculation: false,
  inputs: {
    labelColor: color('Label Color', rgb(0xf23645)),
  },
  plots: {
    pattern: shape('Kicking - Bearish', rgb(0xf23645), { visible: false, legend: false, chip: false, shape: 'triangledown', location: 'abovebar' }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/candles.rs calc_kickbear (calc_single of PATS[KICKBEAR]).
  calcRaw(c) {
    calcSingle(c, KICKBEAR);
  },
});
`;export{a as default};
