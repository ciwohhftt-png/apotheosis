const s=`// Least Squares Moving Average (lsma). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_lsma.
import { indicator, int, line, rgb, source } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'lsma', name: 'Least Squares Moving Average', short: 'LSMA', overlay: true,
  inputs: {
    length: int('Length', 25, { max: 5000 }),
    offset: int('Offset', 0, { min: -500, max: 500 }),
    source: source('Source', 'close'),
  },
  plots: {
    lsma: line('LSMA', rgb(0x2962ff)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_lsma.
  calcRaw(c) {
    const src = c.src('source');
    c.set('lsma', ta.linreg(src, c.i('length'), c.s('offset')));
  },
});
`;export{s as default};
