const o=`// Coppock Curve (coppock). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_coppock.
import { indicator, int, line, rgb } from '../../sdk';
import * as ta from '../../ta';
import { rocOf } from './_lib';

export default indicator({
  id: 'coppock', name: 'Coppock Curve',
  inputs: {
    wmaLength: int('WMA Length', 10),
    longRoc: int('Long RoC Length', 14),
    shortRoc: int('Short RoC Length', 11),
  },
  plots: {
    coppock: line('Coppock Curve', rgb(0x2962ff)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_coppock.
  calcRaw(c) {
    const a = rocOf(c.d.c, c.i('longRoc'));
    const b = rocOf(c.d.c, c.i('shortRoc'));
    for (let i = 0; i < a.length; i++) a[i] = a[i]! + b[i]!;
    c.set('coppock', ta.wma(a, c.i('wmaLength')));
  },
});
`;export{o as default};
