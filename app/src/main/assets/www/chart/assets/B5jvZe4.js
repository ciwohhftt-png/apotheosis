const n=`// Consecutive Up/Down Strategy (st_consupdn) as a strategy script: \`consecutiveBarsUp\` higher
// closes in a row buy, \`consecutiveBarsDown\` lower closes in a row sell. Rules of scripts.rs
// \`ConsUpDn\`.
import { int, strategy } from '../../../sdk';

export default strategy({
  id: 'st_consupdn',
  name: 'Consecutive Up/Down Strategy',
  inputs: {
    consecutiveBarsUp: int('consecutiveBarsUp', 3),
    consecutiveBarsDown: int('consecutiveBarsDown', 3),
  },
  account: { capital: 1000, currency: 'USD', size: 0.1, sizeIn: 'lots', stack: 1, marginLong: 1, marginShort: 1 },
  calc(inputs, bars) {
    const n = bars.n;
    const c = bars.c;
    const ups = new Float64Array(n);
    const downs = new Float64Array(n);
    for (let i = 1; i < n; i++) {
      ups[i] = c[i]! > c[i - 1]! ? ups[i - 1]! + 1 : 0;
      downs[i] = c[i]! < c[i - 1]! ? downs[i - 1]! + 1 : 0;
    }
    return { ups, downs };
  },
  onCandle(inputs, c, me) {
    if (c.at('ups') >= (inputs.consecutiveBarsUp as number)) me.buy('ConsUpLE');
    // The reference's short entry carries the long entry's label.
    if (c.at('downs') >= (inputs.consecutiveBarsDown as number)) me.sell('ConsDnSE', { note: 'ConsUpLE' });
  },
});
`;export{n as default};
