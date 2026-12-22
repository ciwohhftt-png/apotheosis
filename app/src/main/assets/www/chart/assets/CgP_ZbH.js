const n=`// InSide Bar Strategy (st_insidebar) as a strategy script: a candle inside the previous one (lower
// high, higher low) buys when green and sells when red. Rules of scripts.rs \`BarPattern\`.
import { strategy } from '../../../sdk';

export default strategy({
  id: 'st_insidebar',
  name: 'InSide Bar Strategy',
  account: { capital: 1000, currency: 'USD', size: 0.1, sizeIn: 'lots', stack: 1, marginLong: 1, marginShort: 1 },
  onCandle(inputs, c, me) {
    if (!(c.h(0) < c.h(1) && c.l(0) > c.l(1))) return;
    if (c.c(0) > c.o(0)) me.buy('InsBarLE');
    if (c.c(0) < c.o(0)) me.sell('InsBarSE');
  },
});
`;export{n as default};
