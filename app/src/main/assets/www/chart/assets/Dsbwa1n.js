const e=`// Session Time Price Opportunity (stpo). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/vapcat.rs calc_profile.
import { indicator, bool, choice, eq, int, line, rgb } from '../../sdk';
import { calcProfile, KEPT } from './_lib';

export default indicator({
  id: 'stpo', name: 'Session Time Price Opportunity', short: 'Session TPO', overlay: true, calculation: false, special: 'profile',
  inputs: {
    sessions: choice('Sessions', ['All', 'Each'], 'All', { legend: false, group: KEPT }),
    block: choice('Block Size', ['5 minutes', '10 minutes', '15 minutes', '30 minutes', '1 hour', '2 hours', '4 hours'], '30 minutes'),
    rowSize: choice('Row Size', ['Auto', 'Manual'], 'Auto', { legend: false }),
    ticks: int('Ticks Per Row', 100, { max: 1000000, legend: false, when: eq('rowSize', 'Manual') }),
    va: int('Value Area Volume', 70, { min: 0, max: 100 }),
    ib: int('Initial Balance Blocks', 2, { max: 52, legend: false }),
    letters: bool('Show Letters', true),
    labels: bool('Show Level Labels', true),
  },
  plots: {
    blocks: line('TPO', [rgb(0xf23645), rgb(0x787b86), rgb(0x089981)], { colorNames: ['First block', 'Middle block', 'Last block'], legend: false, chip: false }),
    poc: line('POC', rgb(0x2962ff), { legend: false, chip: false }),
    vaLines: line('Value Area High / Low', rgb(0x787b86), { legend: false, chip: false }),
    ib: line('Initial Balance', rgb(0x787b86), { legend: false, chip: false }),
  },
  ready: true,
  // Ported from studies/src/vapcat.rs calc_profile.
  calcRaw(c) {
    calcProfile(c);
  },
});
`;export{e as default};
