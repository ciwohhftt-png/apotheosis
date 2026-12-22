const e=`// Bollinger Bands (bb). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_bb.
import { indicator, choice, fill, float, int, line, rgb, rgba, source } from '../../sdk';
import { bandsOf, shiftAll } from './_lib';

export default indicator({
  id: 'bb', name: 'Bollinger Bands', short: 'BB', overlay: true,
  inputs: {
    length: int('Length', 20, { max: 5000, tip: 'The time period to be used in calculating the MA which creates the base for the Upper and Lower Bands.' }),
    maType: choice('Basis MA Type', ['SMA', 'EMA', 'SMMA (RMA)', 'WMA', 'VWMA'], 'SMA', { tip: 'Determines the type of Moving Average that is applied to the basis plot line.' }),
    source: source('Source', 'close', { tip: 'Determines what data from each bar will be used in calculations.' }),
    mult: float('StdDev', 2, { min: 0.001, max: 50, step: 0.5, tip: 'The number of Standard Deviations away from the MA that the Upper and Lower Bands should be.' }),
    offset: int('Offset', 0, { min: -500, max: 500, legend: false, tip: 'Changing this number will move the Bollinger Bands either Forwards or Backwards relative to the current market.' }),
  },
  plots: {
    basis: line('Basis', rgb(0x2962ff)),
    upper: line('Upper', rgb(0xf23645)),
    lower: line('Lower', rgb(0x089981)),
  },
  fills: {
    background: fill('Background', 'upper', 'lower', rgba(0x2196f3, 5)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_bb.
  calcRaw(c) {
    const len = c.i('length');
    const { basis, upper, lower } = bandsOf(c.src('source'), c.d.v, len, c.f('mult'), c.e('maType'));
    c.set('upper', upper);
    c.set('lower', lower);
    c.set('basis', basis);
    shiftAll(c, c.s('offset'));
  },
});
`;export{e as default};
