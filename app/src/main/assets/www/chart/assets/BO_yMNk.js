const a=`// Long Upper Shadow - Bearish (cp_lus). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/candles.rs calc_lus.
import { indicator, color, obj, rgb, shape } from '../../sdk';
import { calcSingle, LUS } from './_pats';

export default indicator({
  id: 'cp_lus', name: 'Long Upper Shadow - Bearish', overlay: true, precision: 0, calculation: false,
  inputs: {
    labelColor: color('Label Color', rgb(0xf23645)),
  },
  plots: {
    pattern: shape('Long Upper Shadow - Bearish', rgb(0xf23645), { visible: false, legend: false, chip: false, shape: 'triangledown', location: 'abovebar' }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/candles.rs calc_lus (calc_single of PATS[LUS]).
  calcRaw(c) {
    calcSingle(c, LUS);
  },
});
`;export{a as default};
