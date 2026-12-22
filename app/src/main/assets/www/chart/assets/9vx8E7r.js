const n=`// Auto Trend Detector (chp_trenddetector). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/patterns/chart.rs calc_trend_detector.
import { EXT_RIGHT, LBL_DOWN, SZ_SMALL, YL_PRICE } from '../../draw';
import { fmax, satSub } from '../../num';
import { indicator, color, int, line, obj, rgb, rgba } from '../../sdk';
import * as ta from '../../ta';
import { fade } from '../../util';
import { lnAt, lnOf, SCAN, WHITE } from './_lib';
import { swings, type Pt } from './_zigzag';

/** trend_of: the trend of the last swings: higher highs and lows (1), lower ones (-1), else
 * a range (0). */
function trendOf(z: Pt[]): number {
  const hs = z.filter((p) => p.high);
  const ls = z.filter((p) => !p.high);
  if (hs.length < 2 || ls.length < 2) return 0;
  const h1 = hs[hs.length - 2]!.price;
  const h2 = hs[hs.length - 1]!.price;
  const l1 = ls[ls.length - 2]!.price;
  const l2 = ls[ls.length - 1]!.price;
  if (h2 > h1 && l2 > l1) return 1;
  if (h2 < h1 && l2 < l1) return -1;
  return 0;
}

export default indicator({
  id: 'chp_trenddetector', name: 'Auto Trend Detector', overlay: true, calculation: false,
  inputs: {
    length: int('Pivot Length', 10, { min: 2, max: 100 }),
    upColor: color('Uptrend', rgb(0x089981), { group: 'Colors' }),
    rangeColor: color('Range', rgb(0x787b86), { group: 'Colors' }),
    downColor: color('Downtrend', rgb(0xf23645), { group: 'Colors' }),
  },
  plots: {
    objects: line('', rgba(0x000000, 0), { internal: true }),
  },
  objects: {
    lines: obj('Lines', 'lines'),
    fills: obj('Fills', 'fills'),
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/patterns/chart.rs calc_trend_detector.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    c.set('objects', ta.nan(n));
    const len = Math.max(c.i('length'), 2);
    if (n < 2 * len + 3) return;
    const z = swings(d, len, len, satSub(n, SCAN));
    if (z.length < 4) return;
    const t = trendOf(z);
    const col = [c.color('downColor'), c.color('rangeColor'), c.color('upColor')][t + 1]!;
    const hs = z.filter((p) => p.high);
    const ls = z.filter((p) => !p.high);
    const up = lnOf(hs[hs.length - 2]!, hs[hs.length - 1]!);
    const dn = lnOf(ls[ls.length - 2]!, ls[ls.length - 1]!);
    const a = Math.min(hs[hs.length - 2]!.bar, ls[ls.length - 2]!.bar);
    const e = n - 1;
    const o = c.draw;
    o.group(1);
    o.polyline([[a, lnAt(up, a)], [e, lnAt(up, e)], [e, lnAt(dn, e)], [a, lnAt(dn, a)]], true, 0, fade(col, 12), 1, 0);
    o.group(0);
    for (const l of [up, dn]) o.line({ bar1: a, price1: lnAt(l, a), bar2: e, price2: lnAt(l, e), extend: EXT_RIGHT, color: col, width: 2, style: 0 });
    o.group(2);
    const x = (a + e) / 2;
    const text = ['Downtrend', 'Range', 'Uptrend'][t + 1]!;
    o.label({ bar: x, price: fmax(lnAt(up, x), lnAt(dn, x)), yloc: YL_PRICE, style: LBL_DOWN, color: col, text_color: WHITE, size: SZ_SMALL, text });
  },
});
`;export{n as default};
