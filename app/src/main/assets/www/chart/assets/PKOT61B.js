const a=`// Parabolic SAR (psar). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_psar.
import { indicator, cross, float, rgb } from '../../sdk';
import { sarOf } from './_lib';

export default indicator({
  id: 'psar', name: 'Parabolic SAR', short: 'SAR', overlay: true,
  inputs: {
    start: float('Start', 0.02, { min: 0, max: 10, step: 0.001 }),
    increment: float('Increment', 0.02, { min: 0, max: 10, step: 0.001 }),
    maximum: float('Max Value', 0.2, { min: 0, max: 10, step: 0.01 }),
  },
  plots: {
    sar: cross('ParabolicSAR', rgb(0x2962ff)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_psar.
  calcRaw(c) {
    c.set('sar', sarOf(c.d, c.f('start'), c.f('increment'), c.f('maximum')));
  },
});
`;export{a as default};
