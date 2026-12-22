const n=`// Ichimoku Cloud (ichimoku). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_ichimoku.
import { indicator, fill2, int, line, rgb, rgba } from '../../sdk';
import * as ta from '../../ta';
import { wrapI32 } from '../../num';

export default indicator({
  id: 'ichimoku', name: 'Ichimoku Cloud', short: 'Ichimoku', overlay: true, calculation: false,
  inputs: {
    conversion: int('Conversion Line Length', 9),
    base: int('Base Line Length', 26),
    spanB: int('Leading Span B Length', 52),
    lagging: int('Lagging Span', 26),
  },
  plots: {
    conversion: line('Conversion Line', rgb(0x2962ff)),
    base: line('Base Line', rgb(0xb71c1c)),
    lagging: line('Lagging Span', rgb(0x43a047)),
    leadA: line('Leading Span A', rgb(0xa5d6a7)),
    leadB: line('Leading Span B', rgb(0xef9a9a)),
  },
  fills: {
    cloud: fill2('Plots Background', 'leadA', 'leadB', rgba(0x43a047, 10), rgba(0xf44336, 10)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_ichimoku.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    // donchian_mid: halfway between the highest high and the lowest low of \`len\` bars.
    const donchianMid = (len: number) => {
      const h = ta.highest(d.h, len);
      const l = ta.lowest(d.l, len);
      const mid = new Float64Array(n);
      for (let i = 0; i < n; i++) mid[i] = (h[i]! + l[i]!) / 2;
      return mid;
    };
    const conv = donchianMid(c.i('conversion'));
    const base = donchianMid(c.i('base'));
    const leadA = new Float64Array(n);
    for (let i = 0; i < n; i++) leadA[i] = (conv[i]! + base[i]!) / 2;
    const leadB = donchianMid(c.i('spanB'));
    const disp = wrapI32(c.i('lagging'));
    c.set('conversion', conv);
    c.set('base', base);
    c.set('lagging', Float64Array.from(d.c));
    c.set('leadA', leadA);
    c.set('leadB', leadB);
    c.shift('lagging', -(disp - 1));
    c.shift('leadA', disp - 1);
    c.shift('leadB', disp - 1);
  },
});
`;export{n as default};
