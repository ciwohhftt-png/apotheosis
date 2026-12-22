const n=`// Envelope (envelope). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_envelope.
import { indicator, bool, fill, float, int, line, rgb, rgba, source } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'envelope', name: 'Envelope', short: 'Env', overlay: true,
  inputs: {
    length: int('Length', 20, { max: 5000 }),
    percent: float('Percent', 10),
    source: source('Source', 'close'),
    exponential: bool('Exponential', false),
  },
  plots: {
    basis: line('Basis', rgb(0xff6d00)),
    upper: line('Upper', rgb(0x2962ff)),
    lower: line('Lower', rgb(0x2962ff)),
  },
  fills: {
    background: fill('Background', 'upper', 'lower', rgba(0x2196f3, 5)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_envelope.
  calcRaw(c) {
    const src = c.src('source');
    const basis = c.b('exponential') ? ta.ema(src, c.i('length')) : ta.sma(src, c.i('length'));
    const k = c.f('percent') / 100;
    const n = basis.length;
    const up = new Float64Array(n);
    const dn = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      up[i] = basis[i]! * (1 + k);
      dn[i] = basis[i]! * (1 - k);
    }
    c.set('upper', up);
    c.set('lower', dn);
    c.set('basis', basis);
  },
});
`;export{n as default};
