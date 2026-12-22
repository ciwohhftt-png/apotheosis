const e=`// Falling Three Methods - Bearish (cp_f3m). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/candles.rs calc_f3m.
import { indicator, choice, color, obj, rgb, shape } from '../../sdk';
import { calcSingle, F3M } from './_pats';

export default indicator({
  id: 'cp_f3m', name: 'Falling Three Methods - Bearish', overlay: true, precision: 0, calculation: false,
  inputs: {
    trend: choice('Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'], 'SMA50'),
    labelColor: color('Label Color', rgb(0xf23645)),
  },
  plots: {
    pattern: shape('Falling Three Methods - Bearish', rgb(0xf23645), { visible: false, legend: false, chip: false, shape: 'triangledown', location: 'abovebar' }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/candles.rs calc_f3m (calc_single of PATS[F3M]).
  calcRaw(c) {
    calcSingle(c, F3M);
  },
});
`;export{e as default};
