const n=`// Advance Decline Line (adline). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/cross.rs calc_ad_line.
import { indicator, choice, line, rgb } from '../../sdk';
import * as ta from '../../ta';
import { breadth } from './_lib';

export default indicator({
  id: 'adline', name: 'Advance Decline Line', short: 'ADL', precision: 2, calculation: false,
  inputs: {
    exchange: choice('Exchange', ['Binance USDT Top 20', 'Binance USDT Top 50', 'Binance USDT Top 100'], 'Binance USDT Top 50', { tip: 'Apotheosis is crypto only: breadth counts the top Binance USDT spot pairs by 24 h quote volume (stablecoins and leveraged tokens left out), each against its previous close on this interval.' }),
  },
  plots: {
    adl: line('Advance Decline Line', rgb(0x2962ff)),
  },
  ready: true,
  // Ported from studies/src/cross.rs calc_ad_line.
  // The cumulative sum of sqrt((A - D) / (U + 1)) with the sign of A - D (the normalized
  // breadth line).
  calcRaw(c) {
    const { at, f } = breadth(c);
    // NaN until the first finite term (a store only once started keeps V8 on doubles).
    const out = ta.nan(at.length);
    let sum = 0;
    let started = false;
    const { o: adv, h: dec, l: unch } = f;
    for (let i = 0; i < at.length; i++) {
      const j = at[i]!;
      if (j >= 0) {
        // (A - D) / (U + 1): advances, declines, unchanged in the o h l columns.
        const diff = (adv[j]! - dec[j]!) / (unch[j]! + 1);
        if (Number.isFinite(diff)) {
          // diff.signum() * diff.abs().sqrt() for a finite diff: ±1 * x is exact. A zero diff
          // adds 0 here and ±0 in Rust, the same sum (it starts at +0, so it is never -0).
          // The sign from two comparisons: a branch on it mispredicts half the time.
          sum += (Number(diff > 0) - Number(diff < 0)) * Math.sqrt(Math.abs(diff));
          started = true;
        }
      }
      if (started) out[i] = sum;
    }
    c.set('adl', out);
  },
});
`;export{n as default};
