const n=`// Donchian Channels (dc). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_dc.
import { indicator, fill, int, line, rgb, rgba } from '../../sdk';
import * as ta from '../../ta';
import { shiftAll } from './_lib';

export default indicator({
  id: 'dc', name: 'Donchian Channels', short: 'DC', overlay: true,
  inputs: {
    length: int('Length', 20, { max: 5000 }),
    offset: int('Offset', 0, { min: -500, max: 500, legend: false }),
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
  // Ported from studies/src/studies.rs calc_dc.
  calcRaw(c) {
    const len = c.i('length');
    const up = ta.highest(c.d.h, len);
    const lo = ta.lowest(c.d.l, len);
    const n = c.n;
    const mid = new Float64Array(n);
    for (let i = 0; i < n; i++) mid[i] = (up[i]! + lo[i]!) / 2;
    c.set('basis', mid);
    c.set('upper', up);
    c.set('lower', lo);
    shiftAll(c, c.s('offset'));
  },
});
`;export{n as default};
