const n=`// BarUpDn Strategy (st_barupdn) as a strategy script: a green candle that opens above the previous
// close buys, a red one that opens below it sells; losing "Max Intraday Loss(%)" of the session's
// starting equity closes everything until the next session. Rules of scripts.rs \`BarUpDn\`.
import { float, strategy } from '../../../sdk';

export default strategy({
  id: 'st_barupdn',
  name: 'BarUpDn Strategy',
  inputs: {
    maxIdLossPcnt: float('Max Intraday Loss(%)', 1),
  },
  account: { capital: 1000, currency: 'USD', size: 0.1, sizeIn: 'lots', stack: 1, marginLong: 1, marginShort: 1 },
  onStart(inputs, me) {
    me.dayLimits({ loss: inputs.maxIdLossPcnt as number, lossIn: 'percent' });
  },
  onCandle(inputs, c, me) {
    const o = c.o(0);
    const close = c.c(0);
    const prev = c.c(1);
    if (close > o && o > prev) me.buy('BarUp');
    if (close < o && o < prev) me.sell('BarDn');
  },
});
`;export{n as default};
