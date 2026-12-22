const n=`// Advance Decline Ratio (adratio). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/cross.rs calc_ad_ratio.
import { indicator, choice, line, rgb } from '../../sdk';
import * as ta from '../../ta';
import { breadth } from './_lib';

export default indicator({
  id: 'adratio', name: 'Advance Decline Ratio', short: 'ADR', precision: 2, calculation: false,
  inputs: {
    exchange: choice('Exchange', ['Binance USDT Top 20', 'Binance USDT Top 50', 'Binance USDT Top 100'], 'Binance USDT Top 50', { tip: 'Apotheosis is crypto only: breadth counts the top Binance USDT spot pairs by 24 h quote volume (stablecoins and leveraged tokens left out), each against its previous close on this interval.' }),
  },
  plots: {
    plot: line('Plot', rgb(0x2962ff)),
  },
  ready: true,
  // Ported from studies/src/cross.rs calc_ad_ratio.
  // Advances / declines.
  calcRaw(c) {
    const { at, f } = breadth(c);
    const out = ta.nan(at.length);
    for (let i = 0; i < at.length; i++) {
      const j = at[i]!;
      // Advances and declines in the o and h columns.
      if (j >= 0 && f.h[j]! > 0) out[i] = f.o[j]! / f.h[j]!;
    }
    c.set('plot', out);
  },
});
`;export{n as default};
