const n=`// Rob Booker - Knoxville Divergence (knoxville). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/indb.rs calc_knoxville.
import { indicator, int, line, obj, rgb, rgba } from '../../sdk';
import { satSub } from '../../num';
import * as ta from '../../ta';
import { isPivot } from './_lib';

// The per-bar loops live in small functions: V8 compiles those early, while a loop inside a
// big calcRaw ran slowly for its first few calls.

/** Momentum: the close minus the close \`mp\` bars back (NaN before). */
function momentum(c: ArrayLike<number>, n: number, mp: number): Float64Array {
  const mom = new Float64Array(n);
  for (let i = 0; i < n; i++) mom[i] = i >= mp ? c[i]! - c[i - mp]! : NaN;
  return mom;
}

/** The 2-2 pivots of the highs (\`high\`) or the lows, as flags. */
function pivotFlags(src: ArrayLike<number>, n: number, high: boolean): Uint8Array {
  const piv = new Uint8Array(n);
  for (let p = 0; p < n; p++) piv[p] = isPivot(src, p, 2, 2, high) ? 1 : 0;
  return piv;
}

/** The divergences on the highs (\`high\`) or the lows, as [swing bar, bar] pairs in bar order:
 * a bar with RSI over 70 (under 30) beyond the nearest confirmed swing point within \`back\`
 * bars while its momentum is not, and the most extreme bar since that point. */
function divergences(src: ArrayLike<number>, rsi: ArrayLike<number>, mom: ArrayLike<number>, n: number, back: number, high: boolean): number[] {
  const piv = pivotFlags(src, n, high);
  const out: number[] = [];
  for (let t = 0; t < n; t++) {
    const extreme = high ? rsi[t]! > 70 : rsi[t]! < 30;
    if (!extreme || !Number.isFinite(mom[t]!)) continue;
    // Nearest confirmed swing point it diverges from; the bar must be
    // the most extreme since that point.
    let best = high ? -Infinity : Infinity;
    for (let p = t - 1; p >= satSub(t, back); p--) {
      const beyond = high ? src[p]! > best : src[p]! < best;
      if (beyond) best = src[p]!;
      const newest = high ? src[t]! >= best : src[t]! <= best;
      if (!newest) break;
      if (!piv[p] || p + 2 > t) continue;
      const exceeds = high ? src[t]! > src[p]! : src[t]! < src[p]!;
      const diverges = high ? mom[t]! < mom[p]! : mom[t]! > mom[p]!;
      if (exceeds && diverges) {
        out.push(p, t);
        break;
      }
    }
  }
  return out;
}

export default indicator({
  id: 'knoxville', name: 'Rob Booker - Knoxville Divergence', short: 'RB_KnoxDiv', overlay: true, calculation: false,
  inputs: {
    barsBack: int('Bars Back', 150, { max: 5000 }),
    rsiPeriod: int('RSI Period', 21),
    momPeriod: int('Momentum Period', 20),
  },
  plots: {
    objects: line('', rgba(0x000000, 0), { internal: true }),
  },
  objects: {
    lines: obj('Lines', 'lines', { color: rgb(0xf44336), width: 1 }),
  },
  ready: true,
  // Ported from studies/src/indb.rs calc_knoxville.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    c.set(0, ta.nan(n));
    const back = c.i('barsBack');
    const rsi = ta.rsi(d.c, c.i('rsiPeriod'));
    const mom = momentum(d.c, n, c.i('momPeriod'));
    const color = rgb(0xf44336);
    c.draw.group(0);
    for (const high of [false, true]) {
      const src = high ? d.h : d.l;
      const pairs = divergences(src, rsi, mom, n, back, high);
      for (let k = 0; k < pairs.length; k += 2) {
        const p = pairs[k]!;
        const t = pairs[k + 1]!;
        c.draw.line({ bar1: p, price1: src[p], bar2: t, price2: src[t], color, width: 1 });
      }
    }
  },
});
`;export{n as default};
