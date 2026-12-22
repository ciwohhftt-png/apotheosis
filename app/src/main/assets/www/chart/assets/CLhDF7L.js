const n=`// MovingAvg Cross (st_macross) as a strategy script: the close \`confirmBars\` candles in a row above
// its SMA buys on the candle the count reaches it, below it sells. Rules of scripts.rs \`MaCross\`.
import { int, line, rgb, strategy } from '../../../sdk';
import * as ta from '../../../ta';

export default strategy({
  id: 'st_macross',
  name: 'MovingAvg Cross',
  inputs: {
    length: int('length', 9),
    confirmBars: int('confirmBars', 1),
  },
  plots: {
    ma: line('MA', rgb(0x2962ff)),
  },
  account: { capital: 1000, currency: 'USD', size: 0.1, sizeIn: 'lots', stack: 1, marginLong: 1, marginShort: 1 },
  calc(inputs, bars, out) {
    const n = bars.n;
    const c = bars.c;
    const ma = ta.sma(c, Math.max(1, inputs.length as number));
    out.ma = ma;
    const above = new Float64Array(n);
    const below = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      above[i] = c[i]! > ma[i]! ? (i > 0 ? above[i - 1]! : 0) + 1 : 0;
      below[i] = c[i]! < ma[i]! ? (i > 0 ? below[i - 1]! : 0) + 1 : 0;
    }
    return { above, below };
  },
  onCandle(inputs, c, me) {
    const confirm = Math.max(1, inputs.confirmBars as number);
    if (c.at('above') === confirm) me.buy('MACrossLE');
    if (c.at('below') === confirm) me.sell('MACrossSE');
  },
});
`;export{n as default};
