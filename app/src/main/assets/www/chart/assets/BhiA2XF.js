const e=`// On Balance Volume (obv). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_obv.
import { indicator, choice, eq, fill, float, int, line, ne, rgb, rgba } from '../../sdk';
import { applySmoothing, obvOf } from './_lib';

export default indicator({
  id: 'obv', name: 'On Balance Volume', short: 'OBV', format: 'volume',
  inputs: {
    maType: choice('Type', ['None', 'SMA', 'SMA + Bollinger Bands', 'EMA', 'SMMA (RMA)', 'WMA', 'VWMA'], 'None', { legend: false, group: 'Smoothing' }),
    maLength: int('Length', 14, { max: 5000, legend: false, group: 'Smoothing', when: ne('maType', 'None') }),
    bbMult: float('BB StdDev', 2, { min: 0.001, max: 50, step: 0.5, legend: false, group: 'Smoothing', tip: 'Only applies when \\'SMA + Bollinger Bands\\' is selected. Determines the distance between the SMA and the bands.', when: eq('maType', 'SMA + Bollinger Bands') }),
  },
  plots: {
    obv: line('OBV', rgb(0x2962ff)),
    smoothingMa: line('OBV-based MA', rgb(0xfdd835), { when: ne('maType', 'None') }),
    bbUpper: line('Upper Bollinger Band', rgb(0x4caf50), { when: eq('maType', 'SMA + Bollinger Bands') }),
    bbLower: line('Lower Bollinger Band', rgb(0x4caf50), { when: eq('maType', 'SMA + Bollinger Bands') }),
  },
  fills: {
    bbFill: fill('Bollinger Bands Background Fill', 'bbUpper', 'bbLower', rgba(0x4caf50, 10), { when: eq('maType', 'SMA + Bollinger Bands') }),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_obv.
  calcRaw(c) {
    const o = obvOf(c.d);
    applySmoothing(c, o, 0, 1);
    c.set('obv', o);
  },
});
`;export{e as default};
