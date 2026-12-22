const e=`// Price Target (pricetarget). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_price_target.
import { indicator, line, rgb } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'pricetarget', name: 'Price Target', overlay: true, calculation: false,
  plots: {
    max: line('Max', rgb(0x089981), { legend: false, chip: false }),
    avg: line('Avg', rgb(0x787b86), { legend: false, chip: false }),
    min: line('Min', rgb(0xf23645), { legend: false, chip: false }),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_price_target.
  calcRaw(c) {
    // Analyst price targets: no analyst covers a crypto pair, so the three plots stay empty.
    for (let k = 0; k < 3; k++) c.set(k, ta.nan(c.n));
  },
});
`;export{e as default};
