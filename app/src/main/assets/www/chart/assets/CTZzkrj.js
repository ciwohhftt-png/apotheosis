const n=`// Hanging Man - Bearish (cp_hangman). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/candles.rs calc_hangman.
import { indicator, choice, color, obj, rgb, shape } from '../../sdk';
import { calcSingle, HANGMAN } from './_pats';

export default indicator({
  id: 'cp_hangman', name: 'Hanging Man - Bearish', overlay: true, precision: 0, calculation: false,
  inputs: {
    trend: choice('Detect Trend Based On', ['SMA50', 'SMA50, SMA200', 'No detection'], 'SMA50'),
    labelColor: color('Label Color', rgb(0xf23645)),
  },
  plots: {
    pattern: shape('Hanging Man - Bearish', rgb(0xf23645), { visible: false, legend: false, chip: false, shape: 'triangledown', location: 'abovebar' }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/candles.rs calc_hangman (calc_single of PATS[HANGMAN]).
  calcRaw(c) {
    calcSingle(c, HANGMAN);
  },
});
`;export{n as default};
