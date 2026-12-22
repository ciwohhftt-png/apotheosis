const n=`// Woodies CCI (woodiescci). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_woodies_cci.
import { indicator, band, histogram, int, line, rgb } from '../../sdk';
import { cciOf } from './_lib';

export default indicator({
  id: 'woodiescci', name: 'Woodies CCI', precision: 2,
  inputs: {
    turbo: int('CCI Turbo Length', 6, { min: 3, max: 14 }),
    cci: int('CCI 14 Length', 14, { min: 7, max: 20 }),
  },
  plots: {
    hist: histogram('CCI Turbo Histogram', [rgb(0x009688), rgb(0xf44336)], { colorNames: ['Color 0', 'Color 1'] }),
    turbo: line('CCI Turbo', rgb(0x009688)),
    cci: line('CCI 14', rgb(0xf44336)),
  },
  bands: {
    zero: band('Zero Line', 0, rgb(0x787b86), { style: 'solid' }),
    hundred: band('Hundred Line', 100, rgb(0x787b86)),
    minus: band('Minus Line', -100, rgb(0x787b86)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_woodies_cci.
  calcRaw(c) {
    const src = c.d.c;
    const turbo = cciOf(src, c.i('turbo'));
    const cci = cciOf(src, c.i('cci'));
    const n = c.n;
    // The 5 previous bars all above zero (up) or all below.
    const run = (i: number, up: boolean) => {
      if (i < 5) return false;
      for (let k = 1; k <= 5; k++) if (!(up ? cci[i - k]! > 0 : cci[i - k]! < 0)) return false;
      return true;
    };
    const states = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      if (run(i, true)) states[i] = 0;
      else if (run(i, false) || cci[i]! >= 0 || Number.isNaN(cci[i])) states[i] = 1;
      else states[i] = 0;
    }
    c.colors('hist', states);
    c.set('hist', cci.slice());
    c.set('turbo', turbo);
    c.set('cci', cci);
  },
});
`;export{n as default};
