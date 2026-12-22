const e=`// Downside Tasuki Gap - Bearish (cp_dtg). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/candles.rs calc_dtg.
import { indicator, choice, color, obj, rgb, shape } from '../../sdk';
import { calcSingle, DTG } from './_pats';

export default indicator({
  id: 'cp_dtg', name: 'Downside Tasuki Gap - Bearish', overlay: true, precision: 0, calculation: false,
  inputs: {
    trend: choice('Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'], 'SMA50'),
    labelColor: color('Label Color', rgb(0xf23645)),
  },
  plots: {
    pattern: shape('Downside Tasuki Gap - Bearish', rgb(0xf23645), { visible: false, legend: false, chip: false, shape: 'triangledown', location: 'abovebar' }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/candles.rs calc_dtg (calc_single of PATS[DTG]).
  calcRaw(c) {
    calcSingle(c, DTG);
  },
});
`;export{e as default};
