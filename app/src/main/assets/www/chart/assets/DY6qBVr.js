const n=`// SMI Ergodic Oscillator (smio). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_smi_ergodic_osc.
import { indicator, histogram, int, rgb } from '../../sdk';
import { ergodic } from './_lib';

export default indicator({
  id: 'smio', name: 'SMI Ergodic Oscillator', short: 'SMIO', precision: 4,
  inputs: {
    longLen: int('Long Length', 20),
    shortLen: int('Short Length', 5),
    signalLen: int('Signal Line Length', 5),
  },
  plots: {
    osc: histogram('SMI Ergodic Oscillator', rgb(0xff5252)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_smi_ergodic_osc.
  calcRaw(c) {
    const { erg, sig } = ergodic(c);
    const n = c.n;
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) out[i] = erg[i]! - sig[i]!;
    c.set('osc', out);
  },
});
`;export{n as default};
