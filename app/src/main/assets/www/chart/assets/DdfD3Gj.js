const a=`// Morning Doji Star - Bullish (cp_mdstar). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/candles.rs calc_mdstar.
import { indicator, choice, color, obj, rgb, shape } from '../../sdk';
import { calcSingle, MDSTAR } from './_pats';

export default indicator({
  id: 'cp_mdstar', name: 'Morning Doji Star - Bullish', overlay: true, precision: 0, calculation: false,
  inputs: {
    trend: choice('Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'], 'SMA50'),
    labelColor: color('Label Color', rgb(0x2196f3)),
  },
  plots: {
    pattern: shape('Morning Doji Star - Bullish', rgb(0x2196f3), { visible: false, legend: false, chip: false, shape: 'triangleup', location: 'belowbar' }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/candles.rs calc_mdstar (calc_single of PATS[MDSTAR]).
  calcRaw(c) {
    calcSingle(c, MDSTAR);
  },
});
`;export{a as default};
