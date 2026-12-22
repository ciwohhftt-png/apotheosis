const n=`// Rob Booker - Reversal (rbreversal). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/indb.rs calc_reversal.
import { indicator, float, int, line, obj, rgba, LBL_ARROW_DOWN, LBL_ARROW_UP, YL_ABOVE, YL_BELOW } from '../../sdk';
import * as ta from '../../ta';

const MARK_TEXT = rgba(0x131722, 50);

export default indicator({
  id: 'rbreversal', name: 'Rob Booker - Reversal', short: 'RB_Rev', overlay: true, calculation: false,
  inputs: {
    fast: int('Fast MA Period', 12),
    slow: int('Slow MA Period', 26),
    kPeriod: int('KPeriod', 70),
    slowing: int('Slowing', 10),
    upper: float('Stochastic Upper', 70, { min: 0, max: 100 }),
    lower: float('Stochastic Lower', 30, { min: 0, max: 100 }),
  },
  plots: {
    objects: line('', rgba(0x000000, 0), { internal: true }),
  },
  objects: {
    buy: obj('Buy Marks', 'labels', { color: rgba(0x131722, 50) }),
    sell: obj('Sell Marks', 'labels', { color: rgba(0x131722, 50) }),
  },
  ready: true,
  // Ported from studies/src/indb.rs calc_reversal.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    c.set(0, ta.nan(n));
    const f = ta.ema(d.c, c.i('fast'));
    const s = ta.ema(d.c, c.i('slow'));
    const macd = new Float64Array(n);
    for (let i = 0; i < n; i++) macd[i] = f[i]! - s[i]!;
    const k = ta.sma(ta.stoch(d.c, d.h, d.l, c.i('kPeriod')), c.i('slowing'));
    const upper = c.f('upper');
    const lower = c.f('lower');
    const buys = [];
    const sells = [];
    for (let i = 1; i < n; i++) {
      if (!Number.isFinite(macd[i]! + macd[i - 1]! + k[i]!)) continue;
      if (macd[i - 1]! < 0 && macd[i]! >= 0 && k[i]! < lower) buys.push(i);
      if (macd[i - 1]! > 0 && macd[i]! <= 0 && k[i]! > upper) sells.push(i);
    }
    c.draw.group(0);
    for (const i of buys) {
      c.draw.label({ bar: i, price: d.l[i], yloc: YL_BELOW, style: LBL_ARROW_UP, color: rgba(0x089981, 50), text_color: MARK_TEXT });
    }
    c.draw.group(1);
    for (const i of sells) {
      c.draw.label({ bar: i, price: d.h[i], yloc: YL_ABOVE, style: LBL_ARROW_DOWN, color: rgba(0xf23645, 50), text_color: MARK_TEXT });
    }
  },
});
`;export{n as default};
