const n=`// Elliott Wave Chart Pattern (chp_elliott). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/chart.rs calc_elliott.
import { LBL_DOWN, LBL_UP, LS_DOTTED, SZ_NORMAL, SZ_SMALL, YL_PRICE } from '../../draw';
import { fmax } from '../../num';
import { indicator, bool, choice, line, obj, on, rgb, rgba } from '../../sdk';
import * as ta from '../../ta';
import { priceDecimals, priceText } from '../../util';
import { PIVOT, swingPointsLen, xy, type XY } from './_lib';
import type { Pt } from './_zigzag';

const EW_COLOR = rgb(0x2962ff);
const EW_SUB = rgb(0x787b86);

/** wave: wave length from a to b in the pattern's direction (\`s\` = 1 up, -1 down): the
 * price change, or its percent of a's price (Length type Percent). */
function wave(a: Pt, b: Pt, s: number, pct: boolean): number {
  const d = (b.price - a.price) * s;
  return pct && a.price !== 0 ? (d / Math.abs(a.price)) * 100 : d;
}

/** impulse_ok: whether points w (2 to 6 of them) start a valid impulse: wave 2 retraces less
 * than wave 1, wave 3 passes wave 1's end, wave 4 stays beyond wave 1's end, wave 3 is not
 * the shortest of 1, 3, 5. */
function impulseOk(w: Pt[], s: number, pct: boolean): boolean {
  const len = (a: number, b: number) => wave(w[a]!, w[b]!, s, pct);
  const n = w.length;
  if (n < 2 || len(0, 1) <= 0) return false;
  if (n >= 3 && !(-len(1, 2) > 0 && -len(1, 2) < len(0, 1))) return false;
  if (n >= 4 && !(len(2, 3) > 0 && (w[3]!.price - w[1]!.price) * s > 0)) return false;
  if (n >= 5 && !(-len(3, 4) > 0 && (w[4]!.price - w[1]!.price) * s > 0)) return false;
  if (n >= 6) {
    const w1 = len(0, 1);
    const w3 = len(2, 3);
    const w5 = len(4, 5);
    if (w5 <= 0 || (w3 < w1 && w3 < w5)) return false;
  }
  return true;
}

/** zigzag_ok: whether points (2 to 4) after an impulse start a zigzag a b c: b shorter than
 * a, c beyond a's end. */
function zigzagOk(w: Pt[], s: number, pct: boolean): boolean {
  const n = w.length;
  if (n < 2 || wave(w[0]!, w[1]!, s, pct) >= 0) return false;
  if (n >= 3) {
    const a = -wave(w[0]!, w[1]!, s, pct);
    const b = wave(w[1]!, w[2]!, s, pct);
    if (!(b > 0 && b < a)) return false;
  }
  return n < 4 || (w[3]!.price - w[1]!.price) * s < 0;
}

/** A found wave pattern: (impulse, points). */
type Waves = [boolean, Pt[]];

/** elliott: Elliott waves on alternating points: impulses 0..5 and zigzags a b c right after
 * them. Bullish impulses start at a low (\`invert\` looks for the mirror); \`pct\` measures wave
 * lengths in percent (Length type). */
function elliott(z: Pt[], invert: boolean, pct: boolean): Waves[] {
  const up = !invert;
  const s = up ? 1 : -1;
  const out: Waves[] = [];
  let k = 0;
  while (k + 5 < z.length) {
    const w = z.slice(k, k + 6);
    if (w[0]!.high === up || !impulseOk(w, s, pct)) {
      k += 1;
      continue;
    }
    out.push([true, w]);
    if (k + 9 <= z.length) {
      const abc = z.slice(k + 5, k + 9);
      if (zigzagOk(abc, s, pct)) out.push([false, abc]);
    }
    k += 5;
  }
  return out;
}

/** elliott_open: the unfinished pattern at the end of the swings (In progress): an impulse of
 * 3 or 4 waves after the last complete pattern, or a zigzag of 2 waves right after a complete
 * impulse. */
function elliottOpen(z: Pt[], done: Waves[], invert: boolean, pct: boolean): Waves | null {
  const s = invert ? -1 : 1;
  const prev = done[done.length - 1];
  const prevEnd = prev && prev[1].length > 0 ? prev[1][prev[1].length - 1]!.bar : null;
  // A zigzag after the last impulse.
  if (prev && prev[0]) {
    const endBar = prev[1][5]!.bar;
    const e = z.findIndex((p) => p.bar === endBar);
    if (e >= 0) {
      const tail = z.slice(e);
      if (tail.length === 3 && zigzagOk(tail, s, pct)) return [false, tail];
    }
  }
  for (const len of [5, 4]) {
    if (z.length < len) continue;
    const w = z.slice(z.length - len);
    if (prevEnd !== null && w[0]!.bar < prevEnd) continue;
    if (w[0]!.high === invert && impulseOk(w, s, pct)) return [true, w];
  }
  return null;
}

/** projections: projected points of the waves still to come in an unfinished pattern: 0.382
 * for corrections, wave 5 = wave 1 after an extended wave 3 (> 1.618 x wave 1), else 0.618 x
 * the height of waves 1-3; wave c as long as wave a, in price and bars. */
function projections(impulse: boolean, pts: Pt[]): XY[] {
  const bars = (a: Pt, b: Pt) => fmax(Math.abs(b.bar - a.bar), 1);
  const out: XY[] = [];
  const last = pts[pts.length - 1];
  if (!last) return out;
  let at: XY = [last.bar, last.price];
  if (impulse && pts.length >= 4) {
    const p0 = pts[0]!, p1 = pts[1]!, p2 = pts[2]!, p3 = pts[3]!;
    const w1 = p1.price - p0.price;
    const w3 = p3.price - p2.price;
    if (pts.length === 4) {
      // Wave 4: 0.382 of wave 3 back, as long in bars as wave 2.
      at = [at[0] + bars(p1, p2), p3.price - 0.382 * w3];
      out.push(at);
    }
    const w5 = Math.abs(w3) > 1.618 * Math.abs(w1) ? w1 : 0.618 * (p3.price - p0.price);
    out.push([at[0] + bars(p0, p1), at[1] + w5]);
  } else if (!impulse && pts.length >= 2) {
    const a0 = pts[0]!, a1 = pts[1]!;
    out.push([at[0] + bars(a0, a1), last.price + (a1.price - a0.price)]);
  }
  return out;
}

/** EW_LEVELS: main waves on 21/21 swings labeled (1)…(5), (a)(b)(c); sub-waves on 5/5 swings
 * labeled 1…5, a b c. */
const EW_LEVELS: [number, boolean][] = [[21, true], [PIVOT, false]];

const NAMES = [['1', '2', '3', '4', '5'], ['a', 'b', 'c'], ['(1)', '(2)', '(3)', '(4)', '(5)'], ['(a)', '(b)', '(c)']];

export default indicator({
  id: 'chp_elliott', name: 'Elliott Wave Chart Pattern', overlay: true, calculation: false,
  inputs: {
    invert: bool('Invert pattern', false),
    progress: bool('In progress', false),
    lengthType: choice('Length type', ['Absolute', 'Percent'], 'Absolute', { legend: false }),
    projections: bool('Show projections', false, { when: on('progress') }),
  },
  plots: {
    objects: line('', rgba(0x000000, 0), { internal: true }),
  },
  objects: {
    lines: obj('Lines', 'lines'),
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/chart.rs calc_elliott.
  calcRaw(c) {
    const n = c.n;
    c.set('objects', ta.nan(n));
    if (n < 2 * PIVOT + 3) return;
    const invert = c.b('invert');
    const progress = c.b('progress');
    const pct = c.e('lengthType') === 1;
    const proj = c.b('projections');
    const dec = priceDecimals(c.d);
    const o = c.draw;
    for (const [len, main] of EW_LEVELS) {
      if (n < 2 * len + 3) continue;
      const [z, live] = swingPointsLen(c.d, len, progress);
      const found = elliott(z, invert, pct);
      const open = progress ? elliottOpen(z, found, invert, pct) : null;
      const openAt = found.length;
      if (open) found.push(open);
      const liveBar = live && z.length > 0 ? z[z.length - 1]!.bar : null;
      found.forEach(([impulse, pts], qPat) => {
        const names = NAMES[(main ? 2 : 0) + (impulse ? 0 : 1)]!;
        const line = pts.map(xy);
        const dotted = liveBar !== null && pts.length > 0 && pts[pts.length - 1]!.bar === liveBar;
        const col = impulse ? EW_COLOR : EW_SUB;
        const width = main ? 2 : 1;
        const size = main ? SZ_NORMAL : SZ_SMALL;
        o.group(0);
        if (dotted) {
          o.polyline(line.slice(0, line.length - 1), false, col, 0, width, 0);
          o.polyline(line.slice(line.length - 2), false, col, 0, width, LS_DOTTED);
        } else o.polyline(line, false, col, 0, width, 0);
        o.group(1);
        for (let q = 0; q + 1 < pts.length; q++) {
          const p = pts[q + 1]!;
          const prev = pts[q]!;
          const mv = p.price - prev.price;
          o.label({ bar: p.bar, price: p.price, yloc: YL_PRICE, style: p.high ? LBL_DOWN : LBL_UP, color: 0, text_color: col, size, text: names[q]! });
          let tip = names[q]! + ': ';
          if (pct && prev.price !== 0) tip += priceText((mv / prev.price) * 100, 2, true) + '%';
          else tip += priceText(mv, dec, true);
          o.tip(tip);
        }
        // Show projections: the waves still to come of the unfinished pattern, dotted, with
        // their marks.
        if (proj && qPat === openAt) {
          const ahead = projections(impulse, pts);
          o.group(0);
          o.polyline([line[line.length - 1]!, ...ahead], false, col, 0, width, LS_DOTTED);
          o.group(1);
          let high = pts.length > 0 && !pts[pts.length - 1]!.high;
          for (let q = 0; q < ahead.length; q++) {
            const name = names[pts.length - 1 + q];
            if (name === undefined) break;
            o.label({ bar: ahead[q]![0], price: ahead[q]![1], yloc: YL_PRICE, style: high ? LBL_DOWN : LBL_UP, color: 0, text_color: col, size, text: name });
            high = !high;
          }
        }
      });
    }
  },
});
`;export{n as default};
