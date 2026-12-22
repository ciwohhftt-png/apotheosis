const n=`// Williams Fractals (fractals). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/indb.rs calc_fractals.
import { LOC_ABOVE, LOC_BELOW, SH_TRIANGLE_DOWN, SH_TRIANGLE_UP, SZ_NORMAL } from '../../draw';
import { indicator, int, rgb, shape } from '../../sdk';

/** fractal: Williams fractal of \`n\` periods at bar p: its high above the n bars after it
 * and above the n bars before it, where up to 4 equal highs right before it are skipped
 * (the reference's frontier rule); lows mirrored when \`up\` is false. */
function fractal(src: ArrayLike<number>, p: number, n: number, up: boolean): boolean {
  if (p + n >= src.length || !Number.isFinite(src[p])) return false;
  const v = src[p]!;
  const lt = (x: number) => (up ? x < v : x > v);
  const le = (x: number) => (up ? x <= v : x >= v);
  for (let i = 1; i <= n; i++) if (!lt(src[p + i]!)) return false;
  // Before p: n strictly lower bars, after up to 4 equal-or-lower ones.
  for (let eq = 0; eq <= 4; eq++) {
    if (p < n + eq) continue;
    let ok = true;
    for (let k = 1; k <= eq && ok; k++) ok = le(src[p - k]!);
    for (let i = 1; i <= n && ok; i++) ok = lt(src[p - eq - i]!);
    if (ok) return true;
  }
  return false;
}

export default indicator({
  id: 'fractals', name: 'Williams Fractals', short: 'Fractals', overlay: true, precision: 0, calculation: false,
  inputs: {
    periods: int('Periods', 2, { min: 2, max: 5000 }),
  },
  plots: {
    down: shape('Shapes', rgb(0xf44336), { chip: false, shape: 'triangledown', location: 'belowbar' }),
    up: shape('Shapes', rgb(0x009688), { chip: false, shape: 'triangleup', location: 'abovebar' }),
  },
  ready: true,
  // Ported from studies/src/indb.rs calc_fractals.
  // The value at bar i is 1 for a fractal at bar i - periods (the plots move left by it).
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    const per = c.i('periods');
    const down = new Float64Array(n);
    const up = new Float64Array(n);
    for (let i = per; i < n; i++) {
      down[i] = fractal(d.l, i - per, per, false) ? 1 : 0;
      up[i] = fractal(d.h, i - per, per, true) ? 1 : 0;
    }
    c.set('down', down);
    c.set('up', up);
    c.shift('down', -per);
    c.shift('up', -per);
    c.draw.shape(c.p('down'), SH_TRIANGLE_DOWN, LOC_BELOW, SZ_NORMAL, '', 0);
    c.draw.shape(c.p('up'), SH_TRIANGLE_UP, LOC_ABOVE, SZ_NORMAL, '', 0);
  },
});
`;export{n as default};
