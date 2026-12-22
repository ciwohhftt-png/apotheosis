const n=`// Relative Volatility Index (rvi). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_rvi.
import { indicator, band, fill, int, line, rgb, rgba, source } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'rvi', name: 'Relative Volatility Index', short: 'RVI', precision: 2,
  inputs: {
    length: int('Length', 10),
    source: source('Source', 'close'),
    emaLength: int('EMA Length', 14),
    offset: int('Offset', 0, { min: -500, max: 500, legend: false }),
  },
  plots: {
    rvi: line('RVI', rgb(0x7e57c2)),
  },
  bands: {
    upper: band('Upper Band', 80, rgb(0x787b86)),
    middle: band('Middle Band', 50, rgba(0x787b86, 50)),
    lower: band('Lower Band', 20, rgb(0x787b86)),
  },
  fills: {
    background: fill('Background', 'upper', 'lower', rgba(0x7e57c2, 10)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_rvi.
  calcRaw(c) {
    const src = c.src('source');
    const n = c.n;
    const sd = ta.stdev(src, c.i('length'));
    const ch = ta.change(src, 1);
    // The deviation on up bars (or down bars), 0 on the others.
    const side = (up: boolean) => {
      const out = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        if (Number.isNaN(ch[i]) || Number.isNaN(sd[i])) out[i] = NaN;
        else out[i] = (ch[i]! > 0) === up ? sd[i]! : 0;
      }
      return out;
    };
    const len = c.i('emaLength');
    const u = ta.ema(side(true), len);
    const l = ta.ema(side(false), len);
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) out[i] = u[i]! / (u[i]! + l[i]!) * 100;
    c.set('rvi', out);
    c.shift('rvi', c.s('offset'));
  },
});
`;export{n as default};
