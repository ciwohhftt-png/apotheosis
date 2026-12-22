const e=`// Three Black Crows - Bearish (cp_3bc). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/candles.rs calc_3bc.
import { indicator, color, obj, rgb, shape } from '../../sdk';
import { calcSingle, BC3 } from './_pats';

export default indicator({
  id: 'cp_3bc', name: 'Three Black Crows - Bearish', overlay: true, precision: 0, calculation: false,
  inputs: {
    labelColor: color('Label Color', rgb(0xf23645)),
  },
  plots: {
    pattern: shape('Three Black Crows - Bearish', rgb(0xf23645), { visible: false, legend: false, chip: false, shape: 'triangledown', location: 'abovebar' }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/candles.rs calc_3bc (calc_single of PATS[BC3]).
  calcRaw(c) {
    calcSingle(c, BC3);
  },
});
`;export{e as default};
