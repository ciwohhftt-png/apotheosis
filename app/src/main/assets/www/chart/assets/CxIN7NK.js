const n=`// Momentum Strategy (st_mom) as a strategy script: momentum over \`length\` candles and its one-candle
// change both above zero place a buy stop one tick above the high (both below zero: a sell stop one
// tick under the low); otherwise the order is cancelled. Rules of scripts.rs \`Momentum\`.
import { band, int, line, rgb, rgba, strategy } from '../../../sdk';
import * as ta from '../../../ta';

export default strategy({
  id: 'st_mom',
  name: 'Momentum Strategy',
  inputs: {
    length: int('length', 12),
  },
  plots: {
    mom: line('Mom', rgb(0x2962ff), { place: 'pane2' }),
  },
  bands: {
    zero: band('Zero', 0, rgba(0x787b86, 50), { place: 'pane2' }),
  },
  account: { capital: 1000, currency: 'USD', size: 0.1, sizeIn: 'lots', stack: 1, marginLong: 1, marginShort: 1 },
  calc(inputs, bars, out) {
    const mom = ta.change(bars.c, Math.max(1, inputs.length as number));
    out.mom = mom;
    return { mom, change: ta.change(mom, 1) };
  },
  onCandle(inputs, c, me) {
    const mom = c.at('mom');
    const change = c.at('change');
    const t = c.tick;
    if (mom > 0 && change > 0) me.buy('MomLE', { stop: c.h(0) + t });
    else me.cancel('MomLE');
    if (mom < 0 && change < 0) me.sell('MomSE', { stop: c.l(0) - t });
    else me.cancel('MomSE');
  },
});
`;export{n as default};
