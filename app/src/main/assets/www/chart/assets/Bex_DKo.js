const n=`// Bearish Pennant Chart Pattern (chp_bearpennant). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/chart.rs calc_bear_pennant.
import { indicator, bool, choice, float, line, obj, rgba } from '../../sdk';
import { K_BEAR_PENNANT, run } from './_lib';

export default indicator({
  id: 'chp_bearpennant', name: 'Bearish Pennant Chart Pattern', overlay: true, calculation: false,
  inputs: {
    patterns: choice('Patterns', ['All', 'Awaiting and Reached', 'Only Awaiting', 'Last Awaiting'], 'All', { legend: false }),
    targets: choice('Price Targets', ['All', 'Only Awaiting', 'Awaiting and Reached', 'None'], 'Only Awaiting', { legend: false }),
    rollback: float('Max Rollback', 50, { min: 0, max: 1000, step: 1, legend: false }),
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
  // Ported from studies/src/patterns/chart.rs calc_bear_pennant.
  calcRaw(c) {
    run(c, [K_BEAR_PENNANT], ['rollback'], 0);
  },
});
`;export{n as default};
