const n=`// RSI Strategy (st_rsi) as a strategy script: the RSI of the close crossing up through \`overSold\`
// buys, crossing down through \`overBought\` sells. Rules of scripts.rs \`Rsi\`.
import { int, line, rgb, strategy } from '../../../sdk';
import * as ta from '../../../ta';

export default strategy({
  id: 'st_rsi',
  name: 'RSI Strategy',
  inputs: {
    length: int('length', 14),
    overSold: int('overSold', 30),
    overBought: int('overBought', 70),
  },
  plots: {
    rsi: line('RSI', rgb(0x2962ff), { place: 'pane2' }),
    upper: line('Upper Band', rgb(0x787b86), { place: 'pane2', style: 'dashed', legend: false }),
    lower: line('Lower Band', rgb(0x787b86), { place: 'pane2', style: 'dashed', legend: false }),
  },
  account: { capital: 1000, currency: 'USD', size: 0.1, sizeIn: 'lots', stack: 1, marginLong: 1, marginShort: 1 },
  calc(inputs, bars, out) {
    out.rsi = ta.rsi(bars.c, Math.max(1, inputs.length as number));
    out.upper = inputs.overBought as number;
    out.lower = inputs.overSold as number;
  },
  onCandle(inputs, c, me) {
    if (!Number.isFinite(c.at('rsi'))) return;
    if (c.crossUp('rsi', inputs.overSold as number)) me.buy('RsiLE');
    if (c.crossDown('rsi', inputs.overBought as number)) me.sell('RsiSE');
  },
});
`;export{n as default};
