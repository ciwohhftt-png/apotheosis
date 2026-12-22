const e=`// Session Volume Profile (svp). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/vapcat.rs calc_profile.
import { indicator, bool, choice, int, line, rgb, rgba } from '../../sdk';
import { calcProfile, KEPT } from './_lib';

export default indicator({
  id: 'svp', name: 'Session Volume Profile', short: 'SVP', overlay: true, calculation: false, special: 'profile',
  inputs: {
    sessions: choice('Sessions', ['All', 'Each'], 'All', { legend: false, group: KEPT }),
    volume: choice('Volume', ['Up/Down', 'Total', 'Delta'], 'Up/Down'),
    va: int('Value Area Volume', 70, { min: 0, max: 100 }),
    layout: choice('Rows Layout', ['Number Of Rows', 'Ticks Per Row'], 'Number Of Rows', { legend: false }),
    rows: int('Row Size', 24, { max: 1000000 }),
    extPoc: bool('Extend POC Right', false),
    extVah: bool('Extend VAH Right', false),
    extVal: bool('Extend VAL Right', false),
    width: int('Width (% of the box)', 70, { max: 100, legend: false, group: 'Volume Profile' }),
    placement: choice('Placement', ['Right', 'Left'], 'Left', { legend: false, group: 'Volume Profile' }),
  },
  plots: {
    up: line('Up Volume', rgba(0x1848cc, 30), { legend: false, chip: false }),
    down: line('Down Volume', rgba(0xfbc02d, 30), { legend: false, chip: false }),
    vaUp: line('Value Area Up', rgba(0x1848cc, 70), { legend: false, chip: false }),
    vaDown: line('Value Area Down', rgba(0xfbc02d, 70), { legend: false, chip: false }),
    poc: line('POC', rgb(0xff0000), { width: 2, legend: false, chip: false }),
    vah: line('Value Area High', rgb(0x2962ff), { visible: false, legend: false, chip: false }),
    val: line('Value Area Low', rgb(0x2962ff), { visible: false, legend: false, chip: false }),
    devPoc: line('Developing POC', rgb(0xff0000), { visible: false, legend: false, chip: false }),
    devVa: line('Developing VA', rgb(0x2962ff), { visible: false, legend: false, chip: false }),
    box: line('Histogram Box', rgba(0x37a6ef, 8), { visible: false, legend: false, chip: false }),
  },
  ready: true,
  // Ported from studies/src/vapcat.rs calc_profile.
  calcRaw(c) {
    calcProfile(c);
  },
});
`;export{e as default};
