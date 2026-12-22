const n=`// Auto Fib Extension (autofibext). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/auto.rs calc_fib_ext.
import { indicator, bool, choice, color, float, int, line, obj, on, rgb, rgba, LS_DASHED } from '../../sdk';
import { fmax } from '../../num';
import * as ta from '../../ta';
import { zigzag } from '../chart/_zigzag';
import { FIB_LEVELS, FIXED_DEVIATION, LEG1, LEG2, fibDraw, levels } from './_lib';

export default indicator({
  id: 'autofibext', name: 'Auto Fib Extension', overlay: true, calculation: false,
  inputs: {
    depth: int('Depth', 10, { min: 2, max: 500, tip: 'The minimum number of bars that will be taken into account when calculating the indicator.' }),
    reverse: bool('Reverse', false),
    extendLeft: bool('Extend Left    |    Extend Right', false, { inline: 'ext' }),
    extendRight: bool('', true, { inline: 'ext' }),
    prices: bool('Show Prices', true),
    levels: bool('Show Levels', true, { inline: 'lvfmt' }),
    format: choice('', ['Values', 'Percent'], 'Values', { legend: false, inline: 'lvfmt' }),
    labelsPos: choice('Labels Position', ['Left', 'Right'], 'Left', { legend: false }),
    bgTransp: int('Background Transparency', 85, { min: 0, max: 100, legend: false }),
    pocket: bool('Background only between 0.5 and 0.618', true),
    show0: bool('', true, { inline: 'lv0' }),
    level0: float('', 0, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv0', when: on('show0') }),
    color0: color('', rgb(0x787b86), { inline: 'lv0', when: on('show0') }),
    show1: bool('', true, { inline: 'lv0' }),
    level1: float('', 0.236, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv0', when: on('show1') }),
    color1: color('', rgb(0x787b86), { inline: 'lv0', when: on('show1') }),
    show2: bool('', true, { inline: 'lv1' }),
    level2: float('', 0.382, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv1', when: on('show2') }),
    color2: color('', rgb(0x787b86), { inline: 'lv1', when: on('show2') }),
    show3: bool('', true, { inline: 'lv1' }),
    level3: float('', 0.5, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv1', when: on('show3') }),
    color3: color('', rgb(0x2962ff), { inline: 'lv1', when: on('show3') }),
    show4: bool('', true, { inline: 'lv2' }),
    level4: float('', 0.618, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv2', when: on('show4') }),
    color4: color('', rgb(0x2962ff), { inline: 'lv2', when: on('show4') }),
    show5: bool('', false, { inline: 'lv2' }),
    level5: float('', 0.65, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv2', when: on('show5') }),
    color5: color('', rgb(0x787b86), { inline: 'lv2', when: on('show5') }),
    show6: bool('', true, { inline: 'lv3' }),
    level6: float('', 0.786, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv3', when: on('show6') }),
    color6: color('', rgb(0x787b86), { inline: 'lv3', when: on('show6') }),
    show7: bool('', true, { inline: 'lv3' }),
    level7: float('', 1, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv3', when: on('show7') }),
    color7: color('', rgb(0x787b86), { inline: 'lv3', when: on('show7') }),
    show8: bool('', false, { inline: 'lv4' }),
    level8: float('', 1.272, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv4', when: on('show8') }),
    color8: color('', rgb(0x787b86), { inline: 'lv4', when: on('show8') }),
    show9: bool('', false, { inline: 'lv4' }),
    level9: float('', 1.414, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv4', when: on('show9') }),
    color9: color('', rgb(0x787b86), { inline: 'lv4', when: on('show9') }),
    show10: bool('', true, { inline: 'lv5' }),
    level10: float('', 1.618, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv5', when: on('show10') }),
    color10: color('', rgb(0x2962ff), { inline: 'lv5', when: on('show10') }),
    show11: bool('', false, { inline: 'lv5' }),
    level11: float('', 1.65, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv5', when: on('show11') }),
    color11: color('', rgb(0x787b86), { inline: 'lv5', when: on('show11') }),
    show12: bool('', true, { inline: 'lv6' }),
    level12: float('', 2.618, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv6', when: on('show12') }),
    color12: color('', rgb(0x787b86), { inline: 'lv6', when: on('show12') }),
    show13: bool('', false, { inline: 'lv6' }),
    level13: float('', 2.65, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv6', when: on('show13') }),
    color13: color('', rgb(0x787b86), { inline: 'lv6', when: on('show13') }),
    show14: bool('', true, { inline: 'lv7' }),
    level14: float('', 3.618, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv7', when: on('show14') }),
    color14: color('', rgb(0x787b86), { inline: 'lv7', when: on('show14') }),
    show15: bool('', false, { inline: 'lv7' }),
    level15: float('', 3.65, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv7', when: on('show15') }),
    color15: color('', rgb(0x787b86), { inline: 'lv7', when: on('show15') }),
    show16: bool('', true, { inline: 'lv8' }),
    level16: float('', 4.236, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv8', when: on('show16') }),
    color16: color('', rgb(0x787b86), { inline: 'lv8', when: on('show16') }),
    show17: bool('', false, { inline: 'lv8' }),
    level17: float('', 4.618, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv8', when: on('show17') }),
    color17: color('', rgb(0x787b86), { inline: 'lv8', when: on('show17') }),
    show18: bool('', false, { inline: 'lv9' }),
    level18: float('', -0.236, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv9', when: on('show18') }),
    color18: color('', rgb(0x787b86), { inline: 'lv9', when: on('show18') }),
    show19: bool('', false, { inline: 'lv9' }),
    level19: float('', -0.382, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv9', when: on('show19') }),
    color19: color('', rgb(0x787b86), { inline: 'lv9', when: on('show19') }),
    show20: bool('', false, { inline: 'lv10' }),
    level20: float('', -0.618, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv10', when: on('show20') }),
    color20: color('', rgb(0x787b86), { inline: 'lv10', when: on('show20') }),
    show21: bool('', false, { inline: 'lv10' }),
    level21: float('', -0.65, { min: -1000, max: 1000, step: 0.001, legend: false, inline: 'lv10', when: on('show21') }),
    color21: color('', rgb(0x787b86), { inline: 'lv10', when: on('show21') }),
  },
  plots: {
    objects: line('', rgba(0x000000, 0), { internal: true }),
  },
  objects: {
    lines: obj('Lines', 'lines'),
    labels: obj('Pane labels', 'labels'),
    fills: obj('Background', 'fills'),
  },
  ready: true,
  // Ported from studies/src/patterns/auto.rs calc_fib_ext.
  calcRaw(c) {
    c.set('objects', ta.nan(c.n));
    const z = zigzag(c.d, FIXED_DEVIATION, c.i('depth'));
    if (z.length < 3) return;
    const a = z[z.length - 3]!;
    const b = z[z.length - 2]!;
    const p = z[z.length - 1]!;
    // Levels from the third point by the first move; Reverse measures the move against the
    // trend (from the second point back toward the first).
    const mv = c.b('reverse') ? a.price - b.price : b.price - a.price;
    const rows = levels(c, FIB_LEVELS).map((r) => ({ level: r.level, price: p.price + mv * r.level, color: r.color }));
    c.draw.group(0);
    c.draw.line({ bar1: a.bar, price1: a.price, bar2: b.bar, price2: b.price, color: LEG1, width: 1, style: LS_DASHED });
    c.draw.line({ bar1: b.bar, price1: b.price, bar2: p.bar, price2: p.price, color: LEG2, width: 1, style: LS_DASHED });
    // Lines from the second point's bar; without Extend Right to the third point plus the
    // first move's length.
    const x1 = c.b('extendRight') ? fmax(c.n - 1, p.bar + 1) : p.bar + fmax(Math.abs(b.bar - a.bar), 1);
    fibDraw(c, rows, b.bar, x1);
  },
});
`;export{n as default};
