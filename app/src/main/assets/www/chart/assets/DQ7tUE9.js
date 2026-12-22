const t=`// Accumulation/Distribution (ad). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_accdist.
import { indicator, line, rgb } from '../../sdk';
import { accdistSeries } from './_lib';

export default indicator({
  id: 'ad', name: 'Accumulation/Distribution', short: 'Accum/Dist', format: 'volume',
  plots: {
    ad: line('Accumulation/Distribution', rgb(0x999915)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_accdist.
  calcRaw(c) {
    c.set('ad', accdistSeries(c.d));
  },
});
`;export{t as default};
