const n=`// Rising Window - Bullish (cp_rwindow). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/candles.rs calc_rwindow.
import { indicator, choice, color, obj, rgb, shape } from '../../sdk';
import { calcSingle, RWINDOW } from './_pats';

export default indicator({
  id: 'cp_rwindow', name: 'Rising Window - Bullish', overlay: true, precision: 0, calculation: false,
  inputs: {
    trend: choice('Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'], 'SMA50'),
    labelColor: color('Label Color', rgb(0x2196f3)),
  },
  plots: {
    pattern: shape('Rising Window - Bullish', rgb(0x2196f3), { visible: false, legend: false, chip: false, shape: 'triangleup', location: 'belowbar' }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/candles.rs calc_rwindow (calc_single of PATS[RWINDOW]).
  calcRaw(c) {
    calcSingle(c, RWINDOW);
  },
});
`;export{n as default};
