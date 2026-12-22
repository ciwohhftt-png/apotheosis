const n=`// Auto Key Levels (autokeylevels). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/keylevels.rs calc_key_levels.
import { indicator, bool, choice, color, int, line, obj, on, rgb, rgba } from '../../sdk';
import { powi } from '../../num';
import * as ta from '../../ta';
import { priceDecimals } from '../../util';
import { drawKeyLevels } from '../../fns/_keylevels';

export default indicator({
  id: 'autokeylevels', name: 'Auto Key Levels', overlay: true, calculation: false,
  inputs: {
    dOn: bool('D', true, { group: 'Current', inline: 'd' }),
    dColor: color('', rgb(0xfb8c00), { group: 'Current', inline: 'd', when: on('dOn') }),
    dPoc: bool('POC', true, { group: 'Current', inline: 'd', when: on('dOn') }),
    dVal: bool('VAL', true, { group: 'Current', inline: 'd', when: on('dOn') }),
    dVah: bool('VAH', true, { group: 'Current', inline: 'd', when: on('dOn') }),
    dOhlc: bool('OHLC', false, { group: 'Current', inline: 'd', when: on('dOn') }),
    wOn: bool('W', true, { group: 'Current', inline: 'w' }),
    wColor: color('', rgb(0x1e53e5), { group: 'Current', inline: 'w', when: on('wOn') }),
    wPoc: bool('POC', true, { group: 'Current', inline: 'w', when: on('wOn') }),
    wVal: bool('VAL', true, { group: 'Current', inline: 'w', when: on('wOn') }),
    wVah: bool('VAH', true, { group: 'Current', inline: 'w', when: on('wOn') }),
    wOhlc: bool('OHLC', false, { group: 'Current', inline: 'w', when: on('wOn') }),
    mOn: bool('M', false, { group: 'Current', inline: 'm' }),
    mColor: color('', rgb(0x8e24aa), { group: 'Current', inline: 'm', when: on('mOn') }),
    mPoc: bool('POC', false, { group: 'Current', inline: 'm', when: on('mOn') }),
    mVal: bool('VAL', false, { group: 'Current', inline: 'm', when: on('mOn') }),
    mVah: bool('VAH', false, { group: 'Current', inline: 'm', when: on('mOn') }),
    mOhlc: bool('OHLC', false, { group: 'Current', inline: 'm', when: on('mOn') }),
    pdOn: bool('Prev D', false, { group: 'Previous', inline: 'pd' }),
    pdColor: color('', rgb(0xef6c00), { group: 'Previous', inline: 'pd', when: on('pdOn') }),
    pdPoc: bool('POC', false, { group: 'Previous', inline: 'pd', when: on('pdOn') }),
    pdVal: bool('VAL', false, { group: 'Previous', inline: 'pd', when: on('pdOn') }),
    pdVah: bool('VAH', false, { group: 'Previous', inline: 'pd', when: on('pdOn') }),
    pdOhlc: bool('OHLC', false, { group: 'Previous', inline: 'pd', when: on('pdOn') }),
    pwOn: bool('Prev W', false, { group: 'Previous', inline: 'pw' }),
    pwColor: color('', rgb(0x143eb3), { group: 'Previous', inline: 'pw', when: on('pwOn') }),
    pwPoc: bool('POC', false, { group: 'Previous', inline: 'pw', when: on('pwOn') }),
    pwVal: bool('VAL', false, { group: 'Previous', inline: 'pw', when: on('pwOn') }),
    pwVah: bool('VAH', false, { group: 'Previous', inline: 'pw', when: on('pwOn') }),
    pwOhlc: bool('OHLC', false, { group: 'Previous', inline: 'pw', when: on('pwOn') }),
    pmOn: bool('Prev M', false, { group: 'Previous', inline: 'pm' }),
    pmColor: color('', rgb(0x6a1b9a), { group: 'Previous', inline: 'pm', when: on('pmOn') }),
    pmPoc: bool('POC', false, { group: 'Previous', inline: 'pm', when: on('pmOn') }),
    pmVal: bool('VAL', false, { group: 'Previous', inline: 'pm', when: on('pmOn') }),
    pmVah: bool('VAH', false, { group: 'Previous', inline: 'pm', when: on('pmOn') }),
    pmOhlc: bool('OHLC', false, { group: 'Previous', inline: 'pm', when: on('pmOn') }),
    cOn: bool('Custom', false, { group: 'Custom', inline: 'c' }),
    cColor: color('', rgb(0xfdd835), { group: 'Custom', inline: 'c', when: on('cOn') }),
    cPoc: bool('POC', false, { group: 'Custom', inline: 'c', when: on('cOn') }),
    cVal: bool('VAL', false, { group: 'Custom', inline: 'c', when: on('cOn') }),
    cVah: bool('VAH', false, { group: 'Custom', inline: 'c', when: on('cOn') }),
    cOhlc: bool('OHLC', false, { group: 'Custom', inline: 'c', when: on('cOn') }),
    anchor: choice('Anchor', ['Custom', 'Earnings', 'Split', 'Dividends'], 'Custom', { legendAlways: true, group: 'Custom', inline: 'anchor', when: on('cOn') }),
    count: int('', 1, { max: 1000, legendAlways: true, group: 'Custom', inline: 'anchor', when: on('cOn') }),
    unit: choice('', ['Day', 'Week', 'Month'], 'Day', { legendAlways: true, group: 'Custom', inline: 'anchor', when: on('cOn') }),
    start: choice('Levels start from', ['Period start', 'Current bar'], 'Period start', { group: 'Common', tip: 'Where the level lines start: at the start of their period, or at the current bar, running to the right.' }),
  },
  plots: {
    objects: line('', rgba(0x000000, 0), { internal: true }),
  },
  objects: {
    lines: obj('Lines', 'lines'),
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/keylevels.rs calc_key_levels.
  calcRaw(c) {
    const d = c.d;
    c.set('objects', ta.nan(c.n));
    // The chart's own bars stand in for the lower-timeframe ones (the worker draws from
    // those: fns/key_levels.ts), so the study also draws before they arrive.
    drawKeyLevels(c.draw, d.t, d, c.inp, powi(10, -priceDecimals(d)));
  },
});
`;export{n as default};
