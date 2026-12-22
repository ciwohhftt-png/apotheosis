const e=`// Keltner Channels (kc). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_kc.
import { indicator, bool, choice, fill, float, int, line, rgb, rgba, source } from '../../sdk';
import { keltnerOf } from './_lib';

export default indicator({
  id: 'kc', name: 'Keltner Channels', short: 'KC', overlay: true,
  inputs: {
    length: int('Length', 20, { max: 5000 }),
    mult: float('Multiplier', 2),
    source: source('Source', 'close'),
    exp: bool('Use Exponential MA', true),
    bandsStyle: choice('Bands Style', ['Average True Range', 'True Range', 'Range'], 'Average True Range', { legend: false }),
    atrLength: int('ATR Length', 10, { legend: false }),
  },
  plots: {
    upper: line('Upper', rgb(0x2962ff)),
    basis: line('Basis', rgb(0x2962ff)),
    lower: line('Lower', rgb(0x2962ff)),
  },
  fills: {
    background: fill('Background', 'upper', 'lower', rgba(0x2196f3, 5)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_kc.
  calcRaw(c) {
    const { basis, upper, lower } = keltnerOf(c.src('source'), c.d, c.i('length'), c.f('mult'), c.b('exp'), c.e('bandsStyle'), c.i('atrLength'));
    c.set('upper', upper);
    c.set('lower', lower);
    c.set('basis', basis);
  },
});
`;export{e as default};
