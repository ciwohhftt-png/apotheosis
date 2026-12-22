const o=`// Rob Booker - Ziv Ghost Pivots (ghostpivots). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/indb.rs calc_ghost_pivots.
import { indicator, bool, char, line, on, rgb, LOC_ABSOLUTE, SH_CHAR, SZ_TINY } from '../../sdk';
import * as ta from '../../ta';
import type { Bars } from '../../types';
import { DAY, HOUR } from '../../util';
import { aggregate, monthsSpan, msSpan, spanKeys, spanMs, WEEK } from './_lib';

/** (H + L + C) / 3 of the merged bar of each chart bar (\`map\`). A small function of its own:
 * V8 compiles it early, while this loop inside calcRaw ran slowly for its first few calls. */
function pivotPerBar(a: Bars, map: ArrayLike<number>): Float64Array {
  const out = new Float64Array(map.length);
  for (let i = 0; i < map.length; i++) {
    const g = map[i]!;
    out[i] = (a.h[g]! + a.l[g]! + a.c[g]!) / 3;
  }
  return out;
}

export default indicator({
  id: 'ghostpivots', name: 'Rob Booker - Ziv Ghost Pivots', short: 'Ghost Pivots', overlay: true, calculation: false,
  inputs: {
    show4h: bool('Show Next 4 HR Pivot', true),
    showDay: bool('Show Next Day (8 HR) Pivot', true),
    showWeek: bool('Show Next Week Pivot', true),
    showMonth: bool('Show Next Month Pivot', true),
  },
  plots: {
    close: line('Close Price', rgb(0x00bcd4)),
    p4h: char('Chars', rgb(0x00bcd4), { when: on('show4h'), location: 'absolute', char: '8' }),
    pday: char('Chars', rgb(0x2962ff), { when: on('showDay'), location: 'absolute', char: 'd' }),
    pweek: char('Chars', rgb(0x673ab7), { when: on('showWeek'), location: 'absolute', char: 'w' }),
    pmonth: char('Chars', rgb(0xe91e63), { when: on('showMonth'), location: 'absolute', char: 'm' }),
  },
  ready: true,
  // Ported from studies/src/indb.rs calc_ghost_pivots.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    c.set(0, d.c.slice());
    // (H + L + C) / 3 of the 4-hour, day, week and month each bar belongs to, so far.
    const spans = [msSpan(4 * HOUR), msSpan(DAY), WEEK, monthsSpan(1)];
    for (let k = 1; k <= 4; k++) {
      const span = spans[k - 1]!;
      if (c.tf > spanMs(span) + 1) {
        c.set(k, ta.nan(n));
        continue;
      }
      const { a, map } = aggregate(d, spanKeys(d.t, span));
      c.set(k, pivotPerBar(a, map));
    }
    const chars = ['8', 'd', 'w', 'm'];
    for (let k = 1; k <= 4; k++) c.draw.shape(k, SH_CHAR, LOC_ABSOLUTE, SZ_TINY, chars[k - 1]!, 0);
  },
});
`;export{o as default};
