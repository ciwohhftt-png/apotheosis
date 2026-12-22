const n=`// Commodity Channel Index (cci). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_cci.
import { indicator, band, choice, eq, fill, float, int, line, ne, rgb, rgba, source } from '../../sdk';
import { applySmoothing, cciOf } from './_lib';

export default indicator({
  id: 'cci', name: 'Commodity Channel Index', short: 'CCI', precision: 2,
  inputs: {
    length: int('Length', 20, { max: 5000 }),
    source: source('Source', 'hlc3'),
    maType: choice('Type', ['None', 'SMA', 'SMA + Bollinger Bands', 'EMA', 'SMMA (RMA)', 'WMA', 'VWMA'], 'None', { legend: false, group: 'Smoothing' }),
    maLength: int('Length', 14, { max: 5000, legend: false, group: 'Smoothing', when: ne('maType', 'None') }),
    bbMult: float('BB StdDev', 2, { min: 0.001, max: 50, step: 0.5, legend: false, group: 'Smoothing', tip: 'Only applies when \\'SMA + Bollinger Bands\\' is selected. Determines the distance between the SMA and the bands.', when: eq('maType', 'SMA + Bollinger Bands') }),
  },
  plots: {
    cci: line('CCI', rgb(0x2962ff)),
    smoothingMa: line('CCI-based MA', rgb(0xfdd835), { when: ne('maType', 'None') }),
    bbUpper: line('Upper Bollinger Band', rgb(0x4caf50), { when: eq('maType', 'SMA + Bollinger Bands') }),
    bbLower: line('Lower Bollinger Band', rgb(0x4caf50), { when: eq('maType', 'SMA + Bollinger Bands') }),
  },
  bands: {
    upper: band('Upper Band', 100, rgb(0x787b86)),
    middle: band('Middle Band', 0, rgba(0x787b86, 50)),
    lower: band('Lower Band', -100, rgb(0x787b86)),
  },
  fills: {
    background: fill('Background', 'upper', 'lower', rgba(0x2196f3, 10)),
    bbFill: fill('Bollinger Bands Background Fill', 'bbUpper', 'bbLower', rgba(0x4caf50, 10), { when: eq('maType', 'SMA + Bollinger Bands') }),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_cci.
  calcRaw(c) {
    const src = c.src('source');
    const v = cciOf(src, c.i('length'));
    applySmoothing(c, v, 2, 1);
    c.set('cci', v);
  },
});
`;export{n as default};
