const e=`// Gravestone Doji - Bearish (cp_gravestone). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/candles.rs calc_gravestone.
import { indicator, color, obj, rgb, shape } from '../../sdk';
import { calcSingle, GRAVESTONE } from './_pats';

export default indicator({
  id: 'cp_gravestone', name: 'Gravestone Doji - Bearish', overlay: true, precision: 0, calculation: false,
  inputs: {
    labelColor: color('Label Color', rgb(0xf23645)),
  },
  plots: {
    pattern: shape('Gravestone Doji - Bearish', rgb(0xf23645), { visible: false, legend: false, chip: false, shape: 'triangledown', location: 'abovebar' }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/candles.rs calc_gravestone (calc_single of PATS[GRAVESTONE]).
  calcRaw(c) {
    calcSingle(c, GRAVESTONE);
  },
});
`;export{e as default};
