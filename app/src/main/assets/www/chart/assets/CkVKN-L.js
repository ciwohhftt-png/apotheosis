const e=`// Moving Average Exponential (ema). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_ema.
import { indicator, choice, eq, fill, float, int, line, ne, rgb, rgba, source } from '../../sdk';
import * as ta from '../../ta';
import { maWith } from './_lib';

export default indicator({
  id: 'ema', name: 'Moving Average Exponential', short: 'EMA', overlay: true,
  inputs: {
    length: int('Length', 9, { max: 5000 }),
    source: source('Source', 'close'),
    offset: int('Offset', 0, { min: -500, max: 500, legend: false }),
    maType: choice('Type', ['None', 'SMA', 'SMA + Bollinger Bands', 'EMA', 'SMMA (RMA)', 'WMA', 'VWMA'], 'None', { legend: false, group: 'Smoothing' }),
    maLength: int('Length', 14, { max: 5000, legend: false, group: 'Smoothing', when: ne('maType', 'None') }),
    bbMult: float('BB StdDev', 2, { min: 0.001, max: 50, step: 0.5, legend: false, group: 'Smoothing', tip: 'Only applies when \\'SMA + Bollinger Bands\\' is selected. Determines the distance between the SMA and the bands.', when: eq('maType', 'SMA + Bollinger Bands') }),
  },
  plots: {
    ma: line('EMA', rgb(0x2962ff)),
    smoothingMa: line('EMA-based MA', rgb(0xfdd835), { when: ne('maType', 'None') }),
    bbUpper: line('Upper Bollinger Band', rgb(0x4caf50), { when: eq('maType', 'SMA + Bollinger Bands') }),
    bbLower: line('Lower Bollinger Band', rgb(0x4caf50), { when: eq('maType', 'SMA + Bollinger Bands') }),
  },
  fills: {
    bbFill: fill('Bollinger Bands Background Fill', 'bbUpper', 'bbLower', rgba(0x4caf50, 10), { when: eq('maType', 'SMA + Bollinger Bands') }),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_ema.
  calcRaw(c) {
    maWith(c, ta.ema);
  },
});
`;export{e as default};
