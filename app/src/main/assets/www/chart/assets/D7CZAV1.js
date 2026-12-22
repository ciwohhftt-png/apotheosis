const t=`// Chande Kroll Stop (ckstop). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_ck_stop.
import { indicator, float, int, line, rgb } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'ckstop', name: 'Chande Kroll Stop', overlay: true,
  inputs: {
    p: int('ATR Length', 10),
    x: float('ATR Coefficient', 1),
    q: int('Stop Length', 9),
  },
  plots: {
    long: line('Stop Long', rgb(0x2962ff)),
    short: line('Stop Short', rgb(0xff6d00)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_ck_stop.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    const p = c.i('p');
    const x = c.f('x');
    const q = c.i('q');
    const atr = ta.atr(d, p);
    const hh = ta.highest(d.h, p);
    const ll = ta.lowest(d.l, p);
    const firstHigh = new Float64Array(n);
    const firstLow = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      firstHigh[i] = hh[i]! - x * atr[i]!;
      firstLow[i] = ll[i]! + x * atr[i]!;
    }
    c.set('long', ta.lowest(firstLow, q));
    c.set('short', ta.highest(firstHigh, q));
  },
});
`;export{t as default};
