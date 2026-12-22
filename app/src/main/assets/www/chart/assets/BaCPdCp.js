const e=`// Falling Wedge Chart Pattern (chp_fallwedge). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/chart.rs calc_fall_wedge.
import { indicator, bool, choice, float, line, obj, rgba } from '../../sdk';
import { K_FALL_WEDGE, run } from './_lib';

export default indicator({
  id: 'chp_fallwedge', name: 'Falling Wedge Chart Pattern', overlay: true, calculation: false,
  inputs: {
    patterns: choice('Patterns', ['All', 'Awaiting and Reached', 'Only Awaiting', 'Last Awaiting'], 'All', { legend: false }),
    targets: choice('Price Targets', ['All', 'Only Awaiting', 'Awaiting and Reached', 'None'], 'Only Awaiting', { legend: false }),
    ratio: float('Channel Width Ratio Start/End', 30, { min: 0, max: 1000, step: 1, legend: false }),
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
  // Ported from studies/src/patterns/chart.rs calc_fall_wedge.
  calcRaw(c) {
    run(c, [K_FALL_WEDGE], ['widthRatio'], 0);
  },
});
`;export{e as default};
