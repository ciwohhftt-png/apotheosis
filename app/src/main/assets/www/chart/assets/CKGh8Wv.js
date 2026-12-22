const n=`// Gaps (gaps). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/indb.rs calc_gaps.
import { EXT_NONE, EXT_RIGHT, POS_BOTTOM_RIGHT, SZ_NORMAL } from '../../draw';
import { satSub } from '../../num';
import { indicator, bool, color, float, int, line, obj, on, rgb, rgba } from '../../sdk';
import * as ta from '../../ta';
import { WHITE } from './_lib';

const NO_GAPS = 'No gaps found on the current chart.\\nThe cause could be that some exchanges align the open of new bars on the close of the previous one, resulting in charts with no gaps. Alternatively, your Minimal Deviation might be too high.';

export default indicator({
  id: 'gaps', name: 'Gaps', overlay: true, calculation: false,
  inputs: {
    partial: bool('Close Gaps Partially', false, { tip: 'When a bar enters a gap without covering it, the covered part closes and the rest keeps extending.' }),
    maxGaps: int('Max Number of Gaps', 15, { max: 500, legend: false }),
    minDev: float('Minimal Deviation (%)', 30, { min: 0, max: 1000000, legend: false, tip: 'The smallest gap shown, as a percentage of the average bar range (high - low) of the last 14 bars.' }),
    limitTrail: bool('Cap the gap trail length (bars)', false, { inline: 'trail' }),
    trailLen: int('', 300, { legend: false, inline: 'trail', when: on('limitTrail') }),
    upBorder: color('Up Gaps', rgb(0x4caf50), { group: 'Border and fill colors', inline: 'up' }),
    upFill: color('', rgba(0x4caf50, 15), { group: 'Border and fill colors', inline: 'up' }),
    downBorder: color('Down Gaps', rgb(0xf23645), { group: 'Border and fill colors', inline: 'down' }),
    downFill: color('', rgba(0xf23645, 15), { group: 'Border and fill colors', inline: 'down' }),
  },
  plots: {
    objects: line('', rgba(0x000000, 0), { internal: true }),
  },
  objects: {
    boxes: obj('Boxes', 'boxes'),
    tables: obj('Tables', 'tables'),
  },
  ready: true,
  // Ported from studies/src/indb.rs calc_gaps.
  // Up gap when a bar's low is above the previous high, down gap when its high is below the
  // previous low, at least Minimal Deviation % of the average range of the last 14 bars. A
  // gap box extends until a bar enters it (fully closed), or with Close Gaps Partially the
  // uncovered part keeps extending. Max Number of Gaps keeps the newest; the trail limit
  // closes a gap after that many bars.
  calcRaw(c) {
    c.set('objects', ta.nan(c.n));
    const d = c.d;
    const n = c.n;
    const partial = c.b('partial');
    const maxGaps = c.i('maxGaps');
    const minDev = c.f('minDev') / 100;
    const trail = c.b('limitTrail') ? c.i('trailLen') : null;
    const ub = c.color('upBorder');
    const uf = c.color('upFill');
    const db = c.color('downBorder');
    const df = c.color('downFill');
    const rng = new Float64Array(n);
    for (let i = 0; i < n; i++) rng[i] = d.h[i]! - d.l[i]!;
    const avg = ta.sma(rng, 14);
    // Boxes: right is null while the gap is open; id counts the gaps found.
    const boxes = [];
    const open = [];
    let gid = 0;
    for (let i = 1; i < n; i++) {
      // Existing gaps first: the bar that opens a gap does not close it.
      let k = 0;
      while (k < open.length) {
        const g = open[k]!;
        const expired = trail !== null && i - g.start >= trail;
        const enter = g.up ? d.l[i]! < g.hi : d.h[i]! > g.lo;
        const cover = g.up ? d.l[i]! <= g.lo : d.h[i]! >= g.hi;
        if (expired || (enter && (cover || !partial))) {
          boxes.push({ up: g.up, top: g.hi, bottom: g.lo, left: g.start, right: i, id: g.id });
          open.splice(k, 1);
          continue;
        }
        if (enter) {
          // The covered part closes here; the rest continues.
          boxes.push({ up: g.up, top: g.hi, bottom: g.lo, left: g.start, right: i, id: g.id });
          if (g.up) g.hi = d.l[i]!;
          else g.lo = d.h[i]!;
          g.start = i;
        }
        k += 1;
      }
      const min = minDev * avg[i]!;
      if (!Number.isFinite(min)) continue;
      if (d.l[i]! > d.h[i - 1]! && d.l[i]! - d.h[i - 1]! >= min) {
        open.push({ up: true, lo: d.h[i - 1]!, hi: d.l[i]!, start: i - 1, id: gid });
        gid += 1;
      } else if (d.h[i]! < d.l[i - 1]! && d.l[i - 1]! - d.h[i]! >= min) {
        open.push({ up: false, lo: d.h[i]!, hi: d.l[i - 1]!, start: i - 1, id: gid });
        gid += 1;
      }
    }
    for (const g of open) boxes.push({ up: g.up, top: g.hi, bottom: g.lo, left: g.start, right: null, id: g.id });
    // The newest gaps only.
    const keepFrom = satSub(gid, maxGaps);
    c.draw.group(0);
    for (const b of boxes) {
      if (b.id < keepFrom) continue;
      c.draw.boxed({
        left: b.left,
        top: b.top,
        right: b.right ?? satSub(n, 1),
        bottom: b.bottom,
        border: b.up ? ub : db,
        border_width: 1,
        bg: b.up ? uf : df,
        extend: b.right === null ? EXT_RIGHT : EXT_NONE,
      });
    }
    c.draw.group(1);
    if (gid === 0 && n > 0) {
      c.draw.table({
        position: POS_BOTTOM_RIGHT,
        cols: 1,
        rows: 1,
        size: SZ_NORMAL,
        cells: [{ col: 0, row: 0, text: NO_GAPS, bg: rgb(0x0f0f0f), color: WHITE }],
      });
    }
  },
});
`;export{n as default};
