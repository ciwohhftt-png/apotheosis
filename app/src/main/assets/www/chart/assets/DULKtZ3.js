const n=`// Directional Movement Index (dmi). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_dmi.
import { indicator, int, line, rgb } from '../../sdk';
import { dmiParts } from './_lib';

export default indicator({
  id: 'dmi', name: 'Directional Movement Index', short: 'DMI', precision: 2,
  inputs: {
    diLength: int('DI Length', 14),
    adxLength: int('ADX Smoothing', 14, { max: 50 }),
  },
  plots: {
    adx: line('ADX', rgb(0xf23645)),
    plus: line('+DI', rgb(0x2962ff)),
    minus: line('-DI', rgb(0xff6d00)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_dmi.
  calcRaw(c) {
    const { plus, minus, adx } = dmiParts(c.d, c.i('diLength'), c.i('adxLength'));
    c.set('adx', adx);
    c.set('plus', plus);
    c.set('minus', minus);
  },
});
`;export{n as default};
