const n=`// Moon Phases (moon). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/indb.rs calc_moon.
import { indicator, bgcolor, color, rgb, rgba, shape, LOC_ABOVE, LOC_BELOW, SH_CIRCLE, SZ_HUGE } from '../../sdk';
import * as ta from '../../ta';
import { DAY } from '../../util';

/** moon_phase_jde: Julian Ephemeris Day of lunar phase k (Meeus, Astronomical Algorithms
 * ch. 49): integer k new moon, k + 0.5 full moon. Periodic terms to 0.00002 days;
 * accurate to about a minute. */
function moonPhaseJde(k: number): number {
  const t = k / 1236.85;
  const t2 = t * t;
  const t3 = t * t * t;
  const t4 = t * t * t * t;
  const jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * t2 - 0.000000150 * t3 + 0.00000000073 * t4;
  const e = 1.0 - 0.002516 * t - 0.0000074 * t2;
  const r = (x: number) => x * (Math.PI / 180);
  const m = r(2.5534 + 29.10535670 * k - 0.0000014 * t2 - 0.00000011 * t3);
  const mp = r(201.5643 + 385.81693528 * k + 0.0107582 * t2 + 0.00001238 * t3 - 0.000000058 * t4);
  const f = r(160.7108 + 390.67050284 * k - 0.0016118 * t2 - 0.00000227 * t3 + 0.000000011 * t4);
  const om = r(124.7746 - 1.56375588 * k + 0.0020672 * t2 + 0.00000215 * t3);
  const full = Math.abs(k - Math.floor(k) - 0.5) < 0.01;
  const a = full ? -0.40614 : -0.40720;
  const b = full ? 0.17302 : 0.17241;
  const c2 = full ? 0.01614 : 0.01608;
  const d2 = full ? 0.01043 : 0.01039;
  const e2 = full ? 0.00734 : 0.00739;
  const f2 = full ? -0.00515 : -0.00514;
  const g = full ? 0.00209 : 0.00208;
  const s = Math.sin;
  return jde + a * s(mp) + b * e * s(m) + c2 * s(2.0 * mp) + d2 * s(2.0 * f) + e2 * e * s(mp - m) + f2 * e * s(mp + m) + g * e * e * s(2.0 * m)
    - 0.00111 * s(mp - 2.0 * f)
    - 0.00057 * s(mp + 2.0 * f)
    + 0.00056 * e * s(2.0 * mp + m)
    - 0.00042 * s(3.0 * mp)
    + 0.00042 * e * s(m + 2.0 * f)
    + 0.00038 * e * s(m - 2.0 * f)
    - 0.00024 * e * s(2.0 * mp - m)
    - 0.00017 * s(om)
    - 0.00007 * s(mp + 2.0 * m)
    + 0.00004 * s(2.0 * mp - 2.0 * f)
    + 0.00004 * s(3.0 * m)
    + 0.00003 * s(mp + m - 2.0 * f)
    + 0.00003 * s(2.0 * mp + 2.0 * f)
    - 0.00003 * s(mp + m + 2.0 * f)
    + 0.00003 * s(mp - m + 2.0 * f)
    - 0.00002 * s(mp - m - 2.0 * f)
    - 0.00002 * s(3.0 * mp + m)
    + 0.00002 * s(4.0 * mp);
}

/** moon_phases: new and full moons between two times (ms), as { t, full }. */
function moonPhases(t0: number, t1: number) {
  // Terrestrial time runs about 69 s ahead of UTC in the 2020s.
  const DT_MS = 69_000;
  const toMs = (jde: number) => (jde - 2440587.5) * DAY - DT_MS;
  const year = 1970.0 + t0 / (365.2425 * DAY);
  let k = Math.floor((year - 2000.0) * 12.3685) - 1.0;
  const out = [];
  for (;;) {
    const tNew = toMs(moonPhaseJde(k + 0.0));
    if (tNew >= t0 && tNew < t1) out.push({ t: tNew, full: false });
    const tFull = toMs(moonPhaseJde(k + 0.5));
    if (tFull >= t0 && tFull < t1) out.push({ t: tFull, full: true });
    if (toMs(moonPhaseJde(k)) >= t1) break;
    k += 1.0;
  }
  return out;
}

/** The bars' marks from the phases (in time order): the new and full moons in each bar's time
 * (to the next bar's, or \`span\` for the last), and from the first phase on the background
 * with its state (0 waxing: new to full, 1 waning). A small function of its own: V8 compiles
 * it early, while this loop inside calcRaw ran slowly for its first few calls. */
function markBars(t: ArrayLike<number>, span: number, phases: { t: number; full: boolean }[], newM: Float64Array, fullM: Float64Array, bg: Float64Array, states: Uint8Array) {
  const n = t.length;
  let q = 0;
  // 1 waxing (new to full), 0 waning, -1 before the first phase.
  let waxing = -1;
  for (let i = 0; i < n; i++) {
    const end = i + 1 < n ? t[i + 1]! : t[i]! + span;
    while (q < phases.length && phases[q]!.t < t[i]!) {
      waxing = phases[q]!.full ? 0 : 1;
      q += 1;
    }
    while (q < phases.length && phases[q]!.t < end) {
      const full = phases[q]!.full;
      if (full) fullM[i] = 1;
      else newM[i] = 1;
      waxing = full ? 0 : 1;
      q += 1;
    }
    if (waxing >= 0) {
      bg[i] = 1;
      states[i] = waxing === 1 ? 0 : 1;
    }
  }
}

export default indicator({
  id: 'moon', name: 'Moon Phases', overlay: true, calculation: false,
  inputs: {
    waxing: color('Waxing Moon', rgb(0x2962ff)),
    waning: color('Waning Moon', rgb(0xffffff)),
  },
  plots: {
    newMoon: shape('New Moon', rgba(0x2962ff, 50), { legend: false, chip: false, colorInputs: ['waxing/50'], shape: 'circle', location: 'abovebar' }),
    fullMoon: shape('Full Moon', rgba(0xffffff, 50), { legend: false, chip: false, colorInputs: ['waning/50'], shape: 'circle', location: 'belowbar' }),
    bg: bgcolor('Background Color', [rgba(0x2962ff, 5), rgba(0xffffff, 5)], { colorNames: ['Waxing', 'Waning'], legend: false, chip: false, colorInputs: ['waxing/5', 'waning/5'] }),
  },
  ready: true,
  // Ported from studies/src/indb.rs calc_moon.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    const newM = new Float64Array(n);
    const fullM = new Float64Array(n);
    const bg = ta.nan(n);
    const states = new Uint8Array(n);
    if (n > 0) {
      const span = c.tf > 0 ? c.tf : DAY;
      markBars(d.t, span, moonPhases(d.t[0]! - 32 * DAY, d.t[n - 1]! + span), newM, fullM, bg, states);
    }
    c.set('newMoon', newM);
    c.set('fullMoon', fullM);
    c.set('bg', bg);
    c.colors('bg', states);
    c.draw.shape(0, SH_CIRCLE, LOC_ABOVE, SZ_HUGE, '', 0);
    c.draw.shape(1, SH_CIRCLE, LOC_BELOW, SZ_HUGE, '', 0);
  },
});
`;export{n as default};
