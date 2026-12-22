const a=`// Marubozu Black - Bearish (cp_marblack). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/candles.rs calc_marblack.
import { indicator, color, obj, rgb, shape } from '../../sdk';
import { calcSingle, MARBLACK } from './_pats';

export default indicator({
  id: 'cp_marblack', name: 'Marubozu Black - Bearish', overlay: true, precision: 0, calculation: false,
  inputs: {
    labelColor: color('Label Color', rgb(0xf23645)),
  },
  plots: {
    pattern: shape('Marubozu Black - Bearish', rgb(0xf23645), { visible: false, legend: false, chip: false, shape: 'triangledown', location: 'abovebar' }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/candles.rs calc_marblack (calc_single of PATS[MARBLACK]).
  calcRaw(c) {
    calcSingle(c, MARBLACK);
  },
});
`;export{a as default};
