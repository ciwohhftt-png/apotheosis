const n=`// Fisher Transform (fisher). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_fisher.
import { indicator, band, int, line, rgb } from '../../sdk';
import * as ta from '../../ta';
import { clamp, ln } from '../../num';

export default indicator({
  id: 'fisher', name: 'Fisher Transform', short: 'Fisher', precision: 2,
  inputs: {
    length: int('Length', 9),
  },
  plots: {
    fisher: line('Fisher', rgb(0x2962ff)),
    trigger: line('Trigger', rgb(0xff6d00)),
  },
  bands: {
    l1: band('1.5', 1.5, rgb(0xe91e63)),
    l2: band('0.75', 0.75, rgb(0x787b86)),
    l3: band('0', 0, rgb(0xe91e63)),
    l4: band('-0.75', -0.75, rgb(0x787b86)),
    l5: band('-1.5', -1.5, rgb(0xe91e63)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_fisher.
  calcRaw(c) {
    const hl2 = ta.source(c.d, 4);
    const len = c.i('length');
    const hh = ta.highest(hl2, len);
    const ll = ta.lowest(hl2, len);
    const n = c.n;
    const fish = ta.nan(n);
    const trig = ta.nan(n);
    let value = 0;
    let f1 = 0;
    for (let i = 0; i < n; i++) {
      if (Number.isNaN(hh[i]) || hh[i] === ll[i]) continue;
      const v = 0.66 * ((hl2[i]! - ll[i]!) / (hh[i]! - ll[i]!) - 0.5) + 0.67 * value;
      value = clamp(v, -0.999, 0.999);
      const prev = f1;
      f1 = 0.5 * ln((1 + value) / (1 - value)) + 0.5 * f1;
      fish[i] = f1;
      trig[i] = prev;
    }
    c.set('fisher', fish);
    c.set('trigger', trig);
  },
});
`;export{n as default};
