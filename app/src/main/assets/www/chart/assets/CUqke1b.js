const n=`// Auto Fib Retracement (autofibret). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/auto.rs calc_fib_ret.
import { indicator, bool, choice, color, float, int, line, obj, on, rgb, rgba, LS_DASHED } from '../../sdk';
import { fmax } from '../../num';
import * as ta from '../../ta';
import { zigzag } from '../chart/_zigzag';
import { FIB_LEVELS, TREND_GRAY, fibDraw, levels } from './_lib';

export default indicator({
  id: 'autofibret', name: 'Auto Fib Retracement', overlay: true, calculation: false,
  inputs: {
    deviation: float('Deviation', 3, { min: 0, max: 100, tip: 'Deviation is a multiplier that affects how much the price should deviate from the previous pivot for the bar to become a new pivot.' }),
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
  // Ported from studies/src/patterns/auto.rs calc_fib_ret.
  calcRaw(c) {
    c.set('objects', ta.nan(c.n));
    const z = zigzag(c.d, c.f('deviation'), c.i('depth'));
    if (z.length < 2) return;
    const a = z[z.length - 2]!;
    const b = z[z.length - 1]!;
    // Level 0 at the newer point, 1 at the older one (the drawing tool's retracement);
    // Reverse swaps them.
    const lo = c.b('reverse') ? b.price : a.price;
    const hi = c.b('reverse') ? a.price : b.price;
    const rows = levels(c, FIB_LEVELS).map((r) => ({ level: r.level, price: hi - (hi - lo) * r.level, color: r.color }));
    // The dashed trend line between the two points.
    c.draw.group(0);
    c.draw.line({ bar1: a.bar, price1: a.price, bar2: b.bar, price2: b.price, color: TREND_GRAY, width: 1, style: LS_DASHED });
    const x1 = c.b('extendRight') ? c.n - 1 : b.bar;
    fibDraw(c, rows, a.bar, fmax(x1, b.bar));
  },
});
`;export{n as default};
