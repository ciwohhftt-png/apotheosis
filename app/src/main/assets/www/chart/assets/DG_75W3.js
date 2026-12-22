const e=`// Three White Soldiers - Bullish (cp_3ws). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/candles.rs calc_3ws.
import { indicator, color, obj, rgb, shape } from '../../sdk';
import { calcSingle, WS3 } from './_pats';

export default indicator({
  id: 'cp_3ws', name: 'Three White Soldiers - Bullish', overlay: true, precision: 0, calculation: false,
  inputs: {
    labelColor: color('Label Color', rgb(0x2196f3)),
  },
  plots: {
    pattern: shape('Three White Soldiers - Bullish', rgb(0x2196f3), { visible: false, legend: false, chip: false, shape: 'triangleup', location: 'belowbar' }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/candles.rs calc_3ws (calc_single of PATS[WS3]).
  calcRaw(c) {
    calcSingle(c, WS3);
  },
});
`;export{e as default};
