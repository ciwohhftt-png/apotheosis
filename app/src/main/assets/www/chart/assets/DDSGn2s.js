const n=`// Moving Average Convergence Divergence (macd). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_macd.
import { indicator, band, choice, columns, int, line, rgb, rgba, source } from '../../sdk';
import { histStates, macdOf } from './_lib';

export default indicator({
  id: 'macd', name: 'Moving Average Convergence Divergence', short: 'MACD',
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
    macd: line('MACD', rgb(0x2962ff)),
    signal: line('Signal line', rgb(0xff6d00)),
  },
  bands: {
    zero: band('Zero', 0, rgba(0x787b86, 50)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_macd.
  calcRaw(c) {
    const { macd, signal, hist } = macdOf(c.src('source'), c.i('fast'), c.i('slow'), c.i('signal'), c.e('oscType'), c.e('sigType'));
    c.colors('hist', histStates(hist));
    c.set('hist', hist);
    c.set('macd', macd);
    c.set('signal', signal);
  },
});
`;export{n as default};
