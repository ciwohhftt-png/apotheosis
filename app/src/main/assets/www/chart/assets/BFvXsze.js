const e=`// Dark Cloud Cover - Bearish (cp_dcc). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/candles.rs calc_dcc.
import { indicator, choice, color, obj, rgb, shape } from '../../sdk';
import { calcSingle, DCC } from './_pats';

export default indicator({
  id: 'cp_dcc', name: 'Dark Cloud Cover - Bearish', overlay: true, precision: 0, calculation: false,
  inputs: {
    trend: choice('Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'], 'SMA50'),
    labelColor: color('Label Color', rgb(0xf23645)),
  },
  plots: {
    pattern: shape('Dark Cloud Cover - Bearish', rgb(0xf23645), { visible: false, legend: false, chip: false, shape: 'triangledown', location: 'abovebar' }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/candles.rs calc_dcc (calc_single of PATS[DCC]).
  calcRaw(c) {
    calcSingle(c, DCC);
  },
});
`;export{e as default};
