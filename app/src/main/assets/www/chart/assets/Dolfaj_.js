const n=`// Aroon Oscillator (aroonosc). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_aroon_osc.
import { indicator, band, int, line, rgb, rgba } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'aroonosc', name: 'Aroon Oscillator', short: 'Aroon Osc', precision: 2,
  inputs: {
    length: int('Length', 14),
  },
  plots: {
    osc: line('Aroon Oscillator', rgb(0x2962ff)),
  },
  bands: {
    upper: band('Upper Band', 90, rgb(0x787b86)),
    middle: band('Middle Band', 0, rgba(0x787b86, 50)),
    lower: band('Lower Band', -90, rgb(0x787b86)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_aroon_osc.
  calcRaw(c) {
    const len = c.i('length');
    const hb = ta.extremeBars(c.d.h, len + 1, true);
    const lb = ta.extremeBars(c.d.l, len + 1, false);
    for (let i = 0; i < hb.length; i++) hb[i] = 100 * (hb[i]! + len) / len - 100 * (lb[i]! + len) / len;
    c.set('osc', hb);
  },
});
`;export{n as default};
