const a=`// Arnaud Legoux Moving Average (alma). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_alma.
import { indicator, float, int, line, rgb, source } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'alma', name: 'Arnaud Legoux Moving Average', short: 'ALMA', overlay: true,
  inputs: {
    window: int('Window Size', 9, { max: 5000 }),
    offset: float('Offset', 0.85, { step: 0.01 }),
    sigma: float('Sigma', 6, { min: 0.1, max: 1000, step: 0.5 }),
    source: source('Source', 'close'),
  },
  plots: {
    alma: line('ALMA', rgb(0x2962ff)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_alma.
  calcRaw(c) {
    const src = c.src('source');
    c.set('alma', ta.alma(src, c.i('window'), c.f('offset'), c.f('sigma')));
  },
});
`;export{a as default};
