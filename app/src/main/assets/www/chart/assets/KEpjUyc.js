const n=`// Advance/Decline Ratio (Bars) (adrbars). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_adr_bars.
import { indicator, band, int, line, rgb } from '../../sdk';
import { rollingSum } from './_lib';

export default indicator({
  id: 'adrbars', name: 'Advance/Decline Ratio (Bars)', short: 'ADR_B', precision: 2,
  inputs: {
    length: int('Length', 9, { max: 5000 }),
  },
  plots: {
    adr: line('ADR_B', rgb(0x2962ff)),
  },
  bands: {
    equality: band('Equality Line', 1, rgb(0x787b86)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_adr_bars.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    const len = c.i('length');
    const up = new Float64Array(n);
    for (let i = 0; i < n; i++) up[i] = d.c[i]! - d.o[i]! >= 0 ? 1 : 0;
    const ups = rollingSum(up, len);
    // Up bars over down bars; the up count alone when there is no down bar.
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const down = len - ups[i]!;
      out[i] = down === 0 ? ups[i]! : ups[i]! / down;
    }
    c.set('adr', out);
  },
});
`;export{n as default};
