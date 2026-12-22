const t=`// Price Channel Strategy (st_pch) as a strategy script: stop orders at the highest high and the
// lowest low of the last \`length\` candles. Rules of scripts.rs \`Channel\` (no tick beyond).
import { int, line, rgb, strategy } from '../../../sdk';
import * as ta from '../../../ta';

export default strategy({
  id: 'st_pch',
  name: 'Price Channel Strategy',
  inputs: {
    length: int('length', 20),
  },
  plots: {
    upper: line('Upper', rgb(0x2962ff)),
    lower: line('Lower', rgb(0x2962ff)),
  },
  account: { capital: 1000, currency: 'USD', size: 0.1, sizeIn: 'lots', stack: 1, marginLong: 1, marginShort: 1 },
  calc(inputs, bars, out) {
    const len = Math.max(1, inputs.length as number);
    const top = ta.highest(bars.h, len);
    const bottom = ta.lowest(bars.l, len);
    out.upper = top;
    out.lower = bottom;
    return { top, bottom };
  },
  onCandle(inputs, c, me) {
    // Once \`length\` candles are behind (the close \`length\` candles ago exists).
    if (c.i < Math.max(1, inputs.length as number)) return;
    const t = 0 * c.tick;
    me.buy('PChLE', { stop: c.at('top') + t });
    me.sell('PChSE', { stop: c.at('bottom') - t });
  },
});
`;export{t as default};
