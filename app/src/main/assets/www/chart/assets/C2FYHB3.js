const n=`// Auto Pitchfork (autopitchfork). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/auto.rs calc_pitchfork.
import { indicator, bool, choice, color, float, int, line, obj, on, rgb, rgba } from '../../sdk';
import { EXT_BOTH, EXT_RIGHT, LS_DASHED, LS_DOTTED } from '../../draw';
import { asU32, clamp, fmax, roundAway } from '../../num';
import * as ta from '../../ta';
import { fade } from '../../util';
import { zigzag } from '../chart/_zigzag';
import { FIXED_DEVIATION } from './_lib';

/** Level rows: show<k>, level<k>, color<k>, width<k>, style<k>. */
const PF_LEVELS = 9;

/** style_of: the line style of a Solid / Dashed / Dotted choice. */
function styleOf(k: number) {
  return k === 1 ? LS_DASHED : k === 2 ? LS_DOTTED : 0;
}

/** along: the point at bar x on the line through p (x bar, y price) with \`slope\` (price per bar). */
function along(p: { x: number; y: number }, slope: number, x: number) {
  return { x, y: p.y + slope * (x - p.x) };
}

export default indicator({
  id: 'autopitchfork', name: 'Auto Pitchfork', overlay: true, calculation: false,
  inputs: {
    depth: int('Depth', 10, { min: 2, max: 500, tip: 'The minimum number of bars that will be taken into account when calculating the indicator.' }),
    type: choice('Type', ['Original', 'Schiff', 'Modified Schiff', 'Inside'], 'Original'),
    bgTransp: int('Background Transparency', 85, { min: 0, max: 100, legend: false }),
    extendLeft: bool('Extend left', false),
    median: color('Median line', rgb(0x2962ff), { inline: 'med' }),
    medianWidth: int('', 1, { max: 4, legend: false, inline: 'med' }),
    medianStyle: choice('', ['Solid', 'Dashed', 'Dotted'], 'Solid', { legend: false, inline: 'med' }),
    pocket: bool('Background only inside the 0.5 lines', true),
    show0: bool('', false, { inline: 'lv0' }),
    level0: float('', 0.25, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv0', when: on('show0') }),
    color0: color('', rgb(0x787b86), { inline: 'lv0', when: on('show0') }),
    width0: int('', 1, { max: 4, legend: false, inline: 'lv0', when: on('show0') }),
    style0: choice('', ['Solid', 'Dashed', 'Dotted'], 'Solid', { legend: false, inline: 'lv0', when: on('show0') }),
    show1: bool('', false, { inline: 'lv1' }),
    level1: float('', 0.382, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv1', when: on('show1') }),
    color1: color('', rgb(0x787b86), { inline: 'lv1', when: on('show1') }),
    width1: int('', 1, { max: 4, legend: false, inline: 'lv1', when: on('show1') }),
    style1: choice('', ['Solid', 'Dashed', 'Dotted'], 'Solid', { legend: false, inline: 'lv1', when: on('show1') }),
    show2: bool('', true, { inline: 'lv2' }),
    level2: float('', 0.5, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv2', when: on('show2') }),
    color2: color('', rgb(0x2962ff), { inline: 'lv2', when: on('show2') }),
    width2: int('', 1, { max: 4, legend: false, inline: 'lv2', when: on('show2') }),
    style2: choice('', ['Solid', 'Dashed', 'Dotted'], 'Solid', { legend: false, inline: 'lv2', when: on('show2') }),
    show3: bool('', false, { inline: 'lv3' }),
    level3: float('', 0.618, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv3', when: on('show3') }),
    color3: color('', rgb(0x787b86), { inline: 'lv3', when: on('show3') }),
    width3: int('', 1, { max: 4, legend: false, inline: 'lv3', when: on('show3') }),
    style3: choice('', ['Solid', 'Dashed', 'Dotted'], 'Solid', { legend: false, inline: 'lv3', when: on('show3') }),
    show4: bool('', false, { inline: 'lv4' }),
    level4: float('', 0.75, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv4', when: on('show4') }),
    color4: color('', rgb(0x787b86), { inline: 'lv4', when: on('show4') }),
    width4: int('', 1, { max: 4, legend: false, inline: 'lv4', when: on('show4') }),
    style4: choice('', ['Solid', 'Dashed', 'Dotted'], 'Solid', { legend: false, inline: 'lv4', when: on('show4') }),
    show5: bool('', true, { inline: 'lv5' }),
    level5: float('', 1, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv5', when: on('show5') }),
    color5: color('', rgb(0x787b86), { inline: 'lv5', when: on('show5') }),
    width5: int('', 1, { max: 4, legend: false, inline: 'lv5', when: on('show5') }),
    style5: choice('', ['Solid', 'Dashed', 'Dotted'], 'Solid', { legend: false, inline: 'lv5', when: on('show5') }),
    show6: bool('', false, { inline: 'lv6' }),
    level6: float('', 1.5, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv6', when: on('show6') }),
    color6: color('', rgb(0x787b86), { inline: 'lv6', when: on('show6') }),
    width6: int('', 1, { max: 4, legend: false, inline: 'lv6', when: on('show6') }),
    style6: choice('', ['Solid', 'Dashed', 'Dotted'], 'Solid', { legend: false, inline: 'lv6', when: on('show6') }),
    show7: bool('', false, { inline: 'lv7' }),
    level7: float('', 1.75, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv7', when: on('show7') }),
    color7: color('', rgb(0x787b86), { inline: 'lv7', when: on('show7') }),
    width7: int('', 1, { max: 4, legend: false, inline: 'lv7', when: on('show7') }),
    style7: choice('', ['Solid', 'Dashed', 'Dotted'], 'Solid', { legend: false, inline: 'lv7', when: on('show7') }),
    show8: bool('', false, { inline: 'lv8' }),
    level8: float('', 2, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv8', when: on('show8') }),
    color8: color('', rgb(0x787b86), { inline: 'lv8', when: on('show8') }),
    width8: int('', 1, { max: 4, legend: false, inline: 'lv8', when: on('show8') }),
    style8: choice('', ['Solid', 'Dashed', 'Dotted'], 'Solid', { legend: false, inline: 'lv8', when: on('show8') }),
  },
  plots: {
    objects: line('', rgba(0x000000, 0), { internal: true }),
  },
  objects: {
    lines: obj('Lines', 'lines'),
    fills: obj('Background', 'fills'),
  },
  ready: true,
  // Ported from studies/src/patterns/auto.rs calc_pitchfork.
  calcRaw(c) {
    const n = c.n;
    c.set('objects', ta.nan(n));
    const z = zigzag(c.d, FIXED_DEVIATION, c.i('depth'));
    if (z.length < 3) return;
    const a = z[z.length - 3]!;
    const b = z[z.length - 2]!;
    const p = z[z.length - 1]!;
    // Points as x (bar) and y (price).
    const pa = { x: a.bar, y: a.price };
    const pb = { x: b.bar, y: b.price };
    const pc = { x: p.bar, y: p.price };
    const m = { x: (pb.x + pc.x) / 2, y: (pb.y + pc.y) / 2 };
    // The four types move the median's origin, as the pitchfork drawing tools do: Original
    // point 1, Schiff (x1, middle of y1 and y2), Modified Schiff the middle of 1-2, Inside the
    // middle of point 1 and the middle of 2-3; the median runs through the middle of 2-3.
    const type = c.e('type');
    const origin =
      type === 1 ? { x: pa.x, y: (pa.y + pb.y) / 2 }
      : type === 2 ? { x: (pa.x + pb.x) / 2, y: (pa.y + pb.y) / 2 }
      : type === 3 ? { x: (pa.x + m.x) / 2, y: (pa.y + m.y) / 2 }
      : pa;
    if (Math.abs(m.x - origin.x) < 1e-9) return;
    const slope = (m.y - origin.y) / (m.x - origin.x);
    // Lines run from their start to the last bar, then on to the pane edge.
    const end = fmax(n - 1, m.x + 1);
    const ext = c.b('extendLeft') ? EXT_BOTH : EXT_RIGHT;
    const median = c.color('median');
    const mw = fmax(c.f('medianWidth'), 1);
    const ms = styleOf(c.e('medianStyle'));
    // The levels that are on, sorted by ratio (a stable sort).
    const lv = [];
    for (let k = 0; k < PF_LEVELS; k++) {
      if (!c.b('show' + k)) continue;
      const level = { ratio: c.f('level' + k), color: c.color('color' + k), width: fmax(c.f('width' + k), 1), style: styleOf(c.e('style' + k)) };
      if (Number.isFinite(level.ratio)) lv.push(level);
    }
    lv.sort((u, v) => u.ratio - v.ratio);
    const alpha = asU32(roundAway(100 - clamp(c.f('bgTransp'), 0, 100)));
    // Background only inside the 0.5 lines (the bands out to ratio 0.5 either way).
    const pocket = c.b('pocket');
    // The prongs: from the middle of 2-3 toward point 2 and point 3.
    const hb = { x: pb.x - m.x, y: pb.y - m.y };
    const hc = { x: pc.x - m.x, y: pc.y - m.y };
    if (alpha > 0) {
      c.draw.group(1);
      for (const h of [hb, hc]) {
        let prev = m;
        for (const l of lv) {
          const q = { x: m.x + h.x * l.ratio, y: m.y + h.y * l.ratio };
          const q1 = along(q, slope, end);
          const p1 = along(prev, slope, end);
          if (!pocket || Math.abs(l.ratio) <= 0.5) c.draw.polyline([[prev.x, prev.y], [q.x, q.y], [q1.x, q1.y], [p1.x, p1.y]], true, 0, fade(l.color, alpha), 1, 0);
          prev = q;
        }
      }
    }
    c.draw.group(0);
    const e = along(m, slope, end);
    c.draw.line({ bar1: origin.x, price1: origin.y, bar2: e.x, price2: e.y, extend: ext, color: median, width: mw, style: ms });
    if (origin.x !== pa.x || origin.y !== pa.y) {
      c.draw.line({ bar1: pa.x, price1: pa.y, bar2: origin.x, price2: origin.y, color: median, width: 1, style: LS_DASHED });
    }
    c.draw.line({ bar1: pb.x, price1: pb.y, bar2: pc.x, price2: pc.y, color: median, width: mw, style: ms });
    for (const l of lv) {
      for (const h of [hb, hc]) {
        const q = { x: m.x + h.x * l.ratio, y: m.y + h.y * l.ratio };
        const e = along(q, slope, fmax(end, q.x + 1));
        c.draw.line({ bar1: q.x, price1: q.y, bar2: e.x, price2: e.y, extend: ext, color: l.color, width: l.width, style: l.style });
      }
    }
  },
});
`;export{n as default};
