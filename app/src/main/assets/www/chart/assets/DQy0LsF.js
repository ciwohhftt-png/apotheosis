const n=`// Connors RSI (crsi). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_crsi.
import { indicator, band, fill, int, line, rgb, rgba, source } from '../../sdk';
import * as ta from '../../ta';
import { rocOf } from './_lib';

export default indicator({
  id: 'crsi', name: 'Connors RSI', short: 'CRSI', precision: 2,
  inputs: {
    lenRsi: int('RSI Length', 3),
    lenUpDown: int('UpDown Length', 2),
    lenRoc: int('ROC Length', 100),
    source: source('Source', 'close'),
  },
  plots: {
    crsi: line('CRSI', rgb(0x2962ff)),
  },
  bands: {
    upper: band('Upper Band', 70, rgb(0x787b86)),
    middle: band('Middle Band', 50, rgba(0x787b86, 50)),
    lower: band('Lower Band', 30, rgb(0x787b86)),
  },
  fills: {
    background: fill('Background', 'upper', 'lower', rgba(0x2196f3, 10)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_crsi.
  calcRaw(c) {
    const src = c.src('source');
    const n = c.n;
    const r = ta.rsi(src, c.i('lenRsi'));
    // Bars in a row the source rose (positive) or fell (negative).
    const streak = new Float64Array(n);
    for (let i = 1; i < n; i++) {
      const prev = streak[i - 1]!;
      if (src[i] === src[i - 1]) streak[i] = 0;
      else if (src[i]! > src[i - 1]!) streak[i] = prev <= 0 ? 1 : prev + 1;
      else streak[i] = prev >= 0 ? -1 : prev - 1;
    }
    const ud = ta.rsi(streak, c.i('lenUpDown'));
    const pr = ta.percentrank(rocOf(src, 1), c.i('lenRoc'));
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) out[i] = (r[i]! + ud[i]! + pr[i]!) / 3;
    c.set('crsi', out);
  },
});
`;export{n as default};
