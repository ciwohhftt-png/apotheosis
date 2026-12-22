const n=`// Chaikin Oscillator (chaikinosc). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_chaikin_osc.
import { indicator, band, int, line, rgb } from '../../sdk';
import * as ta from '../../ta';
import { accdistSeries } from './_lib';

export default indicator({
  id: 'chaikinosc', name: 'Chaikin Oscillator', short: 'Chaikin Osc', format: 'volume',
  inputs: {
    fast: int('Fast Length', 3),
    slow: int('Slow Length', 10),
  },
  plots: {
    osc: line('Chaikin Oscillator', rgb(0xec407a)),
  },
  bands: {
    zero: band('Zero', 0, rgb(0x787b86)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_chaikin_osc.
  calcRaw(c) {
    const ad = accdistSeries(c.d);
    const f = ta.ema(ad, c.i('fast'));
    const s = ta.ema(ad, c.i('slow'));
    const n = c.n;
    const osc = new Float64Array(n);
    for (let i = 0; i < n; i++) osc[i] = f[i]! - s[i]!;
    c.set('osc', osc);
  },
});
`;export{n as default};
