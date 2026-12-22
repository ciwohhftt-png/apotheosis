const t=`// Volatility Stop (vstop). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_vstop.
import { indicator, cross, float, int, rgb, source } from '../../sdk';
import * as ta from '../../ta';
import { fmax, fmin } from '../../num';

export default indicator({
  id: 'vstop', name: 'Volatility Stop', short: 'VStop', overlay: true,
  inputs: {
    length: int('Length', 20, { max: 5000 }),
    source: source('Source', 'close'),
    factor: float('Multiplier', 2, { min: 0.01, max: 100 }),
  },
  plots: {
    stop: cross('Volatility Stop', [rgb(0x009688), rgb(0xf44336)], { colorNames: ['Uptrend', 'Downtrend'] }),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_vstop.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    const src = c.src('source');
    const factor = c.f('factor');
    const atr = ta.atr(d, c.i('length'));
    const tr = ta.tr(d);
    const out = ta.nan(n);
    const ci = new Uint8Array(n);
    let max = NaN;
    let min = NaN;
    let up = true;
    let prev = true;
    let stop = NaN;
    for (let i = 0; i < n; i++) {
      const s = src[i]!;
      const atrM = Number.isNaN(atr[i]) ? tr[i]! : atr[i]! * factor;
      max = Number.isNaN(max) ? s : fmax(max, s);
      min = Number.isNaN(min) ? s : fmin(min, s);
      prev = up;
      if (Number.isNaN(stop)) stop = s;
      else if (up) stop = fmax(stop, max - atrM);
      else stop = fmin(stop, min + atrM);
      up = s - stop >= 0;
      if (up !== prev) {
        max = s;
        min = s;
        stop = up ? max - atrM : min + atrM;
      }
      out[i] = stop;
      ci[i] = up ? 0 : 1;
    }
    c.colors('stop', ci);
    c.set('stop', out);
  },
});
`;export{t as default};
