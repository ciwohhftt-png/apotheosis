const n=`// Bollinger BandWidth (bbw). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_bb_width.
import { indicator, float, int, line, rgb, source } from '../../sdk';
import * as ta from '../../ta';
import { bandWidthOf } from './_lib';

export default indicator({
  id: 'bbw', name: 'Bollinger BandWidth', short: 'BBW', precision: 2,
  inputs: {
    length: int('Length', 20, { max: 5000 }),
    source: source('Source', 'close'),
    mult: float('StdDev', 2, { min: 0.001, max: 50 }),
    expansion: int('Highest Expansion Length', 125),
    contraction: int('Lowest Contraction Length', 125),
  },
  plots: {
    bbw: line('Bollinger BandWidth', rgb(0x2962ff)),
    expansion: line('Highest Expansion', rgb(0xf23645)),
    contraction: line('Lowest Contraction', rgb(0x089981)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_bb_width.
  calcRaw(c) {
    const w = bandWidthOf(c.src('source'), c.i('length'), c.f('mult'));
    for (let i = 0; i < w.length; i++) w[i] = w[i]! * 100;
    c.set('expansion', ta.highest(w, c.i('expansion')));
    c.set('contraction', ta.lowest(w, c.i('contraction')));
    c.set('bbw', w);
  },
});
`;export{n as default};
