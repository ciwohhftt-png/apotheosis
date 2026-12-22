const n=`// Inverted Cup and Handle Chart Pattern (chp_invcup). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/chart.rs calc_inv_cup.
import { indicator, bool, choice, float, line, obj, on, rgba } from '../../sdk';
import { K_INV_CUP, run } from './_lib';

export default indicator({
  id: 'chp_invcup', name: 'Inverted Cup and Handle Chart Pattern', overlay: true, calculation: false,
  inputs: {
    patterns: choice('Patterns', ['All', 'Awaiting and Reached', 'Only Awaiting', 'Last Awaiting'], 'All', { legend: false }),
    targets: choice('Price Targets', ['All', 'Only Awaiting', 'Awaiting and Reached', 'None'], 'Only Awaiting', { legend: false }),
    deviation: float('Permissible Deviation', 10, { min: 0, max: 1000, step: 1, legend: false }),
    handle: float('Handle Max Rollback', 50, { min: 0, max: 1000, step: 1, legend: false }),
    cupOn: bool('Cup Max Rollback', false, { inline: 'cup' }),
    cup: float('', 50, { min: 0, max: 1000, step: 1, legend: false, inline: 'cup', when: on('cupOn') }),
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
  // Ported from studies/src/patterns/chart.rs calc_inv_cup.
  calcRaw(c) {
    // Cup Max Rollback is two inputs (the checkbox, its value): In Progress is one further.
    run(c, [K_INV_CUP], ['deviation', 'handleRollback', 'cupRollback'], 1);
  },
});
`;export{n as default};
