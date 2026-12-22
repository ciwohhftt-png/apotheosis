const n=`// Kaufman's Adaptive Moving Average (kama). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_kama.
import { indicator, int, line, rgb, source } from '../../sdk';
import * as ta from '../../ta';
import { rollingSum } from './_lib';

export default indicator({
  id: 'kama', name: 'Kaufman\\'s Adaptive Moving Average', short: 'KAMA', overlay: true,
  inputs: {
    length: int('Length', 14, { max: 5000 }),
    fast: int('Fast Length', 2),
    slow: int('Slow Length', 30),
    source: source('Source', 'close'),
  },
  plots: {
    kama: line('KAMA', rgb(0x2962ff)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_kama.
  calcRaw(c) {
    const src = c.src('source');
    const len = c.i('length');
    const fa = 2 / (c.i('fast') + 1);
    const sa = 2 / (c.i('slow') + 1);
    const n = c.n;
    // |ta.change(src, 1)| in one pass.
    const absch = new Float64Array(n);
    for (let i = 0; i < n; i++) absch[i] = i >= 1 ? Math.abs(src[i]! - src[i - 1]!) : NaN;
    const vol = rollingSum(absch, len);
    const out = ta.nan(n);
    let prev = NaN;
    for (let i = 0; i < n; i++) {
      const mom = i >= len ? Math.abs(src[i]! - src[i - len]!) : NaN;
      const er = vol[i] !== 0 ? mom / vol[i]! : 0;
      // powi(q, 2) is 1 * (q * q): the same double as q * q.
      const q = er * (fa - sa) + sa;
      const alpha = q * q;
      const base = prev !== prev ? src[i]! : prev;
      const v = alpha * src[i]! + (1 - alpha) * base;
      if (Number.isFinite(v)) {
        out[i] = v;
        prev = v;
      }
    }
    c.set('kama', out);
  },
});
`;export{n as default};
