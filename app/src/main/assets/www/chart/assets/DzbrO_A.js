const n=`// True Strength Index (tsi). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_tsi.
import { indicator, band, int, line, rgb } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'tsi', name: 'True Strength Index', short: 'TSI', precision: 2,
  inputs: {
    long: int('Long Length', 25),
    short: int('Short Length', 13),
    signal: int('Signal Length', 13),
  },
  plots: {
    tsi: line('True Strength Index', rgb(0x2962ff)),
    signal: line('Signal', rgb(0xe91e63)),
  },
  bands: {
    zero: band('Zero', 0, rgb(0x787b86)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_tsi.
  calcRaw(c) {
    const pc = ta.change(c.d.c, 1);
    const apc = pc.map(Math.abs);
    const l = c.i('long');
    const s = c.i('short');
    const a = ta.ema(ta.ema(pc, l), s);
    const b = ta.ema(ta.ema(apc, l), s);
    const n = c.n;
    const t = new Float64Array(n);
    for (let i = 0; i < n; i++) t[i] = (100 * a[i]!) / b[i]!;
    c.set('signal', ta.ema(t, c.i('signal')));
    c.set('tsi', t);
  },
});
`;export{n as default};
