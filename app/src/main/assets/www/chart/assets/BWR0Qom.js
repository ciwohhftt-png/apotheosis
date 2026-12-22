const e=`// Options Volume Profile (ovp). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/ovpcat.rs calc_none.
import { indicator, choice, int, line, rgb, rgba } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'ovp', name: 'Options Volume Profile', short: 'OVP', overlay: true, calculation: false,
  inputs: {
    maxExp: int('Max expirations', 10, { max: 60 }),
    strikes: int('±Strikes around current price', 10, { max: 100 }),
    group: choice('Group by', ['None', 'Week', 'Month'], 'None'),
    display: choice('Display', ['Calls and puts', 'Calls + puts', 'Calls − puts', 'Puts / calls'], 'Calls and puts'),
    placement: choice('Placement', ['Right', 'Left'], 'Right', { legend: false }),
    exchange: choice('Exchange', ['All', 'Binance', 'Bybit'], 'All', { legend: false }),
  },
  plots: {
    calls: line('Calls', rgba(0x2962ff, 60), { legend: false, chip: false }),
    puts: line('Puts', rgba(0xf23645, 60), { legend: false, chip: false }),
    sum: line('Calls + puts', rgba(0x787b86, 60), { legend: false, chip: false }),
    diff: line('Calls − puts', rgba(0x089981, 60), { legend: false, chip: false }),
    ratio: line('Puts / calls', rgba(0xff9800, 60), { legend: false, chip: false }),
    callWall: line('Call volume walls', rgb(0x2962ff), { width: 2, visible: false, legend: false, chip: false }),
    putWall: line('Put volume walls', rgb(0xf23645), { width: 2, visible: false, legend: false, chip: false }),
    values: line('Values', rgb(0x787b86), { legend: false, chip: false }),
    price: line('Current price', rgb(0x9598a1), { legend: false, chip: false }),
  },
  ready: true,
  // Ported from studies/src/ovpcat.rs calc_none: the profiles come from the option chains the
  // chart worker reads (worker/ovp.ts); the plots only carry the Style tab, so every plot is NaN.
  calcRaw(c) {
    for (let k = 0; k < c.out.length; k++) c.set(k, ta.nan(c.n));
  },
});
`;export{e as default};
