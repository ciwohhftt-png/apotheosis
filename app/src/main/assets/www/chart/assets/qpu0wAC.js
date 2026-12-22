const e=`// Moving Average Weighted (wma). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_wma.
import { indicator, int, line, rgb, source } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'wma', name: 'Moving Average Weighted', short: 'WMA', overlay: true,
  inputs: {
    length: int('Length', 9, { max: 5000 }),
    source: source('Source', 'close'),
    offset: int('Offset', 0, { min: -500, max: 500, legend: false }),
  },
  plots: {
    ma: line('WMA', rgb(0x2962ff)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_wma.
  calcRaw(c) {
    const src = c.src('source');
    c.set('ma', ta.wma(src, c.i('length')));
    c.shift('ma', c.s('offset'));
  },
});
`;export{e as default};
