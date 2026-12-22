const n=`// Rob Booker - Missed Pivot Points (missedpivots). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/indb.rs calc_missed_pivots.
import { indicator, bool, int, line, obj, rgb, rgba, EXT_RIGHT } from '../../sdk';
import * as ta from '../../ta';
import type { Bars } from '../../types';
import { DAY, periodKey } from '../../util';
import { aggregate, dayKeys } from './_lib';

// The per-bar loops live in small functions: V8 compiles those early, while a loop inside a
// big calcRaw ran slowly for its first few calls.

/** The first chart bar of each of the \`m\` merged bars (\`map\`: the merged bar of each chart
 * bar); 4294967295 (usize::MAX) for none. */
function firstBars(map: ArrayLike<number>, m: number): Float64Array {
  const first = new Float64Array(m).fill(4294967295);
  for (let i = 0; i < map.length; i++) first[map[i]!] = Math.min(first[map[i]!]!, i);
  return first;
}

/** The first bar from \`from\` on whose range holds price p, -1 without one. */
function touchBar(d: Bars, from: number, p: number): number {
  for (let j = from; j < d.t.length; j++) if (d.l[j]! <= p && d.h[j]! >= p) return j;
  return -1;
}

export default indicator({
  id: 'missedpivots', name: 'Rob Booker - Missed Pivot Points', short: 'RB_MPP', overlay: true, calculation: false,
  inputs: {
    daysBack: int('Days Back', 180),
    showTouched: bool('Show Touched Pivots', false),
  },
  plots: {
    objects: line('', rgba(0x000000, 0), { internal: true }),
  },
  objects: {
    daily: obj('Daily Pivots', 'lines', { color: rgb(0x2962ff), width: 2 }),
    monthly: obj('Monthly Pivots', 'lines', { color: rgb(0xf44336), width: 2 }),
    weekly: obj('Weekly Pivots', 'lines', { color: rgb(0x009688), width: 2 }),
  },
  ready: true,
  // Ported from studies/src/indb.rs calc_missed_pivots.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    c.set(0, ta.nan(n));
    if (n === 0) return;
    const horizon = d.t[n - 1]! - c.i('daysBack') * DAY;
    const touchedToo = c.b('showTouched');
    // Groups in the Style tab order: daily, monthly, weekly (period keys 0 day, 2 month, 1 week).
    for (let g = 0; g < 3; g++) {
      const period = [0, 2, 1][g]!;
      const span = [DAY, 7 * DAY, 30 * DAY][period]!;
      if (c.tf > span + 1) continue;
      const { a, map } = aggregate(d, dayKeys(d.t, (t) => periodKey(t, period)));
      const first = firstBars(map, a.t.length);
      const color = [rgb(0x2962ff), rgb(0xf44336), rgb(0x009688)][g]!;
      c.draw.group(g);
      for (let k = 1; k < a.t.length; k++) {
        if (a.t[k]! < horizon) continue;
        // The period's pivot: (H + L + C) / 3 of the period before.
        const p = (a.h[k - 1]! + a.l[k - 1]! + a.c[k - 1]!) / 3;
        const start = first[k]!;
        const endOfPeriod = k + 1 < first.length ? first[k + 1]! : n;
        const touch = touchBar(d, endOfPeriod, p);
        if (touch < 0) c.draw.line({ bar1: start, price1: p, bar2: n - 1, price2: p, extend: EXT_RIGHT, color, width: 2 });
        else if (touchedToo) c.draw.line({ bar1: start, price1: p, bar2: touch, price2: p, color, width: 2 });
      }
    }
  },
});
`;export{n as default};
