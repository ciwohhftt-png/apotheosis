const n=`// Rob Booker - Intraday Pivot Points (rbipp). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/cross.rs calc_rb_intraday_pivots.
import { indicator, int, line, obj, rgb, rgba } from '../../sdk';
import * as ta from '../../ta';
import { DAY, MINUTE } from '../../util';
import { indexAfter } from './_lib';
import type { Ctx } from '../../sdk';

/** The period key of time \`t\`: \`(t / span).floor() as i64\` (NaN 0, saturated, never -0). */
function keyOf(t: number, span: number): number {
  const x = Math.floor(t / span);
  return x !== x ? 0 : x <= -9223372036854775808 ? -9223372036854775808 : x >= 9223372036854775807 ? 9223372036854775807 : x + 0;
}

/** One period's lines (the runs loop of calc_rb_intraday_pivots): runs of bars with equal
 * period keys (bars i0 ..= i1), each drawn once the previous one's key, high, low and close
 * are known (Rust collects the keys and runs first; one pass here). */
function pivots(c: Ctx, span: number, horizon: number, color: number) {
  const d = c.d;
  const ts = d.t;
  const hs = d.h;
  const ls = d.l;
  const n = ts.length;
  let pk = 0;
  let ph = 0;
  let pl = 0;
  let pc = 0;
  // The key of bar \`next\`, found while the run before it ended.
  let nextKey = n > 0 ? keyOf(ts[0]!, span) : 0;
  for (let q = 0, next = 0; next < n; q++) {
    const i0 = next;
    const key = nextKey;
    let i1 = i0;
    let h = hs[i0]!;
    let l = ls[i0]!;
    while (i1 + 1 < n) {
      const k = keyOf(ts[i1 + 1]!, span);
      if (k !== key) {
        nextKey = k;
        break;
      }
      i1++;
      // fmax(h, x) and fmin(l, y), inline (a bar each, cold on first use).
      const x = hs[i1]!;
      const y = ls[i1]!;
      h = x !== x ? h : h > x ? h : x;
      l = y !== y ? l : l < y ? l : y;
    }
    next = i1 + 1;
    // The previous period must be the one right before (no data gap).
    if (q > 0 && pk === key - 1 && !((key + 1) * span <= horizon)) {
      const price = (ph + pl + pc) / 3;
      // The next run starts right after this one.
      const right = next < n ? next : indexAfter(d, c.tf, (key + 1) * span);
      c.draw.line({ bar1: i0, price1: price, bar2: right, price2: price, color, width: 2 });
    }
    pk = key;
    ph = h;
    pl = l;
    pc = d.c[i1]!;
  }
}

export default indicator({
  id: 'rbipp', name: 'Rob Booker - Intraday Pivot Points', short: 'RB_IPP', overlay: true, calculation: false,
  inputs: {
    lookBack: int('Look Back', 5, { max: 10000 }),
    p1: int('Period One', 60),
    p2: int('Period Two', 240),
    p3: int('Period Three', 480),
  },
  plots: {
    objects: line('', rgba(0x000000, 0), { internal: true }),
  },
  objects: {
    one: obj('One hour Pivots', 'lines', { color: rgb(0x2962ff), width: 2 }),
    four: obj('Four hour Pivots', 'lines', { color: rgb(0x009688), width: 2 }),
    eight: obj('Eight hour Pivots', 'lines', { color: rgb(0xf44336), width: 2 }),
  },
  ready: true,
  // Ported from studies/src/cross.rs calc_rb_intraday_pivots.
  // For each of the three periods (minutes, UTC-aligned), a 2 px line across each period at
  // the previous period's (high + low + close) / 3, for the periods that end within Look Back
  // days of the last bar. Periods not longer than the chart's bars draw nothing.
  calcRaw(c) {
    const n = c.n;
    c.set('objects', ta.nan(n));
    if (n === 0) return;
    const d = c.d;
    const horizon = d.t[n - 1]! - c.i('lookBack') * DAY;
    const periods = [
      { len: c.i('p1'), color: rgb(0x2962ff) },
      { len: c.i('p2'), color: rgb(0x009688) },
      { len: c.i('p3'), color: rgb(0xf44336) },
    ];
    for (const [g, p] of periods.entries()) {
      const span = p.len * MINUTE;
      c.draw.group(g);
      if (span <= c.tf + 1) continue;
      pivots(c, span, horizon, p.color);
    }
  },
});
`;export{n as default};
