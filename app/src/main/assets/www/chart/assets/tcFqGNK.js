const n=`// Supertrend (supertrend). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_supertrend.
import { indicator, fill, float, int, line, lineBr, rgb, rgba } from '../../sdk';
import { supertrendOf } from './_lib';

export default indicator({
  id: 'supertrend', name: 'Supertrend', overlay: true,
  inputs: {
    atrPeriod: int('ATR Length', 10),
    factor: float('Factor', 3, { min: 0.01, max: 100, step: 0.01 }),
  },
  plots: {
    bodyMiddle: line('Body Middle', rgb(0x2962ff), { internal: true }),
    up: lineBr('Up Trend', rgb(0x4caf50)),
    down: lineBr('Down Trend', rgb(0xf23645)),
  },
  fills: {
    upFill: fill('Uptrend background', 'bodyMiddle', 'up', rgba(0x4caf50, 10)),
    downFill: fill('Downtrend background', 'bodyMiddle', 'down', rgba(0xf23645, 10)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_supertrend.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    const { st, dir } = supertrendOf(d, c.i('atrPeriod'), c.f('factor'));
    const body = new Float64Array(n);
    const upTrend = new Float64Array(n);
    const downTrend = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      body[i] = i === 0 ? NaN : (d.o[i]! + d.c[i]!) / 2;
      upTrend[i] = dir[i]! < 0 ? st[i]! : NaN;
      downTrend[i] = dir[i]! < 0 ? NaN : st[i]!;
    }
    c.set('up', upTrend);
    c.set('down', downTrend);
    c.set('bodyMiddle', body);
  },
});
`;export{n as default};
