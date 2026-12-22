const n=`// SMI Ergodic Indicator (smii). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_smi_ergodic.
import { indicator, int, line, rgb } from '../../sdk';
import { ergodic } from './_lib';

export default indicator({
  id: 'smii', name: 'SMI Ergodic Indicator', short: 'SMII', precision: 4,
  inputs: {
    longLen: int('Long Length', 20),
    shortLen: int('Short Length', 5),
    signalLen: int('Signal Line Length', 5),
  },
  plots: {
    smi: line('SMI', rgb(0x2962ff)),
    signal: line('Signal', rgb(0xff6d00)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_smi_ergodic.
  calcRaw(c) {
    const { erg, sig } = ergodic(c);
    c.set('smi', erg);
    c.set('signal', sig);
  },
});
`;export{n as default};
