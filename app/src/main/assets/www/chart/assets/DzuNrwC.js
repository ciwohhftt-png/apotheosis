const e=`// Net Volume (netvol). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_net_volume.
import { indicator, band, bool, choice, line, on, rgb } from '../../sdk';
import { upDown } from '../plain/_lib';

export default indicator({
  id: 'netvol', name: 'Net Volume', format: 'volume', calculation: false,
  inputs: {
    customTf: bool('Use custom timeframe', false, { tip: 'Apotheosis splits each bar\\'s volume exactly by aggressor side (taker buys and taker sells), so no lower timeframe is scanned and these inputs do not change the result.', unavailable: true }),
    tf: choice('Timeframe', ['1 minute', '3 minutes', '5 minutes', '15 minutes', '30 minutes', '1 hour', '2 hours', '4 hours', '6 hours', '8 hours', '12 hours', '1 day'], '1 minute', { legendAlways: true, when: on('customTf'), unavailable: true }),
  },
  plots: {
    nv: line('Net Volume', rgb(0x2962ff)),
  },
  bands: {
    level: band('Level', 0, rgb(0x808080)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_net_volume.
  calcRaw(c) {
    const [up, down] = upDown(c);
    const nv = new Float64Array(c.n);
    for (let i = 0; i < c.n; i++) nv[i] = up[i]! - down[i]!;
    c.set('nv', nv);
  },
});
`;export{e as default};
