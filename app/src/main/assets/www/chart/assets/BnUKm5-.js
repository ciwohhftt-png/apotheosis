const a=`// Average Daily Range (adrange). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/cross.rs calc_avg_daily_range.
import { indicator, int, line, rgb } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'adrange', name: 'Average Daily Range', short: 'ADR',
  inputs: {
    length: int('Length', 14, { max: 5000 }),
  },
  plots: {
    adr: line('ADR', rgb(0x2962ff)),
  },
  ready: true,
  // Ported from studies/src/cross.rs calc_avg_daily_range.
  // The SMA of the bar ranges (average high minus average low); the Timeframe input makes
  // the bars daily.
  calcRaw(c) {
    const d = c.d;
    const range = new Float64Array(c.n);
    for (let i = 0; i < range.length; i++) range[i] = d.h[i]! - d.l[i]!;
    c.set('adr', ta.sma(range, c.i('length')));
  },
});
`;export{a as default};
