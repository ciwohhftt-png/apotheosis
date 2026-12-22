const e=`// Auto Anchored Volume Profile (aavp). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/vapcat.rs calc_profile.
import { indicator, choice, int, line, ne, rgb, rgba } from '../../sdk';
import { calcProfile } from './_lib';

export default indicator({
  id: 'aavp', name: 'Auto Anchored Volume Profile', short: 'AAVP', overlay: true, calculation: false, special: 'profile',
  inputs: {
    anchor: choice('Anchor Period', ['Auto', 'Highest High', 'Lowest Low', 'Highest Volume', 'Session', 'Week', 'Month', 'Quarter', 'Year', 'Decade'], 'Auto'),
    length: int('Length', 20, { max: 5000, when: ne('anchor', 'Auto') }),
    layout: choice('Rows Layout', ['Number Of Rows', 'Ticks Per Row'], 'Number Of Rows', { legend: false }),
    rows: int('Row Size', 24, { max: 1000000 }),
    volume: choice('Volume', ['Up/Down', 'Total', 'Delta'], 'Up/Down'),
    va: int('Value Area Volume', 70, { min: 0, max: 100 }),
    width: int('Width (% of the box)', 30, { max: 100, legend: false, group: 'Volume Profile' }),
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
  },
  ready: true,
  // Ported from studies/src/vapcat.rs calc_profile.
  calcRaw(c) {
    calcProfile(c);
  },
});
`;export{e as default};
