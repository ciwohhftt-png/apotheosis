const e=`// Visible Average Price (visavg). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/cross.rs calc_visible_avg.
import { indicator, line, rgb, source } from '../../sdk';

export default indicator({
  id: 'visavg', name: 'Visible Average Price', short: 'Avg Price', overlay: true, calculation: false,
  inputs: {
    source: source('Source', 'close'),
  },
  plots: {
    avg: line('Avg Price', rgb(0x787b86), { showLast: 1, priceLine: true }),
  },
  ready: true,
  // Ported from studies/src/cross.rs calc_visible_avg.
  // Mean of the source over the visible bars (host view), the same value at every bar.
  calcRaw(c) {
    const src = c.src('source');
    const view = c.view();
    let avg = NaN;
    if (view) {
      // The finite values of the view, summed in order from -0 (\`iter().sum()\`).
      let s = -0;
      let count = 0;
      for (let i = view[0]; i <= view[1]; i++) {
        const v = src[i]!;
        if (Number.isFinite(v)) {
          s += v;
          count++;
        }
      }
      if (count > 0) avg = s / count;
    }
    c.set('avg', new Float64Array(c.n).fill(avg));
  },
});
`;export{e as default};
