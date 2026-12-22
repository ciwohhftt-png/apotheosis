const e=`// Upside Tasuki Gap - Bullish (cp_utg). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/candles.rs calc_utg.
import { indicator, choice, color, obj, rgb, shape } from '../../sdk';
import { calcSingle, UTG } from './_pats';

export default indicator({
  id: 'cp_utg', name: 'Upside Tasuki Gap - Bullish', overlay: true, precision: 0, calculation: false,
  inputs: {
    trend: choice('Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'], 'SMA50'),
    labelColor: color('Label Color', rgb(0x2196f3)),
  },
  plots: {
    pattern: shape('Upside Tasuki Gap - Bullish', rgb(0x2196f3), { visible: false, legend: false, chip: false, shape: 'triangleup', location: 'belowbar' }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/candles.rs calc_utg (calc_single of PATS[UTG]).
  calcRaw(c) {
    calcSingle(c, UTG);
  },
});
`;export{e as default};
