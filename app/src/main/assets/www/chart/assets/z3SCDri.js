const e=`// Double Bottom Chart Pattern (chp_dblbottom). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/chart.rs calc_dbl_bottom.
import { indicator, bool, choice, float, line, obj, rgba } from '../../sdk';
import { K_DBL_BOTTOM, run } from './_lib';

export default indicator({
  id: 'chp_dblbottom', name: 'Double Bottom Chart Pattern', overlay: true, calculation: false,
  inputs: {
    patterns: choice('Patterns', ['All', 'Awaiting and Reached', 'Only Awaiting', 'Last Awaiting'], 'All', { legend: false }),
    targets: choice('Price Targets', ['All', 'Only Awaiting', 'Awaiting and Reached', 'None'], 'Only Awaiting', { legend: false }),
    trendHeight: float('Trend Height', 50, { min: 0, max: 1000, step: 1, legend: false }),
    second: float('Second Bottom', 10, { min: 0, max: 1000, step: 1, legend: false }),
    deviation: float('Permissible Deviation', 15, { min: 0, max: 1000, step: 1, legend: false }),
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
  // Ported from studies/src/patterns/chart.rs calc_dbl_bottom.
  calcRaw(c) {
    run(c, [K_DBL_BOTTOM], ['trendHeight', 'second', 'deviation'], 0);
  },
});
`;export{e as default};
