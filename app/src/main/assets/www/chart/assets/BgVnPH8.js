const n=`// Median (median). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_median.
import { indicator, fill2, float, int, line, rgb, rgba, source } from '../../sdk';
import * as ta from '../../ta';
import { percentileNearestRank } from './_lib';

export default indicator({
  id: 'median', name: 'Median', overlay: true,
  inputs: {
    source: source('Median Source', 'hl2'),
    length: int('Median Length', 3, { max: 5000 }),
    atrLength: int('ATR Length', 14, { max: 5000 }),
    atrMult: float('ATR Multiplier', 2, { min: 0, max: 1000000 }),
  },
  plots: {
    median: line('Median', rgb(0xf23645), { width: 3 }),
    upper: line('Upper Band', rgb(0x00e676)),
    lower: line('Lower Band', rgb(0xe040fb)),
    ema: line('Median EMA', rgb(0x2962ff)),
  },
  fills: {
    fill: fill2('Fill color', 'median', 'ema', rgba(0x00e676, 90), rgba(0xe040fb, 90)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_median.
  calcRaw(c) {
    const src = c.src('source');
    const len = c.i('length');
    const med = percentileNearestRank(src, len, 50);
    const atr = ta.atr(c.d, c.i('atrLength'));
    const m = c.f('atrMult');
    const n = c.n;
    const up = new Float64Array(n);
    const dn = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      up[i] = med[i]! + atr[i]! * m;
      dn[i] = med[i]! - atr[i]! * m;
    }
    c.set('upper', up);
    c.set('lower', dn);
    c.set('ema', ta.ema(med, len));
    c.set('median', med);
  },
});
`;export{n as default};
