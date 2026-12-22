const n=`// Greedy Strategy (st_greedy) as a strategy script: a gap over the previous high (under the
// previous low) places a buy (sell) stop at it; while in a position, each candle of the position's
// colour adds a stop order at its close; a take profit and a stop loss \`tp\` and \`sl\` ticks from the
// average price, one reducing the other, cancelled on a gap the other way; at most "Max Intraday
// Filled Orders" fills a session. Rules of scripts.rs \`Greedy\`.
import { int, strategy } from '../../../sdk';

export default strategy({
  id: 'st_greedy',
  name: 'Greedy Strategy',
  inputs: {
    tp: int('tp', 10),
    sl: int('sl', 10),
    maxidf: int('Max Intraday Filled Orders', 5),
  },
  account: { capital: 1000, currency: 'USD', size: 0.1, sizeIn: 'lots', stack: 100, marginLong: 1, marginShort: 1 },
  onStart(inputs, me) {
    me.dayLimits({ orders: Math.max(1, Math.max(1, inputs.maxidf as number)) });
  },
  onCandle(inputs, c, me) {
    const tp = inputs.tp as number;
    const sl = inputs.sl as number;
    const o = c.o(0);
    const close = c.c(0);
    const ph = c.h(1);
    const pl = c.l(1);
    const pos = me.position;
    const upGap = o > ph;
    const downGap = o < pl;
    const down = pos < 0 && o > close;
    const up = pos > 0 && o < close;
    if (upGap) me.buy('GapUp', { stop: ph });
    if (down) me.sell('Dn', { stop: close });
    if (downGap) me.sell('GapDn', { stop: pl });
    if (up) me.buy('Up', { stop: close });
    if (!upGap) me.cancel('GapUp');
    if (!downGap) me.cancel('GapDn');
    if (!up) me.cancel('Up');
    if (!down) me.cancel('Dn');
    const now = me.position;
    const qty = Math.abs(now);
    const dir = now < 0 ? -1 : 1;
    const avg = me.avgPrice;
    const t = c.tick;
    const target = avg + dir * tp * t;
    const stop = avg - dir * sl * t;
    const reversal = now > 0 ? downGap : now < 0 ? upGap : false;
    const side = now < 0 ? 'buy' : 'sell';
    if (!reversal && qty > 0) {
      me.place('TP', side, { size: qty, limit: target, group: 'TPSL', groupRule: 'reduce' });
      me.place('SL', side, { size: qty, stop, group: 'TPSL', groupRule: 'reduce' });
    }
    if (qty === 0 || reversal) {
      me.cancel('TP');
      me.cancel('SL');
    }
  },
});
`;export{n as default};
