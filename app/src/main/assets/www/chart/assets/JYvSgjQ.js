const e=`// Triple Top Chart Pattern (chp_tripletop). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/chart.rs calc_triple_top.
import { indicator, bool, choice, float, line, obj, rgba } from '../../sdk';
import { K_TRIPLE_TOP, run } from './_lib';

export default indicator({
  id: 'chp_tripletop', name: 'Triple Top Chart Pattern', overlay: true, calculation: false,
  inputs: {
    patterns: choice('Patterns', ['All', 'Awaiting and Reached', 'Only Awaiting', 'Last Awaiting'], 'All', { legend: false }),
    targets: choice('Price Targets', ['All', 'Only Awaiting', 'Awaiting and Reached', 'None'], 'Only Awaiting', { legend: false }),
    trendHeight: float('Trend Height', 50, { min: 0, max: 1000, step: 1, legend: false }),
    tops: float('Tops', 10, { min: 0, max: 1000, step: 1, legend: false }),
    minima: float('Intermediate Minima', 20, { min: 0, max: 1000, step: 1, legend: false }),
    progress: bool('In Progress', false),
  },
  plots: {
    objects: line('', rgba(0x000000, 0), { internal: true }),
  },
  objects: {
    lines: obj('Lines', 'lines'),
    labels: obj('Pane labels', 'labels'),
    fills: obj('Fills', 'fills'),
  },
  ready: true,
  // Ported from studies/src/patterns/chart.rs calc_triple_top.
  calcRaw(c) {
    run(c, [K_TRIPLE_TOP], ['trendHeight', 'tops', 'minima'], 0);
  },
});
`;export{e as default};
