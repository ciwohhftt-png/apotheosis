const n=`// All Chart Patterns (chp_all). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/chart.rs calc_all_chart.
import { indicator, bool, choice, line, obj, rgba } from '../../sdk';
import { KINDS, run } from './_lib';

export default indicator({
  id: 'chp_all', name: 'All Chart Patterns', overlay: true, calculation: false,
  inputs: {
    patterns: choice('Patterns', ['All', 'Awaiting and Reached', 'Only Awaiting', 'Last Awaiting'], 'All', { legend: false }),
    targets: choice('Price Targets', ['All', 'Only Awaiting', 'Awaiting and Reached', 'None'], 'Only Awaiting', { legend: false }),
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
  // Ported from studies/src/patterns/chart.rs calc_all_chart.
  calcRaw(c) {
    run(c, KINDS.map((_, k) => k), [], 0);
  },
});
`;export{n as default};
