const n=`// Auto Trendlines (autotrendlines). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/auto.rs calc_trendlines.
import { indicator, bool, choice, color, int, line, obj, rgb, rgba } from '../../sdk';
import { EXT_NONE, EXT_RIGHT, LBL_SHAPE, SH_CIRCLE, SZ_TINY, YL_PRICE } from '../../draw';
import { asI64, asUsize, fmax, satSub } from '../../num';
import * as ta from '../../ta';
import type { Bars } from '../../types';
import { alternateStep, pivots, swings, type Pt } from '../chart/_zigzag';

/** The last bars the lines are looked for in. */
const TL_BARS = 5000;

/** A trendline candidate between two pivots of the same kind: \`end\` is the bar it ends at
 * (breakout or the base end), \`open\` whether it runs on, \`touches\` the pivots near it. */
type Tl = { a: Pt; b: Pt; large: boolean; end: number; open: boolean; touches: number };

/** Tl::at: the line's price at bar x. */
function at(t: Tl, x: number) {
  return t.a.price + ((t.b.price - t.a.price) * (x - t.a.bar)) / (t.b.bar - t.a.bar);
}

/** size_zigzag: the swings of k/k pivots from bar \`from\`, dropping those whose neighbours
 * differ by no more than \`mult\` x ATR14 (merging the neighbours again). */
function sizeZigzag(d: Bars, from: number, k: number, mult: number, atr: Float64Array) {
  const out: Pt[] = [];
  for (const p of swings(d, k, k, from)) {
    const last = out[out.length - 1];
    if (last) {
      const a = fmax(atr[p.bar]!, atr[last.bar]!);
      if (last.high !== p.high && Number.isFinite(a) && Math.abs(p.price - last.price) <= mult * a) continue;
    }
    // Rust pushes and re-runs alternate over the whole list: the same as its step for p.
    alternateStep(out, p);
  }
  return out;
}

/** trendlines: every valid line of one size: large lines on 25/25 pivots more than 5 x ATR14
 * apart, small ones on 5/5 pivots more than 2 x ATR14 apart. */
function trendlines(d: Bars, large: boolean, breakout: number, from: number, atr: Float64Array) {
  const n = d.t.length;
  const z = large ? sizeZigzag(d, from, 25, 5, atr) : sizeZigzag(d, from, 5, 2, atr);
  const small = [];
  for (const bar of pivots(d.h, 3, 3, true, from)) small.push({ bar, high: true });
  for (const bar of pivots(d.l, 3, 3, false, from)) small.push({ bar, high: false });
  const out = [];
  for (let i = 0; i < z.length; i++) {
    const a = z[i]!;
    // The next pivot of the same kind: two steps on in the zigzag.
    const b = z[i + 2];
    if (!b) break;
    if (b.high !== a.high || b.bar <= a.bar) continue;
    const tl = { a, b, large, end: b.bar, open: false, touches: 0 };
    // beyond(j): the close of bar j beyond the line, at(tl, j) written out (a bar each).
    const cl = d.c;
    const pa = a.price;
    const dp = b.price - a.price;
    const xa = a.bar;
    const dx = b.bar - a.bar;
    const up = a.high;
    const beyond = (j: number) => (up ? cl[j]! > pa + (dp * (j - xa)) / dx : cl[j]! < pa + (dp * (j - xa)) / dx);
    // No close beyond the line inside its base part.
    let clean = true;
    for (let j = a.bar; j <= b.bar && clean; j++) clean = !beyond(j);
    if (!clean) continue;
    // Breakout: \`breakout\` closes in a row beyond the line after the base.
    let run = 0;
    let brk = -1;
    for (let j = b.bar + 1; j < n; j++) {
      if (beyond(j)) {
        run += 1;
        if (run >= breakout) {
          brk = j;
          break;
        }
      } else run = 0;
    }
    const base = b.bar - a.bar;
    const extEnd = brk < 0 ? n - 1 : brk;
    if (extEnd - b.bar > 2 * base) {
      // Too long an extension: the base part only.
      tl.end = b.bar;
    } else {
      tl.end = fmax(extEnd, b.bar);
      tl.open = brk < 0;
    }
    // Touches: 3/3 pivots of the line's side inside the touch area.
    const area = (fmax(atr[a.bar]!, 0) + fmax(atr[b.bar]!, 0)) / 4;
    for (const s of small) {
      if (s.high !== a.high || s.bar < a.bar || s.bar > tl.end) continue;
      const v = a.high ? d.h[s.bar]! : d.l[s.bar]!;
      if (Math.abs(v - at(tl, s.bar)) <= area) tl.touches += 1;
    }
    out.push(tl);
  }
  return out;
}

/** The sort key of best_lines: touches, length (x 1000 as i64), large, then minus the
 * slope (x 1e6 as i64): higher is better. */
function rank(t: Tl) {
  return { touches: t.touches, len: asI64((t.end - t.a.bar) * 1000), large: t.large ? 1 : 0, flat: asI64(-((Math.abs(t.b.price - t.a.price) / (t.b.bar - t.a.bar)) * 1e6)) };
}

/** Higher first. */
const desc = (u: number, v: number) => (u < v ? 1 : u > v ? -1 : 0);

/** best_lines: of lines whose base parts overlap by more than 30 %, keep the best: more
 * touches, then longer, then the larger size, then the flatter slope (a stable sort). */
function bestLines(lines: Tl[]) {
  // The keys once a line, not once a comparison (the same stable order).
  const ranked = lines.map((t) => ({ t, r: rank(t) }));
  ranked.sort(({ r: u }, { r: v }) => desc(u.touches, v.touches) || desc(u.len, v.len) || desc(u.large, v.large) || desc(u.flat, v.flat));
  const kept: Tl[] = [];
  for (const { t } of ranked) {
    const clash = kept.some((k) => {
      if (k.a.high !== t.a.high) return false;
      const s = Math.max(t.a.bar, k.a.bar);
      const e = Math.min(t.b.bar, k.b.bar);
      const shorter = Math.min(t.b.bar - t.a.bar, k.b.bar - k.a.bar);
      return e > s && e - s > 0.3 * shorter;
    });
    if (!clash) kept.push(t);
  }
  return kept;
}

export default indicator({
  id: 'autotrendlines', name: 'Auto Trendlines', overlay: true, calculation: false,
  inputs: {
    breakout: int('Bars to Breakout', 3, { max: 100 }),
    size: choice('Line Size', ['Small', 'Large', 'Both'], 'Both'),
    pivots: bool('Show Pivots', false),
    support: color('Support', rgb(0x4caf50), { group: 'Colors', inline: 'cols' }),
    resistance: color('Resistance', rgb(0xf23645), { group: 'Colors', inline: 'cols' }),
  },
  plots: {
    objects: line('', rgba(0x000000, 0), { internal: true }),
  },
  objects: {
    lines: obj('Lines', 'lines'),
    labels: obj('Pivots', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/auto.rs calc_trendlines.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    c.set('objects', ta.nan(n));
    if (n < 12) return;
    const from = satSub(n, TL_BARS);
    const atr = ta.atr(d, 14);
    const size = c.e('size');
    const brk = c.i('breakout');
    let lines: Tl[] = [];
    if (size !== 0) lines = bestLines(trendlines(d, true, brk, from, atr));
    if (size !== 1) {
      const large = lines.slice();
      // Small lines may not run inside a large line's touch area.
      for (const t of bestLines(trendlines(d, false, brk, from, atr))) {
        const inside = large.some((l) => {
          if (l.a.high !== t.a.high) return false;
          const area = (fmax(atr[l.a.bar]!, 0) + fmax(atr[l.b.bar]!, 0)) / 4;
          const s = Math.max(t.a.bar, l.a.bar);
          const e = Math.min(t.b.bar, asUsize(l.end));
          if (!(e > s)) return false;
          for (let j = s; j <= e; j++) if (!(Math.abs(at(t, j) - at(l, j)) <= area)) return false;
          return true;
        });
        if (!inside) lines.push(t);
      }
    }
    const sup = c.color('support');
    const res = c.color('resistance');
    c.draw.group(0);
    for (const t of lines) {
      c.draw.line({ bar1: t.a.bar, price1: t.a.price, bar2: t.end, price2: at(t, t.end), extend: t.open ? EXT_RIGHT : EXT_NONE, color: t.a.high ? res : sup, width: 2, style: 0 });
    }
    if (c.b('pivots')) {
      c.draw.group(1);
      for (const t of lines) {
        const color = t.a.high ? res : sup;
        for (const p of [t.a, t.b]) c.draw.label({ bar: p.bar, price: p.price, yloc: YL_PRICE, style: LBL_SHAPE + SH_CIRCLE, color, size: SZ_TINY });
      }
    }
  },
});
`;export{n as default};
