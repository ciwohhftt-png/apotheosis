const n=`// Negative Volume Index (nvi). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_nvi.
import { indicator, int, line, rgb } from '../../sdk';
import { volumeIndex } from './_lib';

export default indicator({
  id: 'nvi', name: 'Negative Volume Index', short: 'NVI', precision: 2,
  inputs: {
    emaLength: int('EMA Length', 255),
  },
  plots: {
    nvi: line('NVI', rgb(0x2962ff)),
    ema: line('EMA', rgb(0xff6d00)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_nvi.
  calcRaw(c) {
    volumeIndex(c, true);
  },
});
`;export{n as default};
