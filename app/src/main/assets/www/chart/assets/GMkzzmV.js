const e=`// Volume Weighted Moving Average (vwma). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_vwma.
import { indicator, int, line, rgb, source } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'vwma', name: 'Volume Weighted Moving Average', short: 'VWMA', overlay: true,
  inputs: {
    length: int('Length', 20, { max: 5000 }),
    source: source('Source', 'close'),
    offset: int('Offset', 0, { min: -500, max: 500, legend: false }),
  },
  plots: {
    ma: line('VWMA', rgb(0x2962ff)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_vwma.
  calcRaw(c) {
    const src = c.src('source');
    c.set('ma', ta.vwma(src, c.d.v, c.i('length')));
    c.shift('ma', c.s('offset'));
  },
});
`;export{e as default};
