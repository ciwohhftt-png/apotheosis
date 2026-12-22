const n=`// Aroon (aroon). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_aroon.
import { indicator, int, line, rgb } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'aroon', name: 'Aroon', precision: 2,
  inputs: {
    length: int('Length', 14),
  },
  plots: {
    up: line('Aroon Up', rgb(0xff6d00)),
    down: line('Aroon Down', rgb(0x2962ff)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_aroon.
  calcRaw(c) {
    const len = c.i('length');
    const hb = ta.extremeBars(c.d.h, len + 1, true);
    const lb = ta.extremeBars(c.d.l, len + 1, false);
    for (let i = 0; i < hb.length; i++) {
      hb[i] = 100 * (hb[i]! + len) / len;
      lb[i] = 100 * (lb[i]! + len) / len;
    }
    c.set('up', hb);
    c.set('down', lb);
  },
});
`;export{n as default};
