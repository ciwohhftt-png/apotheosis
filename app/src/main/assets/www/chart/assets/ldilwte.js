const e=`// Rising Three Methods - Bullish (cp_r3m). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/candles.rs calc_r3m.
import { indicator, choice, color, obj, rgb, shape } from '../../sdk';
import { calcSingle, R3M } from './_pats';

export default indicator({
  id: 'cp_r3m', name: 'Rising Three Methods - Bullish', overlay: true, precision: 0, calculation: false,
  inputs: {
    trend: choice('Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'], 'SMA50'),
    labelColor: color('Label Color', rgb(0x2196f3)),
  },
  plots: {
    pattern: shape('Rising Three Methods - Bullish', rgb(0x2196f3), { visible: false, legend: false, chip: false, shape: 'triangleup', location: 'belowbar' }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/candles.rs calc_r3m (calc_single of PATS[R3M]).
  calcRaw(c) {
    calcSingle(c, R3M);
  },
});
`;export{e as default};
