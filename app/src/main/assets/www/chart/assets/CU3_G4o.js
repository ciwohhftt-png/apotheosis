const e=`// Relative Strength Index (rsi). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_rsi.
import { indicator, band, bool, choice, eq, fill, float, grad, int, line, ne, on, rgb, rgba, shape, source } from '../../sdk';
import * as ta from '../../ta';
import { regularDivergence } from '../drawers/_lib';
import { applySmoothing } from './_lib';

export default indicator({
  id: 'rsi', name: 'Relative Strength Index', short: 'RSI', precision: 2,
  inputs: {
    length: int('RSI Length', 14, { max: 5000, group: 'RSI Settings' }),
    source: source('Source', 'close', { group: 'RSI Settings' }),
    divergence: bool('Calculate Divergence', false, { group: 'RSI Settings', tip: 'Calculating divergences is needed in order for divergence alerts to fire.' }),
    maType: choice('Type', ['None', 'SMA', 'SMA + Bollinger Bands', 'EMA', 'SMMA (RMA)', 'WMA', 'VWMA'], 'SMA', { legend: false, group: 'Smoothing' }),
    maLength: int('Length', 14, { max: 5000, legend: false, group: 'Smoothing', when: ne('maType', 'None') }),
    bbMult: float('BB StdDev', 2, { min: 0.001, max: 50, step: 0.5, legend: false, group: 'Smoothing', tip: 'Only applies when \\'SMA + Bollinger Bands\\' is selected. Determines the distance between the SMA and the bands.', when: eq('maType', 'SMA + Bollinger Bands') }),
  },
  plots: {
    rsi: line('RSI', rgb(0x7e57c2)),
    smoothingMa: line('RSI-based MA', rgb(0xfdd835), { when: ne('maType', 'None') }),
    bbUpper: line('Upper Bollinger Band', rgb(0x4caf50), { when: eq('maType', 'SMA + Bollinger Bands') }),
    bbLower: line('Lower Bollinger Band', rgb(0x4caf50), { when: eq('maType', 'SMA + Bollinger Bands') }),
    bull: line('Regular Bullish', [rgb(0x4caf50), rgba(0xffffff, 0)], { width: 2, colorNames: ['Color 0', 'Color 1'], legend: false, chip: false, when: on('divergence') }),
    bullLabel: shape('Regular Bullish Label', rgb(0x4caf50), { legend: false, chip: false, when: on('divergence'), shape: 'labelup', location: 'absolute' }),
    bear: line('Regular Bearish', [rgb(0xf23645), rgba(0xffffff, 0)], { width: 2, colorNames: ['Color 0', 'Color 1'], legend: false, chip: false, when: on('divergence') }),
    bearLabel: shape('Regular Bearish Label', rgb(0xf23645), { legend: false, chip: false, when: on('divergence'), shape: 'labeldown', location: 'absolute' }),
  },
  bands: {
    upper: band('RSI Upper Band', 70, rgb(0x787b86)),
    middle: band('RSI Middle Band', 50, rgba(0x787b86, 50)),
    lower: band('RSI Lower Band', 30, rgb(0x787b86)),
  },
  fills: {
    background: fill('RSI Background Fill', 'upper', 'lower', rgba(0x7e57c2, 10)),
    overbought: grad('Overbought Gradient Fill', 'rsi', 50, 100, 70, rgb(0x4caf50), rgba(0x4caf50, 0)),
    oversold: grad('Oversold Gradient Fill', 'rsi', 50, 30, 0, rgba(0xf23645, 0), rgb(0xf23645)),
    bbFill: fill('Bollinger Bands Background Fill', 'bbUpper', 'bbLower', rgba(0x4caf50, 10), { when: eq('maType', 'SMA + Bollinger Bands') }),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_rsi.
  calcRaw(c) {
    const src = c.src('source');
    const r = ta.rsi(src, c.i('length'));
    applySmoothing(c, r, 3, 1);
    if (c.b('divergence')) regularDivergence(c, r, 4);
    else for (let k = 4; k < 8; k++) c.set(k, ta.nan(c.n));
    c.set('rsi', r);
  },
});
`;export{e as default};
