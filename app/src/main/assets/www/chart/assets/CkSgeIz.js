const i=`// Zig Zag (zigzag). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_zigzag.
import { fmax, idiv, satSub } from '../../num';
import { indicator, bool, float, int, line, rgb } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'zigzag', name: 'Zig Zag', overlay: true, calculation: false,
  inputs: {
    deviation: float('Move needed to reverse (%)', 5, { min: 0.00001, max: 100, step: 0.5 }),
    depth: int('Pivot legs', 10, { min: 2, max: 500 }),
    extend: bool('Extend to last bar', true),
  },
  plots: {
    zigzag: line('Zig Zag', rgb(0x2962ff), { width: 2, legend: false, chip: false }),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_zigzag.
  // Swing points: pivots with depth / 2 bars on each side, kept when the move from the previous
  // swing is at least \`deviation\` percent; a new extreme of the same kind replaces the previous
  // one. Only swing bars carry values; the plot connects them.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    const dev = c.f('deviation');
    const half = Math.max(idiv(c.i('depth'), 2), 1);
    const out = ta.nan(n);
    const pts: { bar: number; price: number; high: boolean }[] = [];
    const visit = (i: number, price: number, high: boolean) => {
      const last = pts[pts.length - 1];
      if (!last) pts.push({ bar: i, price, high });
      else if (last.high === high) {
        if ((high && price > last.price) || (!high && price < last.price)) pts[pts.length - 1] = { bar: i, price, high };
      } else if ((Math.abs(price - last.price) / fmax(Math.abs(last.price), 1e-12)) * 100 >= dev) pts.push({ bar: i, price, high });
    };
    for (let i = half; i < satSub(n, half); i++) {
      const hi = d.h[i]!;
      const lo = d.l[i]!;
      // Rust's \`.all()\` over bars i - half ..= i + half, which stops at the first bar that
      // fails. The comparisons are exact and have no side effects, so any order gives the
      // same answer: going out from bar i (bar i itself first: NaN fails) meets a failing
      // neighbour sooner than a left-to-right scan, ~5x faster at depth 500.
      let isHigh = !Number.isNaN(hi);
      for (let s = 1; isHigh && s <= half; s++) isHigh = d.h[i - s]! <= hi && d.h[i + s]! <= hi;
      let isLow = !Number.isNaN(lo);
      for (let s = 1; isLow && s <= half; s++) isLow = d.l[i - s]! >= lo && d.l[i + s]! >= lo;
      if (isHigh) visit(i, hi, true);
      if (isLow) visit(i, lo, false);
    }
    for (const p of pts) out[p.bar] = p.price;
    const last = pts[pts.length - 1];
    if (c.b('extend') && n > 0 && last && last.bar < n - 1) out[n - 1] = d.c[n - 1]!;
    c.set('zigzag', out);
  },
});
`;export{i as default};
