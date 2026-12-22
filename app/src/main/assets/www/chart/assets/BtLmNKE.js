const n=`// Chop Zone (chopzone). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_chop_zone.
import { indicator, columns, rgb } from '../../sdk';
import * as ta from '../../ta';
import { acos, roundAway } from '../../num';

export default indicator({
  id: 'chopzone', name: 'Chop Zone', precision: 0,
  plots: {
    chop: columns('Chop Zone', [rgb(0x26c6da), rgb(0x43a047), rgb(0xa5d6a7), rgb(0x009688), rgb(0xd50000), rgb(0xe91e63), rgb(0xff6d00), rgb(0xffb74d), rgb(0xfdd835)], { colorNames: ['Color 0', 'Color 1', 'Color 2', 'Color 3', 'Color 4', 'Color 5', 'Color 6', 'Color 7', 'Color 8'] }),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_chop_zone.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    const hh = ta.highest(d.h, 30);
    const ll = ta.lowest(d.l, 30);
    const ema = ta.ema(d.c, 34);
    // The angle of the 34 EMA, scaled by the 30-bar range, in nine buckets (steep up to
    // steep down; flat or unknown is 8).
    const states = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      if (i === 0) {
        states[i] = 8;
        continue;
      }
      const avg = (d.h[i]! + d.l[i]! + d.c[i]!) / 3;
      const span = 25 / (hh[i]! - ll[i]!) * ll[i]!;
      const y2 = (ema[i - 1]! - ema[i]!) / avg * span;
      const hyp = Math.sqrt(1 + y2 * y2);
      const a1 = roundAway(180 * acos(1 / hyp) / Math.PI);
      const a = y2 > 0 ? -a1 : a1;
      let s = 8;
      if (!Number.isFinite(a)) s = 8;
      else if (a >= 5) s = 0;
      else if (a >= 3.57) s = 1;
      else if (a >= 2.14) s = 2;
      else if (a >= 0.71) s = 3;
      else if (a <= -5) s = 4;
      else if (a <= -3.57) s = 5;
      else if (a <= -2.14) s = 6;
      else if (a <= -0.71) s = 7;
      states[i] = s;
    }
    c.colors('chop', states);
    c.set('chop', new Float64Array(n).fill(1));
  },
});
`;export{n as default};
