const e=`// Evening Star - Bearish (cp_estar). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/candles.rs calc_estar.
import { indicator, choice, color, obj, rgb, shape } from '../../sdk';
import { calcSingle, ESTAR } from './_pats';

export default indicator({
  id: 'cp_estar', name: 'Evening Star - Bearish', overlay: true, precision: 0, calculation: false,
  inputs: {
    trend: choice('Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'], 'SMA50'),
    labelColor: color('Label Color', rgb(0xf23645)),
  },
  plots: {
    pattern: shape('Evening Star - Bearish', rgb(0xf23645), { visible: false, legend: false, chip: false, shape: 'triangledown', location: 'abovebar' }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/candles.rs calc_estar (calc_single of PATS[ESTAR]).
  calcRaw(c) {
    calcSingle(c, ESTAR);
  },
});
`;export{e as default};
