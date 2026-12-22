const t=`// ChannelBreakOutStrategy (st_chbrk) as a strategy script: stop orders one tick above the highest
// high and one tick under the lowest low of the last \`Length\` candles. Rules of scripts.rs
// \`Channel\` (one tick beyond).
import { int, line, rgb, strategy } from '../../../sdk';
import * as ta from '../../../ta';

export default strategy({
  id: 'st_chbrk',
  name: 'ChannelBreakOutStrategy',
  inputs: {
    length: int('Length', 5, { max: 1000 }),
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
    // Once \`Length\` candles are behind (the close \`Length\` candles ago exists).
    if (c.i < Math.max(1, inputs.length as number)) return;
    const t = 1 * c.tick;
    me.buy('ChBrkLE', { stop: c.at('top') + t });
    me.sell('ChBrkSE', { stop: c.at('bottom') - t });
  },
});
`;export{t as default};
