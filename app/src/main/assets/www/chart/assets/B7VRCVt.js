const n=`// BBTrend (bbtrend). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_bbtrend.
import { indicator, band, columns, float, int, rgb, rgba } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'bbtrend', name: 'BBTrend', precision: 2,
  inputs: {
    shortLen: int('Short BB Length', 20),
    longLen: int('Long BB Length', 50),
    mult: float('StdDev', 2, { min: 0.001, max: 50 }),
  },
  plots: {
    bbtrend: columns('BBTrend', [rgb(0x089981), rgb(0xb2dfdb), rgb(0xfccbcd), rgb(0xf23645)], { colorNames: ['Color 0', 'Color 1', 'Color 2', 'Color 3'] }),
  },
  bands: {
    zero: band('Zero Line', 0, rgba(0x787b86, 50)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_bbtrend.
  calcRaw(c) {
    const src = c.d.c;
    const n = c.n;
    const m = c.f('mult');
    const s = c.i('shortLen');
    const l = c.i('longLen');
    const sm = ta.sma(src, s);
    const ssd = ta.stdev(src, s);
    const lm = ta.sma(src, l);
    const lsd = ta.stdev(src, l);
    const v = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const su = sm[i]! + m * ssd[i]!;
      const sl = sm[i]! - m * ssd[i]!;
      const lu = lm[i]! + m * lsd[i]!;
      const ll = lm[i]! - m * lsd[i]!;
      v[i] = (Math.abs(sl - ll) - Math.abs(su - lu)) / sm[i]! * 100;
    }
    // 0 rising at or above zero, 1 falling at or above, 2 rising below, 3 falling below.
    const states = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const rising = i > 0 && v[i]! > v[i - 1]!;
      states[i] = v[i]! >= 0 ? (rising ? 0 : 1) : rising ? 2 : 3;
    }
    c.colors('bbtrend', states);
    c.set('bbtrend', v);
  },
});
`;export{n as default};
