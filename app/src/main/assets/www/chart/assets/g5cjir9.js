const n=`// Pring's Special K (specialk). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_special_k.
import { indicator, band, int, line, rgb, source } from '../../sdk';
import * as ta from '../../ta';
import { rocOf } from './_lib';

export default indicator({
  id: 'specialk', name: 'Pring\\'s Special K', short: 'Special K', precision: 2,
  inputs: {
    source: source('Source', 'close'),
    sig1: int('Signal length 1', 100),
    sig2: int('Signal length 2', 100),
  },
  plots: {
    k: line('Special K', rgb(0x2962ff)),
    signal: line('Signal', rgb(0xff6d00)),
  },
  bands: {
    zero: band('Zero', 0, rgb(0x808080)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_special_k.
  calcRaw(c) {
    // (ROC length, SMA length, weight) of the twelve cycles.
    const parts = [
      [10, 10, 1], [15, 10, 2], [20, 10, 3], [30, 15, 4],
      [40, 50, 1], [65, 65, 2], [75, 75, 3], [100, 100, 4],
      [195, 130, 1], [265, 130, 2], [390, 130, 3], [530, 195, 4],
    ];
    const src = c.src('source');
    const n = c.n;
    const k = new Float64Array(n);
    for (const [r, m, w] of parts) {
      const s = ta.sma(rocOf(src, r!), m!);
      for (let i = 0; i < n; i++) k[i] = k[i]! + s[i]! * w!;
    }
    c.set('k', k);
    c.set('signal', ta.sma(ta.sma(k, c.i('sig1')), c.i('sig2')));
  },
});
`;export{n as default};
