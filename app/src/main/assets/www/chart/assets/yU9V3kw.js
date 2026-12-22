const e=`// Tri-Star - Bearish (cp_tsbear). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/candles.rs calc_tsbear.
import { indicator, choice, color, obj, rgb, shape } from '../../sdk';
import { calcSingle, TSBEAR } from './_pats';

export default indicator({
  id: 'cp_tsbear', name: 'Tri-Star - Bearish', overlay: true, precision: 0, calculation: false,
  inputs: {
    trend: choice('Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'], 'SMA50'),
    labelColor: color('Label Color', rgb(0xf23645)),
  },
  plots: {
    pattern: shape('Tri-Star - Bearish', rgb(0xf23645), { visible: false, legend: false, chip: false, shape: 'triangledown', location: 'abovebar' }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/candles.rs calc_tsbear (calc_single of PATS[TSBEAR]).
  calcRaw(c) {
    calcSingle(c, TSBEAR);
  },
});
`;export{e as default};
