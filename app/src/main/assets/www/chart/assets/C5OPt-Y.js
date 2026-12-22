const t=`// Average True Range (atr). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_atr.
import { indicator, choice, int, line, rgb } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'atr', name: 'Average True Range', short: 'ATR',
  inputs: {
    length: int('Length', 14, { max: 5000 }),
    smoothing: choice('Smoothing', ['RMA', 'SMA', 'EMA', 'WMA'], 'RMA'),
  },
  plots: {
    atr: line('ATR', rgb(0xb71c1c)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_atr.
  calcRaw(c) {
    const tr = ta.tr(c.d);
    const len = c.i('length');
    const kind = c.e('smoothing');
    c.set('atr', kind === 1 ? ta.sma(tr, len) : kind === 2 ? ta.ema(tr, len) : kind === 3 ? ta.wma(tr, len) : ta.rma(tr, len));
  },
});
`;export{t as default};
