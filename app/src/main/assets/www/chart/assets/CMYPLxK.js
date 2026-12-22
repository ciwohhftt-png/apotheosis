const n=`// Stochastic Momentum Index (smi). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_smi.
import { indicator, band, int, line, rgb } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'smi', name: 'Stochastic Momentum Index', short: 'SMI', precision: 2,
  inputs: {
    lengthK: int('%K Length', 10),
    lengthD: int('%D Length', 3),
    lengthEma: int('EMA Length', 3),
  },
  plots: {
    smi: line('SMI', rgb(0x2962ff)),
    ema: line('SMI-based EMA', rgb(0xff6d00)),
  },
  bands: {
    overbought: band('Overbought Line', 40, rgb(0x787b86)),
    oversold: band('Oversold Line', -40, rgb(0x787b86)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_smi.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    const lk = c.i('lengthK');
    const ld = c.i('lengthD');
    const le = c.i('lengthEma');
    const hh = ta.highest(d.h, lk);
    const ll = ta.lowest(d.l, lk);
    const range = new Float64Array(n);
    const rel = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      range[i] = hh[i]! - ll[i]!;
      rel[i] = d.c[i]! - (hh[i]! + ll[i]!) / 2;
    }
    const a = ta.ema(ta.ema(rel, ld), ld);
    const b = ta.ema(ta.ema(range, ld), ld);
    const smi = new Float64Array(n);
    for (let i = 0; i < n; i++) smi[i] = b[i] !== 0 ? (200 * a[i]!) / b[i]! : NaN;
    c.set('ema', ta.ema(smi, le));
    c.set('smi', smi);
  },
});
`;export{n as default};
