const n=`// 24-hour Volume (vol24h). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_volume_24h.
import { indicator, choice, line, rgb, source } from '../../sdk';
import * as ta from '../../ta';
import { DAY } from '../../util';

export default indicator({
  id: 'vol24h', name: '24-hour Volume', short: '24H Vol', format: 'volume', calculation: false,
  inputs: {
    source: source('Price Source', 'close', { tip: 'The price each bar\\'s volume is multiplied by to express it in the quote currency.' }),
    currency: choice('Target Currency', ['Default'], 'Default', { legend: false }),
  },
  plots: {
    vol24: line('24H Volume', rgb(0x2962ff)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_volume_24h.
  calcRaw(c) {
    // Volume of the last 24 hours in the quote currency (volume times the price source).
    // Intraday bars sum the trailing 24 hours; a daily bar is its own 24 hours; longer bars
    // have no 24-hour figure.
    const d = c.d;
    const n = c.n;
    const src = c.src('source');
    const quote = new Float64Array(n);
    for (let i = 0; i < n; i++) quote[i] = d.v[i]! * src[i]!;
    if (c.tf > DAY + 1 || c.tf <= 0) {
      c.set('vol24', ta.nan(n));
      return;
    }
    // Sum by time, not by bar count, so gaps in the data do not stretch the window.
    const out = ta.nan(n);
    let sum = 0;
    let lo = 0;
    for (let i = 0; i < n; i++) {
      sum += quote[i]!;
      while (d.t[lo]! + DAY <= d.t[i]!) {
        sum -= quote[lo]!;
        lo++;
      }
      out[i] = sum;
    }
    c.set('vol24', out);
  },
});
`;export{n as default};
