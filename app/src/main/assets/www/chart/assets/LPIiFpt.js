const n=`// Time Weighted Average Price (twap). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_twap.
import { indicator, choice, line, rgb } from '../../sdk';
import * as ta from '../../ta';
import { periodKey } from '../../util';

export default indicator({
  id: 'twap', name: 'Time Weighted Average Price', short: 'TWAP', overlay: true,
  inputs: {
    anchor: choice('Anchor Period', ['Session', 'Week', 'Month', 'Quarter', 'Year', 'Decade', 'Century', 'Earnings', 'Dividends', 'Splits'], 'Session'),
  },
  plots: {
    twap: line('TWAP', rgb(0xf23645)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_twap.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    // Session .. Century: a periodKey code; earnings, dividends and splits never happen on a
    // crypto pair: one period from the first bar.
    const e = c.e('anchor');
    const period = e <= 6 ? e : -1;
    const out = ta.nan(n);
    let key = -Infinity;
    let sumP = 0;
    let count = 0;
    for (let i = 0; i < n; i++) {
      const k = period >= 0 ? periodKey(d.t[i]!, period) : 0;
      if (k !== key) {
        key = k;
        sumP = 0;
        count = 0;
      }
      sumP += (d.o[i]! + d.h[i]! + d.l[i]! + d.c[i]!) / 4;
      count += 1;
      out[i] = sumP / count;
    }
    c.set('twap', out);
  },
});
`;export{n as default};
