const n=`// MACD Strategy (st_macd) as a strategy script: the MACD line minus its signal line crossing
// above zero buys, crossing below zero sells. Rules of studies/src/strategy/scripts.rs \`Macd\`.
import { band, columns, int, line, rgb, rgba, strategy } from '../../../sdk';
import * as ta from '../../../ta';

export default strategy({
  id: 'st_macd',
  name: 'MACD Strategy',
  inputs: {
    fastLength: int('fastLength', 12),
    slowlength: int('slowlength', 26),
    MACDLength: int('MACDLength', 9),
  },
  plots: {
    hist: columns('Histogram', [rgb(0x26a69a), rgb(0xff5252)], { place: 'pane2' }),
    macd: line('MACD', rgb(0x2962ff), { place: 'pane2' }),
    signal: line('Signal line', rgb(0xff6d00), { place: 'pane2' }),
  },
  bands: {
    zero: band('Zero', 0, rgba(0x787b86, 50), { place: 'pane2' }),
  },
  account: { capital: 1000, currency: 'USD', size: 0.1, sizeIn: 'lots', stack: 1, marginLong: 1, marginShort: 1 },
  calc(inputs, bars, out) {
    const n = bars.n;
    const fast = ta.ema(bars.c, Math.max(1, inputs.fastLength as number));
    const slow = ta.ema(bars.c, Math.max(1, inputs.slowlength as number));
    const macd = new Float64Array(n);
    for (let i = 0; i < n; i++) macd[i] = fast[i]! - slow[i]!;
    const signal = ta.ema(macd, Math.max(1, inputs.MACDLength as number));
    const delta = new Float64Array(n);
    for (let i = 0; i < n; i++) delta[i] = macd[i]! - signal[i]!;
    const side = new Float64Array(n);
    for (let i = 0; i < n; i++) side[i] = delta[i]! >= 0 ? 0 : 1;
    out.hist = delta;
    out.color('hist', side);
    out.macd = macd;
    out.signal = signal;
    return { delta };
  },
  onCandle(inputs, c, me) {
    if (c.crossUp('delta', 0)) me.buy('MacdLE');
    if (c.crossDown('delta', 0)) me.sell('MacdSE');
  },
});
`;export{n as default};
