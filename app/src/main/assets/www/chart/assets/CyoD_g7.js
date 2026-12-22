const n=`// Cumulative Volume Index (cvi). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/cross.rs calc_cvi.
import { indicator, choice, line, rgb } from '../../sdk';
import * as ta from '../../ta';
import { breadth } from './_lib';

export default indicator({
  id: 'cvi', name: 'Cumulative Volume Index', short: 'CVI', format: 'volume', calculation: false,
  inputs: {
    exchange: choice('Exchange', ['Binance USDT Top 20', 'Binance USDT Top 50', 'Binance USDT Top 100'], 'Binance USDT Top 50', { tip: 'Apotheosis is crypto only: breadth counts the top Binance USDT spot pairs by 24 h quote volume (stablecoins and leveraged tokens left out), each against its previous close on this interval.' }),
  },
  plots: {
    cvi: line('CVI', rgb(0x2962ff)),
  },
  ready: true,
  // Ported from studies/src/cross.rs calc_cvi.
  // Previous CVI + advancing volume - declining volume.
  calcRaw(c) {
    const { at, f } = breadth(c);
    // NaN until the first finite term (a store only once started keeps V8 on doubles).
    const out = ta.nan(at.length);
    let sum = 0;
    let started = false;
    for (let i = 0; i < at.length; i++) {
      const j = at[i]!;
      if (j >= 0) {
        // Up and down volume in the c and v columns.
        const net = f.c[j]! - f.v[j]!;
        if (Number.isFinite(net)) {
          sum += net;
          started = true;
        }
      }
      if (started) out[i] = sum;
    }
    c.set('cvi', out);
  },
});
`;export{n as default};
