const e=`// Hammer - Bullish (cp_hammer). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/candles.rs calc_hammer.
import { indicator, choice, color, obj, rgb, shape } from '../../sdk';
import { calcSingle, HAMMER } from './_pats';

export default indicator({
  id: 'cp_hammer', name: 'Hammer - Bullish', overlay: true, precision: 0, calculation: false,
  inputs: {
    trend: choice('Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'], 'SMA50'),
    labelColor: color('Label Color', rgb(0x2196f3)),
  },
  plots: {
    pattern: shape('Hammer - Bullish', rgb(0x2196f3), { visible: false, legend: false, chip: false, shape: 'triangleup', location: 'belowbar' }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/candles.rs calc_hammer (calc_single of PATS[HAMMER]).
  calcRaw(c) {
    calcSingle(c, HAMMER);
  },
});
`;export{e as default};
