const l=`// Doji Star - Bullish (cp_dsbull). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/candles.rs calc_dsbull.
import { indicator, choice, color, obj, rgb, shape } from '../../sdk';
import { calcSingle, DSBULL } from './_pats';

export default indicator({
  id: 'cp_dsbull', name: 'Doji Star - Bullish', overlay: true, precision: 0, calculation: false,
  inputs: {
    trend: choice('Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'], 'SMA50'),
    labelColor: color('Label Color', rgb(0x2196f3)),
  },
  plots: {
    pattern: shape('Doji Star - Bullish', rgb(0x2196f3), { visible: false, legend: false, chip: false, shape: 'triangleup', location: 'belowbar' }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/candles.rs calc_dsbull (calc_single of PATS[DSBULL]).
  calcRaw(c) {
    calcSingle(c, DSBULL);
  },
});
`;export{l as default};
