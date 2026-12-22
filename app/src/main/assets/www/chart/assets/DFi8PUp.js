const l=`// Long Lower Shadow - Bullish (cp_lls). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/candles.rs calc_lls.
import { indicator, color, obj, rgb, shape } from '../../sdk';
import { calcSingle, LLS } from './_pats';

export default indicator({
  id: 'cp_lls', name: 'Long Lower Shadow - Bullish', overlay: true, precision: 0, calculation: false,
  inputs: {
    labelColor: color('Label Color', rgb(0x2196f3)),
  },
  plots: {
    pattern: shape('Long Lower Shadow - Bullish', rgb(0x2196f3), { visible: false, legend: false, chip: false, shape: 'triangleup', location: 'belowbar' }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/candles.rs calc_lls (calc_single of PATS[LLS]).
  calcRaw(c) {
    calcSingle(c, LLS);
  },
});
`;export{l as default};
