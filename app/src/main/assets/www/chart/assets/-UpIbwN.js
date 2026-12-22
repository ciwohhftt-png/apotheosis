const n=`// Correlation Coefficient (corrcoef). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/cross.rs calc_correlation.
import { indicator, band, int, line, rgb, rgba, source, symbol } from '../../sdk';
import * as ta from '../../ta';
import { align } from './_lib';

/** correlation: Pearson correlation over a rolling window, (avg(ab) - avg(a) avg(b)) /
 * sqrt(var(a) var(b)) with population moments; NaN while the window is short or holds a NaN. */
function correlation(a: ArrayLike<number>, b: ArrayLike<number>, len: number) {
  const n = Math.min(a.length, b.length);
  const out = ta.nan(n);
  if (len < 2) return out;
  let sa = 0, sb = 0, sab = 0, saa = 0, sbb = 0;
  let bad = 0;
  // fmax(x, 0), powi(q, 2) and clamp(r, -1, 1) are written out: the loop runs cold on first use.
  for (let i = 0; i < n; i++) {
    const x = a[i]!;
    const y = b[i]!;
    if (Number.isFinite(x) && Number.isFinite(y)) {
      sa += x;
      sb += y;
      sab += x * y;
      saa += x * x;
      sbb += y * y;
    } else bad += 1;
    if (i >= len) {
      const k = i - len;
      const u = a[k]!;
      const w = b[k]!;
      if (Number.isFinite(u) && Number.isFinite(w)) {
        sa -= u;
        sb -= w;
        sab -= u * w;
        saa -= u * u;
        sbb -= w * w;
      } else bad -= 1;
    }
    if (i + 1 >= len && bad === 0) {
      const m = len;
      const ma = sa / m;
      const mb = sb / m;
      const cov = sab / m - ma * mb;
      const xa = saa / m - ma * ma;
      const xb = sbb / m - mb * mb;
      const va = xa > 0 ? xa : 0;
      const vb = xb > 0 ? xb : 0;
      const den = Math.sqrt(va * vb);
      // Rounding noise on a flat window divides by ~0: no value.
      const q = Math.abs(ma) + Math.abs(mb) + 1;
      if (den > 1e-12 * (q * q)) {
        let r = cov / den;
        if (r < -1) r = -1;
        if (r > 1) r = 1;
        out[i] = r;
      }
    }
  }
  return out;
}

/** The feed's values on the chart's bars (NaN where it has none yet). A function of its
 * own: a loop inside calcRaw gets on-stack replaced, and V8 then leaves that code at the
 * statement after the loop on every later call. */
function aligned(fs: ArrayLike<number>, at: Int32Array) {
  const b = ta.nan(at.length);
  for (let i = 0; i < at.length; i++) {
    const j = at[i]!;
    if (j >= 0) b[i] = fs[j]!;
  }
  return b;
}

export default indicator({
  id: 'corrcoef', name: 'Correlation Coefficient', short: 'CC', precision: 2, calculation: false, confirm: true,
  inputs: {
    symbol: symbol('Symbol', 'ETHUSDT'),
    source: source('Source', 'close'),
    length: int('Length', 20, { min: 2, max: 5000 }),
  },
  plots: {
    correlation: line('Correlation', rgb(0x2962ff)),
  },
  bands: {
    upper: band('Level', 1, rgb(0x808080)),
    zero: band('Level', 0, rgba(0x787b86, 50)),
    lower: band('Level', -1, rgb(0x808080)),
  },
  ready: true,
  // Ported from studies/src/cross.rs calc_correlation.
  // The chart's source against the other symbol's (feed 0, aligned by bar time).
  calcRaw(c) {
    const a = c.src('source');
    const feed = c.feed(0);
    if (!feed) {
      c.set('correlation', ta.nan(c.n));
      return;
    }
    const f = feed.bars;
    const fs = ta.source(f, Math.min(c.e('source'), 7));
    c.set('correlation', correlation(a, aligned(fs, align(f.t, c.d.t)), c.i('length')));
  },
});
`;export{n as default};
