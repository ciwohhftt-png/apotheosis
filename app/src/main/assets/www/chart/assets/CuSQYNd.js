const a=`// Shooting Star - Bearish (cp_sstar). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/candles.rs calc_sstar.
import { indicator, choice, color, obj, rgb, shape } from '../../sdk';
import { calcSingle, SSTAR } from './_pats';

export default indicator({
  id: 'cp_sstar', name: 'Shooting Star - Bearish', overlay: true, precision: 0, calculation: false,
  inputs: {
    trend: choice('Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'], 'SMA50'),
    labelColor: color('Label Color', rgb(0xf23645)),
  },
  plots: {
    pattern: shape('Shooting Star - Bearish', rgb(0xf23645), { visible: false, legend: false, chip: false, shape: 'triangledown', location: 'abovebar' }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/candles.rs calc_sstar (calc_single of PATS[SSTAR]).
  calcRaw(c) {
    calcSingle(c, SSTAR);
  },
});
`;export{a as default};
