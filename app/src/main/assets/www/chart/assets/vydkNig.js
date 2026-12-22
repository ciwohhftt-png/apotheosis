const a=`// Marubozu White - Bullish (cp_marwhite). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/candles.rs calc_marwhite.
import { indicator, color, obj, rgb, shape } from '../../sdk';
import { calcSingle, MARWHITE } from './_pats';

export default indicator({
  id: 'cp_marwhite', name: 'Marubozu White - Bullish', overlay: true, precision: 0, calculation: false,
  inputs: {
    labelColor: color('Label Color', rgb(0x2196f3)),
  },
  plots: {
    pattern: shape('Marubozu White - Bullish', rgb(0x2196f3), { visible: false, legend: false, chip: false, shape: 'triangleup', location: 'belowbar' }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/candles.rs calc_marwhite (calc_single of PATS[MARWHITE]).
  calcRaw(c) {
    calcSingle(c, MARWHITE);
  },
});
`;export{a as default};
