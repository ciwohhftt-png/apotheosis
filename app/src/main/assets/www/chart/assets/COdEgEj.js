const n=`// Volume Weighted Average Price (vwap). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_vwap.
import { indicator, bool, choice, fill, float, int, line, on, rgb, rgba, source } from '../../sdk';
import * as ta from '../../ta';
import { DAY } from '../../util';
import { shiftAll, vwapOf } from '../plain/_lib';

export default indicator({
  id: 'vwap', name: 'Volume Weighted Average Price', short: 'VWAP', overlay: true,
  inputs: {
    hideOnDaily: bool('Hide VWAP on 1D or Above', false, { group: 'VWAP Settings' }),
    anchor: choice('Anchor Period', ['Session', 'Week', 'Month', 'Quarter', 'Year', 'Decade', 'Century', 'Earnings', 'Dividends', 'Splits'], 'Session', { group: 'VWAP Settings' }),
    source: source('Source', 'hlc3', { legend: false, group: 'VWAP Settings' }),
    offset: int('Offset', 0, { min: -500, max: 500, legend: false, group: 'VWAP Settings' }),
    bandsMode: choice('Bands Calculation Mode', ['Standard Deviation', 'Percentage'], 'Standard Deviation', { legend: false, group: 'Bands Settings', tip: 'Determines the units used to calculate the distance of the bands. When \\'Percentage\\' is selected, a multiplier of 1 means 1%.' }),
    showBand1: bool('Bands Multiplier #1', true, { group: 'Bands Settings', inline: 'band1' }),
    mult1: float('', 1, { min: 0, max: 1000000, step: 0.5, legend: false, group: 'Bands Settings', inline: 'band1', when: on('showBand1') }),
    showBand2: bool('Bands Multiplier #2', false, { group: 'Bands Settings', inline: 'band2' }),
    mult2: float('', 2, { min: 0, max: 1000000, step: 0.5, legend: false, group: 'Bands Settings', inline: 'band2', when: on('showBand2') }),
    showBand3: bool('Bands Multiplier #3', false, { group: 'Bands Settings', inline: 'band3' }),
    mult3: float('', 3, { min: 0, max: 1000000, step: 0.5, legend: false, group: 'Bands Settings', inline: 'band3', when: on('showBand3') }),
  },
  plots: {
    vwap: line('VWAP', rgb(0x2962ff)),
    upper1: line('Upper Band #1', rgb(0x4caf50), { when: on('showBand1') }),
    lower1: line('Lower Band #1', rgb(0x4caf50), { when: on('showBand1') }),
    upper2: line('Upper Band #2', rgb(0x808000), { when: on('showBand2') }),
    lower2: line('Lower Band #2', rgb(0x808000), { when: on('showBand2') }),
    upper3: line('Upper Band #3', rgb(0x00897b), { when: on('showBand3') }),
    lower3: line('Lower Band #3', rgb(0x00897b), { when: on('showBand3') }),
  },
  fills: {
    fill1: fill('Bands Fill #1', 'upper1', 'lower1', rgba(0x4caf50, 5), { when: on('showBand1') }),
    fill2: fill('Bands Fill #2', 'upper2', 'lower2', rgba(0x808000, 5), { when: on('showBand2') }),
    fill3: fill('Bands Fill #3', 'upper3', 'lower3', rgba(0x00897b, 5), { when: on('showBand3') }),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_vwap.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    for (let k = 0; k < 7; k++) c.set(k, ta.nan(n));
    if (c.b('hideOnDaily') && c.tf >= DAY) return;
    // Session .. Century: a periodKey code; earnings, dividends and splits never happen on a
    // crypto pair: one anchor at the first bar.
    const e = c.e('anchor');
    const period = e <= 6 ? e : -1;
    const src = c.src('source');
    const pct = c.e('bandsMode') === 1;
    const show = [c.b('showBand1'), c.b('showBand2'), c.b('showBand3')];
    const mult = [c.f('mult1'), c.f('mult2'), c.f('mult3')];
    const { vwap, upper, lower } = vwapOf(d, src, period, mult, show, pct);
    c.set('vwap', vwap);
    c.set('upper1', upper[0]!);
    c.set('lower1', lower[0]!);
    c.set('upper2', upper[1]!);
    c.set('lower2', lower[1]!);
    c.set('upper3', upper[2]!);
    c.set('lower3', lower[2]!);
    shiftAll(c, c.s('offset'));
  },
});
`;export{n as default};
