const n=`// Positive Volume Index (pvi). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_pvi.
import { indicator, int, line, rgb } from '../../sdk';
import { volumeIndex } from './_lib';

export default indicator({
  id: 'pvi', name: 'Positive Volume Index', short: 'PVI', precision: 2,
  inputs: {
    emaLength: int('EMA Length', 255),
  },
  plots: {
    pvi: line('PVI', rgb(0x2962ff)),
    ema: line('EMA', rgb(0xff6d00)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_pvi.
  calcRaw(c) {
    volumeIndex(c, false);
  },
});
`;export{n as default};
