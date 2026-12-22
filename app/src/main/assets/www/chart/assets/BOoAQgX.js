const e=`// RSI Divergence Indicator (rsidiv). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/indb.rs calc_rsi_divergence.
import { LOC_ABSOLUTE, SH_LABEL_DOWN, SH_LABEL_UP, SZ_AUTO } from '../../draw';
import { indicator, band, bool, fill, int, line, on, rgb, rgba, shape, source } from '../../sdk';
import * as ta from '../../ta';
import { isPivot, WHITE } from './_lib';

export default indicator({
  id: 'rsidiv', name: 'RSI Divergence Indicator', precision: 2,
  inputs: {
    len: int('RSI Period', 14),
    src: source('RSI Source', 'close'),
    lbR: int('Pivot Lookback Right', 5, { legend: false }),
    lbL: int('Pivot Lookback Left', 5, { legend: false }),
    rangeUpper: int('Max of Lookback Range', 60, { legend: false }),
    rangeLower: int('Min of Lookback Range', 5, { legend: false }),
    plotBull: bool('Plot Bullish', true),
    plotHiddenBull: bool('Plot Hidden Bullish', false),
    plotBear: bool('Plot Bearish', true),
    plotHiddenBear: bool('Plot Hidden Bearish', false),
  },
  plots: {
    rsi: line('RSI', rgb(0x2962ff), { width: 2 }),
    bull: line('Regular Bullish', [rgb(0x4caf50), rgba(0xffffff, 0)], { width: 2, colorNames: ['Color 0', 'Color 1'], chip: false }),
    bullLabel: shape('Regular Bullish Label', rgb(0x4caf50), { chip: false, shape: 'labelup', location: 'absolute' }),
    hbull: line('Hidden Bullish', [rgba(0x4caf50, 20), rgba(0xffffff, 0)], { width: 2, colorNames: ['Color 0', 'Color 1'], chip: false, when: on('plotHiddenBull') }),
    hbullLabel: shape('Hidden Bullish Label', rgb(0x4caf50), { chip: false, when: on('plotHiddenBull'), shape: 'labelup', location: 'absolute' }),
    bear: line('Regular Bearish', [rgb(0xf23645), rgba(0xffffff, 0)], { width: 2, colorNames: ['Color 0', 'Color 1'], chip: false }),
    bearLabel: shape('Regular Bearish Label', rgb(0xf23645), { chip: false, shape: 'labeldown', location: 'absolute' }),
    hbear: line('Hidden Bearish', [rgba(0xf23645, 20), rgba(0xffffff, 0)], { width: 2, colorNames: ['Color 0', 'Color 1'], chip: false, when: on('plotHiddenBear') }),
    hbearLabel: shape('Hidden Bearish Label', rgb(0xf23645), { chip: false, when: on('plotHiddenBear'), shape: 'labeldown', location: 'absolute' }),
  },
  bands: {
    middle: band('Middle Line', 50, rgb(0x787b86), { style: 'dotted' }),
    overbought: band('Overbought', 70, rgb(0x787b86), { style: 'dotted' }),
    oversold: band('Oversold', 30, rgb(0x787b86), { style: 'dotted' }),
  },
  fills: {
    background: fill('Background', 'overbought', 'oversold', rgba(0x2196f3, 10)),
  },
  ready: true,
  // Ported from studies/src/indb.rs calc_rsi_divergence.
  // RSI with pivot lows and highs of the RSI (lookback left / right). Regular bullish: RSI
  // higher low while price makes a lower low; hidden bullish: RSI lower low, price higher
  // low; regular bearish: RSI lower high, price higher high; hidden bearish: RSI higher
  // high, price lower high. The previous pivot must lie between Min and Max of Lookback
  // Range bars back. Lines join the pivots (only the diverging segment is colored) and
  // labels mark them.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    const osc = ta.rsi(c.src('src'), c.i('len'));
    const lbR = Math.max(c.s('lbR'), 0);
    const lbL = Math.max(c.s('lbL'), 0);
    const upper = Math.max(c.s('rangeUpper'), 0);
    const lower = Math.max(c.s('rangeLower'), 0);
    const pBull = c.b('plotBull');
    const pHbull = c.b('plotHiddenBull');
    const pBear = c.b('plotBear');
    const pHbear = c.b('plotHiddenBear');
    // Plots 1..8: bull, bull label, hidden bull, its label, then the same for bear.
    const out = [];
    const states = [];
    for (let k = 0; k < 8; k++) {
      out.push(ta.nan(n));
      states.push(new Uint8Array(n).fill(1));
    }
    // (lows, highs): the last pivot bar seen, as the bar it was confirmed on (-1: none).
    const last = [-1, -1];
    for (let i = lbR; i < n; i++) {
      const p = i - lbR;
      for (let side = 0; side < 2; side++) {
        const low = side === 0;
        if (!isPivot(osc, p, lbL, lbR, !low)) continue;
        const j = last[side]!;
        last[side] = i;
        const oNow = osc[p]!;
        if (j < 0) {
          out[side * 4]![i] = oNow;
          out[side * 4 + 2]![i] = oNow;
          continue;
        }
        // Bars since the previous pivot, as of the bar before this one.
        const bars = i - 1 - j;
        const inRange = lower <= bars && bars <= upper;
        const q = j - lbR;
        const oPrev = osc[q]!;
        const regular = low ? d.l[p]! < d.l[q]! && oNow > oPrev && inRange : d.h[p]! > d.h[q]! && oNow < oPrev && inRange;
        const hidden = low ? d.l[p]! > d.l[q]! && oNow < oPrev && inRange : d.h[p]! < d.h[q]! && oNow > oPrev && inRange;
        const regOn = low ? pBull : pBear;
        const hidOn = low ? pHbull : pHbear;
        // Lines at every pivot, colored where the divergence holds.
        out[side * 4]![i] = oNow;
        out[side * 4 + 2]![i] = oNow;
        if (regular && regOn) {
          states[side * 4]![i] = 0;
          out[side * 4 + 1]![i] = oNow;
        }
        if (hidden && hidOn) {
          states[side * 4 + 2]![i] = 0;
          out[side * 4 + 3]![i] = oNow;
        }
      }
    }
    c.set('rsi', osc);
    for (let k = 0; k < 8; k++) {
      c.set(k + 1, out[k]!);
      c.shift(k + 1, -lbR);
    }
    for (const k of [0, 2, 4, 6]) c.colors(k + 1, states[k]!);
    c.draw.shape(c.p('bullLabel'), SH_LABEL_UP, LOC_ABSOLUTE, SZ_AUTO, ' Bull ', WHITE);
    c.draw.shape(c.p('hbullLabel'), SH_LABEL_UP, LOC_ABSOLUTE, SZ_AUTO, ' H Bull ', WHITE);
    c.draw.shape(c.p('bearLabel'), SH_LABEL_DOWN, LOC_ABSOLUTE, SZ_AUTO, ' Bear ', WHITE);
    c.draw.shape(c.p('hbearLabel'), SH_LABEL_DOWN, LOC_ABSOLUTE, SZ_AUTO, ' H Bear ', WHITE);
  },
});
`;export{e as default};
