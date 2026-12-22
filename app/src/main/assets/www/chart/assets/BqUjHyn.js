const t=`// Price Volume Trend (pvt). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_pvt.
import { indicator, line, rgb } from '../../sdk';
import { pvtOf } from './_lib';

export default indicator({
  id: 'pvt', name: 'Price Volume Trend', short: 'PVT', format: 'volume',
  plots: {
    pvt: line('PVT', rgb(0x2962ff)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_pvt.
  calcRaw(c) {
    c.set('pvt', pvtOf(c.d));
  },
});
`;export{t as default};
