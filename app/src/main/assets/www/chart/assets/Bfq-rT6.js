const t=`// Relative Volume at Time (rvat). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_rvat.
import { indicator, band, bool, choice, columns, int, rgba } from '../../sdk';
import * as ta from '../../ta';
import { clamp } from '../../num';
import { anchorKey, nowMs, partitionPoint } from '../../util';

export default indicator({
  id: 'rvat', name: 'Relative Volume at Time', short: 'RelVol', precision: 2, calculation: false,
  inputs: {
    anchor: choice('Anchor Timeframe', ['1 minute', '5 minutes', '15 minutes', '30 minutes', '1 hour', '2 hours', '4 hours', '6 hours', '12 hours', '1 day', '1 week', '1 month', '3 months', '12 months'], '1 day', { tip: 'The period whose start resets the volume sum. Each bar is compared with the same time into each of the previous periods.' }),
    length: int('Length', 10, { max: 5000 }),
    mode: choice('Calculation Mode', ['Cumulative', 'Regular'], 'Cumulative'),
    adjust: bool('Adjust Unconfirmed', true, { tip: 'Scales the past volume by the elapsed share of the unconfirmed bar, so a bar still forming compares with the same span of past bars.' }),
  },
  plots: {
    ratio: columns('Relative Volume Ratio', [rgba(0x4caf50, 30), rgba(0xf23645, 30)], { colorNames: ['Color 0', 'Color 1'] }),
  },
  bands: {
    level: band('Level', 1, rgba(0x787b86, 50)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_rvat.
  calcRaw(c) {
    // Volume so far in the anchor period (or the bar's own volume in Regular mode) over the
    // average of the same moment in the previous \`length\` anchor periods. "The same moment"
    // is the last bar of the past period whose time into the period is not later than the
    // current bar's.
    const d = c.d;
    const n = c.n;
    const which = c.e('anchor');
    const len = c.i('length');
    const cumulative = c.e('mode') === 0;
    const adjust = c.b('adjust');
    // Per period its first bar; per bar its time into its period, the period's volume
    // before it and its own volume.
    const starts = [];
    const off = new Float64Array(n);
    const before = new Float64Array(n);
    const vol = new Float64Array(n);
    let key = -Infinity;
    const out = ta.nan(n);
    const cidx = new Uint8Array(n).fill(1);
    const now = nowMs();
    for (let i = 0; i < n; i++) {
      const k = anchorKey(d.t[i]!, which);
      if (k !== key) {
        key = k;
        starts.push(i);
      }
      const cur = starts.length - 1;
      const start = starts[cur]!;
      off[i] = d.t[i]! - d.t[start]!;
      before[i] = i > start ? before[i - 1]! + vol[i - 1]! : 0;
      vol[i] = Number.isFinite(d.v[i]!) ? d.v[i]! : 0;
      if (cur < len) continue;
      // Share of the bar still forming that has elapsed (1 for closed bars).
      const frac = adjust && i === n - 1 && Number.isFinite(now) && c.tf > 0 && now < d.t[i]! + c.tf
        ? clamp((now - d.t[i]!) / c.tf, 0, 1)
        : 1;
      const o = off[i]!;
      let past = 0;
      for (let q = cur - len; q < cur; q++) {
        // Last bar at or before this offset; a period with none contributes nothing.
        const a = starts[q]!;
        const at = partitionPoint(off, a, starts[q + 1]!, (x) => x <= o);
        if (at === 0) continue;
        const j = a + at - 1;
        const part = off[j] === o ? vol[j]! * frac : vol[j]!;
        past += cumulative ? before[j]! + part : off[j] === o ? part : 0;
      }
      past /= len;
      const nowV = cumulative ? before[i]! + vol[i]! : vol[i]!;
      if (past > 0) {
        out[i] = nowV / past;
        cidx[i] = out[i]! > 1 ? 0 : 1;
      }
    }
    c.colors('ratio', cidx);
    c.set('ratio', out);
  },
});
`;export{t as default};
