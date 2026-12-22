const n=`// Volty Expan Close Strategy (st_volty) as a strategy script: stop orders at the close plus and
// minus \`numATRs\` times the SMA of the true range over \`length\` candles. Rules of scripts.rs \`Volty\`.
import { float, int, line, rgb, strategy } from '../../../sdk';
import * as ta from '../../../ta';

export default strategy({
  id: 'st_volty',
  name: 'Volty Expan Close Strategy',
  inputs: {
    length: int('length', 5),
    numATRs: float('numATRs', 0.75, { step: 0.05 }),
  },
  plots: {
    upper: line('Upper', rgb(0x089981)),
    lower: line('Lower', rgb(0xf23645)),
  },
  account: { capital: 1000, currency: 'USD', size: 0.1, sizeIn: 'lots', stack: 1, marginLong: 1, marginShort: 1 },
  calc(inputs, bars, out) {
    const avg = ta.sma(ta.tr(bars), Math.max(1, inputs.length as number));
    const k = inputs.numATRs as number;
    const reach = new Float64Array(bars.n);
    for (let i = 0; i < bars.n; i++) reach[i] = avg[i]! * k;
    // The two stop orders' levels, each set at a close for the candle after it.
    const len = Math.max(1, inputs.length as number);
    const upper = ta.nan(bars.n);
    const lower = ta.nan(bars.n);
    for (let i = len + 1; i < bars.n; i++) {
      upper[i] = bars.c[i - 1]! + reach[i - 1]!;
      lower[i] = bars.c[i - 1]! - reach[i - 1]!;
    }
    out.upper = upper;
    out.lower = lower;
    return { reach };
  },
  onCandle(inputs, c, me) {
    if (c.i < Math.max(1, inputs.length as number)) return;
    const close = c.c(0);
    const reach = c.at('reach');
    me.buy('VltClsLE', { stop: close + reach });
    me.sell('VltClsSE', { stop: close - reach });
  },
});
`;export{n as default};
