const n=`// Average Directional Index (adx). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_adx.
import { indicator, int, line, rgb } from '../../sdk';
import { dmiParts } from './_lib';

export default indicator({
  id: 'adx', name: 'Average Directional Index', short: 'ADX', precision: 2,
  inputs: {
    adxLength: int('ADX Smoothing', 14, { max: 50 }),
    diLength: int('DI Length', 14),
  },
  plots: {
    adx: line('ADX', rgb(0xf23645)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_adx.
  calcRaw(c) {
    const { adx } = dmiParts(c.d, c.i('diLength'), c.i('adxLength'));
    c.set('adx', adx);
  },
});
`;export{n as default};
