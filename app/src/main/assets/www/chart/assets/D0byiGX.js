const n=`// Moving Average Ribbon (maribbon). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_ma_ribbon.
import { indicator, bool, choice, int, line, on, rgb, source } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'maribbon', name: 'Moving Average Ribbon', short: 'MA Ribbon', overlay: true,
  inputs: {
    show1: bool('MA #1', true, { inline: 'MA #1' }),
    type1: choice('', ['SMA', 'EMA', 'SMMA (RMA)', 'WMA', 'VWMA'], 'SMA', { inline: 'MA #1', when: on('show1') }),
    src1: source('', 'close', { inline: 'MA #1', when: on('show1') }),
    len1: int('', 20, { max: 5000, inline: 'MA #1', when: on('show1') }),
    show2: bool('MA #2', true, { inline: 'MA #2' }),
    type2: choice('', ['SMA', 'EMA', 'SMMA (RMA)', 'WMA', 'VWMA'], 'SMA', { inline: 'MA #2', when: on('show2') }),
    src2: source('', 'close', { inline: 'MA #2', when: on('show2') }),
    len2: int('', 50, { max: 5000, inline: 'MA #2', when: on('show2') }),
    show3: bool('MA #3', true, { inline: 'MA #3' }),
    type3: choice('', ['SMA', 'EMA', 'SMMA (RMA)', 'WMA', 'VWMA'], 'SMA', { inline: 'MA #3', when: on('show3') }),
    src3: source('', 'close', { inline: 'MA #3', when: on('show3') }),
    len3: int('', 100, { max: 5000, inline: 'MA #3', when: on('show3') }),
    show4: bool('MA #4', true, { inline: 'MA #4' }),
    type4: choice('', ['SMA', 'EMA', 'SMMA (RMA)', 'WMA', 'VWMA'], 'SMA', { inline: 'MA #4', when: on('show4') }),
    src4: source('', 'close', { inline: 'MA #4', when: on('show4') }),
    len4: int('', 200, { max: 5000, inline: 'MA #4', when: on('show4') }),
  },
  plots: {
    ma1: line('MA #1', rgb(0xf6c309), { when: on('show1') }),
    ma2: line('MA #2', rgb(0xfb9800), { when: on('show2') }),
    ma3: line('MA #3', rgb(0xfb6500), { when: on('show3') }),
    ma4: line('MA #4', rgb(0xf60c0c), { when: on('show4') }),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_ma_ribbon.
  calcRaw(c) {
    for (let k = 1; k <= 4; k++) {
      if (!c.b('show' + k)) {
        c.set('ma' + k, ta.nan(c.n));
        continue;
      }
      const src = c.src('src' + k);
      const s = ta.ma(c.e('type' + k), src, c.d.v, c.i('len' + k));
      c.set('ma' + k, s);
    }
  },
});
`;export{n as default};
