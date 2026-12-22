const n=`// Percentage Price Oscillator (ppo). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_ppo.
import { indicator, band, choice, columns, int, line, rgb, rgba, source } from '../../sdk';
import { percentOscillator } from './_lib';

export default indicator({
  id: 'ppo', name: 'Percentage Price Oscillator', short: 'PPO', format: 'percent', precision: 2,
  inputs: {
    source: source('Source', 'close'),
    fast: int('Fast length', 12),
    slow: int('Slow length', 26),
    signal: int('Signal length', 9, { max: 50 }),
    oscType: choice('Oscillator MA type', ['SMA', 'EMA'], 'EMA', { legend: false }),
    sigType: choice('Signal MA type', ['SMA', 'EMA'], 'EMA', { legend: false }),
  },
  plots: {
    hist: columns('Histogram', [rgb(0x26a69a), rgb(0xb2dfdb), rgb(0xffcdd2), rgb(0xff5252)], { colorNames: ['Color 0', 'Color 1', 'Color 2', 'Color 3'] }),
    ppo: line('PPO', rgb(0x2962ff)),
    signal: line('Signal line', rgb(0xff6d00)),
  },
  bands: {
    zero: band('Zero', 0, rgba(0x787b86, 50)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_ppo.
  calcRaw(c) {
    const src = c.src('source');
    percentOscillator(c, src, 1);
  },
});
`;export{n as default};
