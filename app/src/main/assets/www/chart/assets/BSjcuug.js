const n=`// Falling Window - Bearish (cp_fwindow). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/candles.rs calc_fwindow.
import { indicator, choice, color, obj, rgb, shape } from '../../sdk';
import { calcSingle, FWINDOW } from './_pats';

export default indicator({
  id: 'cp_fwindow', name: 'Falling Window - Bearish', overlay: true, precision: 0, calculation: false,
  inputs: {
    trend: choice('Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'], 'SMA50'),
    labelColor: color('Label Color', rgb(0xf23645)),
  },
  plots: {
    pattern: shape('Falling Window - Bearish', rgb(0xf23645), { visible: false, legend: false, chip: false, shape: 'triangledown', location: 'abovebar' }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/candles.rs calc_fwindow (calc_single of PATS[FWINDOW]).
  calcRaw(c) {
    calcSingle(c, FWINDOW);
  },
});
`;export{n as default};
