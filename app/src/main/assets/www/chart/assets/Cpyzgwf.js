const t=`// Williams Alligator (alligator). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_alligator.
import { indicator, int, line, rgb } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'alligator', name: 'Williams Alligator', short: 'Alligator', overlay: true, calculation: false,
  inputs: {
    jawLength: int('Jaw Length', 13),
    teethLength: int('Teeth Length', 8),
    lipsLength: int('Lips Length', 5),
    jawOffset: int('Jaw Offset', 8, { min: -500, max: 500 }),
    teethOffset: int('Teeth Offset', 5, { min: -500, max: 500 }),
    lipsOffset: int('Lips Offset', 3, { min: -500, max: 500 }),
  },
  plots: {
    jaw: line('Jaw', rgb(0x2962ff)),
    teeth: line('Teeth', rgb(0xe91e63)),
    lips: line('Lips', rgb(0x66bb6a)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_alligator.
  calcRaw(c) {
    const hl2 = ta.source(c.d, 4);
    c.set('jaw', ta.rma(hl2, c.i('jawLength')));
    c.shift('jaw', c.s('jawOffset'));
    c.set('teeth', ta.rma(hl2, c.i('teethLength')));
    c.shift('teeth', c.s('teethOffset'));
    c.set('lips', ta.rma(hl2, c.i('lipsLength')));
    c.shift('lips', c.s('lipsOffset'));
  },
});
`;export{t as default};
