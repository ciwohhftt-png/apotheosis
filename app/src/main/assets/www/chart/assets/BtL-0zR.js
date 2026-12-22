const n=`// McGinley Dynamic (mcginley). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_mcginley.
import { indicator, int, line, rgb, source } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'mcginley', name: 'McGinley Dynamic', overlay: true,
  inputs: {
    length: int('Length', 14, { max: 5000 }),
    source: source('Source', 'close', { legend: false }),
  },
  plots: {
    mg: line('McGinley Dynamic', rgb(0x2962ff)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_mcginley.
  calcRaw(c) {
    const src = c.src('source');
    const len = c.i('length');
    const e = ta.ema(src, len);
    const n = c.n;
    const out = ta.nan(n);
    let prev = NaN;
    for (let i = 0; i < n; i++) {
      let v = e[i]!;
      if (prev === prev) {
        // powi(r, 4) squares twice: (r * r) * (r * r), the same double.
        const r = src[i]! / prev;
        const r2 = r * r;
        v = prev + (src[i]! - prev) / (len * (r2 * r2));
      }
      out[i] = v;
      prev = v;
    }
    c.set('mg', out);
  },
});
`;export{n as default};
