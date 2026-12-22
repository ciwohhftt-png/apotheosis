const n=`// Stochastic Slow Strategy (st_stoch) as a strategy script: %K (the stochastic smoothed over 3)
// crossing over %D (its own SMA 3) under \`OverSold\` buys, crossing under it above \`OverBought\` sells.
// Rules of scripts.rs \`StochSlow\`.
import { int, line, rgb, strategy } from '../../../sdk';
import * as ta from '../../../ta';

export default strategy({
  id: 'st_stoch',
  name: 'Stochastic Slow Strategy',
  inputs: {
    length: int('length', 14),
    OverBought: int('OverBought', 80),
    OverSold: int('OverSold', 20),
  },
  plots: {
    k: line('%K', rgb(0x2962ff), { place: 'pane2' }),
    d: line('%D', rgb(0xff6d00), { place: 'pane2' }),
    upper: line('Upper Band', rgb(0x787b86), { place: 'pane2', style: 'dashed', legend: false }),
    lower: line('Lower Band', rgb(0x787b86), { place: 'pane2', style: 'dashed', legend: false }),
  },
  account: { capital: 1000, currency: 'USD', size: 0.1, sizeIn: 'lots', stack: 1, marginLong: 1, marginShort: 1 },
  calc(inputs, bars, out) {
    const k = ta.sma(ta.stoch(bars.c, bars.h, bars.l, Math.max(1, inputs.length as number)), 3);
    out.k = k;
    out.d = ta.sma(k, 3);
    out.upper = inputs.OverBought as number;
    out.lower = inputs.OverSold as number;
  },
  onCandle(inputs, c, me) {
    const k = c.at('k');
    const d = c.at('d');
    if (!Number.isFinite(k) || !Number.isFinite(d)) return;
    if (c.crossUp('k', 'd') && k < (inputs.OverSold as number)) me.buy('StochLE');
    if (c.crossDown('k', 'd') && k > (inputs.OverBought as number)) me.sell('StochSE');
  },
});
`;export{n as default};
