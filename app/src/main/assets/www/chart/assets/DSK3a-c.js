const s=`// MovingAvg2Line Cross (st_ma2cross) as a strategy script: the fast SMA of the close crossing over
// the slow one buys, crossing under it sells. Rules of scripts.rs \`Ma2Cross\`.
import { int, line, rgb, strategy } from '../../../sdk';
import * as ta from '../../../ta';

export default strategy({
  id: 'st_ma2cross',
  name: 'MovingAvg2Line Cross',
  inputs: {
    fastLength: int('fastLength', 9),
    slowLength: int('slowLength', 18),
  },
  plots: {
    fast: line('Fast MA', rgb(0x2962ff)),
    slow: line('Slow MA', rgb(0xff6d00)),
  },
  account: { capital: 1000, currency: 'USD', size: 0.1, sizeIn: 'lots', stack: 1, marginLong: 1, marginShort: 1 },
  calc(inputs, bars, out) {
    out.fast = ta.sma(bars.c, Math.max(1, inputs.fastLength as number));
    out.slow = ta.sma(bars.c, Math.max(1, inputs.slowLength as number));
  },
  onCandle(inputs, c, me) {
    if (c.crossUp('fast', 'slow')) me.buy('MA2CrossLE');
    if (c.crossDown('fast', 'slow')) me.sell('MA2CrossSE');
  },
});
`;export{s as default};
