const e=`// Pivot Points Standard (pivots). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_pivots.
import { indicator, bool, choice, int, line, rgb, stepBr } from '../../sdk';
import { periodMs, pivotPeriod } from '../../util';
import { pivotSeries } from '../plain/_lib';

export default indicator({
  id: 'pivots', name: 'Pivot Points Standard', short: 'Pivots', overlay: true, calculation: false, special: 'pivots',
  inputs: {
    type: choice('Type', ['Traditional', 'Fibonacci', 'Woodie', 'Classic', 'DM', 'Camarilla'], 'Traditional'),
    timeframe: choice('Pivots Timeframe', ['Auto', 'Daily', 'Weekly', 'Monthly', 'Quarterly', 'Yearly', 'Biyearly', 'Triyearly', 'Quinquennially', 'Decennially'], 'Auto'),
    back: int('Number of Pivots Back', 15, { max: 5000, legend: false }),
    dailyBased: bool('Use Daily-based Values', true, { tip: 'Pivots are worked out from the chart\\'s own bars, so this option cannot change the result.', unavailable: true }),
    showLabels: bool('Show Labels', true),
    showPrices: bool('Show Prices', true),
    labelsPos: choice('Labels Position', ['Left', 'Right'], 'Left', { legend: false }),
    lineWidth: int('Line Width', 1, { max: 100, legend: false }),
  },
  plots: {
    p: stepBr('P', rgb(0xfb8c00), { legend: false, chip: false }),
    r1: stepBr('R1', rgb(0xfb8c00), { legend: false, chip: false }),
    s1: stepBr('S1', rgb(0xfb8c00), { legend: false, chip: false }),
    r2: stepBr('R2', rgb(0xfb8c00), { legend: false, chip: false }),
    s2: stepBr('S2', rgb(0xfb8c00), { legend: false, chip: false }),
    r3: stepBr('R3', rgb(0xfb8c00), { legend: false, chip: false }),
    s3: stepBr('S3', rgb(0xfb8c00), { legend: false, chip: false }),
    r4: stepBr('R4', rgb(0xfb8c00), { legend: false, chip: false }),
    s4: stepBr('S4', rgb(0xfb8c00), { legend: false, chip: false }),
    r5: stepBr('R5', rgb(0xfb8c00), { legend: false, chip: false }),
    s5: stepBr('S5', rgb(0xfb8c00), { legend: false, chip: false }),
    period: line('Period', rgb(0x2962ff), { internal: true }),
    periodBars: line('Bars per period', rgb(0x2962ff), { internal: true }),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_pivots.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    const kind = c.e('type');
    const period = pivotPeriod(c.e('timeframe'), c.tf);
    const back = c.i('back');
    const out = pivotSeries(d, kind, period, back);
    // Bars a running period spans, to extend its lines to the period end.
    const perBars = c.tf > 0 ? Math.ceil(periodMs(period) / c.tf) : 1;
    out[12] = new Float64Array(n).fill(perBars);
    for (let k = 0; k < 13; k++) c.set(k, out[k]!);
  },
});
`;export{e as default};
