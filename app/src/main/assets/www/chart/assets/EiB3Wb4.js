const n=`// Multi-Time Period Charts (mtpc). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/cross.rs calc_mtpc.
import { indicator, bool, choice, color, eq, line, obj, rgb, rgba } from '../../sdk';
import { asI64, asUsize, fmax, fmin, idiv, idivEuclid, satSub } from '../../num';
import * as ta from '../../ta';
import { DAY, HOUR, MINUTE } from '../../util';
import { monthKeys } from './_lib';


// Htf: the higher timeframe as a bucket rule, \`kind\` 'ms' (a fixed span of \`v\` ms, UTC),
// 'week' (calendar weeks from Monday) or 'months' (\`v\` calendar months).

/** Htf::key of each time: its bucket. The week and month keys depend on the day or month
 * alone: consecutive bars of one reuse its \`div_euclid\` (a float \`%\` in JS, not cheap). */
function htfKeys(htf: { kind: string; v: number }, t: ArrayLike<number>) {
  const out = new Float64Array(t.length);
  if (htf.kind === 'ms') {
    for (let i = 0; i < out.length; i++) {
      // asI64 of a floor, inline: NaN → 0, saturated at the i64 range, else the integer.
      const x = Math.floor(t[i]! / htf.v);
      out[i] = x !== x ? 0 : x <= -9223372036854775808 ? -9223372036854775808 : x >= 9223372036854775807 ? 9223372036854775807 : x + 0;
    }
    return out;
  }
  const base = htf.kind === 'week' ? null : monthKeys(t);
  let last = NaN;
  let key = 0;
  for (let i = 0; i < out.length; i++) {
    // Week: days from 1970-01-01 (a Thursday) + 3, by 7; months: month keys by \`v\`.
    const k = base ? base[i]! : asI64(Math.floor(t[i]! / DAY));
    if (k !== last) {
      last = k;
      key = base ? idivEuclid(k, htf.v) : idivEuclid(k + 3, 7);
    }
    out[i] = key;
  }
  return out;
}

/** mtpc_auto: seconds charts 2 hours, below 1 day 1 day, below 1 week 1 week, below 1 month
 * 1 month, below 3 months 3 months, else 12 months. */
function mtpcAuto(chartMs: number) {
  if (chartMs < MINUTE) return { kind: 'ms', v: 2 * HOUR };
  if (chartMs < DAY) return { kind: 'ms', v: DAY };
  if (chartMs < 7 * DAY) return { kind: 'week', v: 0 };
  if (chartMs < 28 * DAY) return { kind: 'months', v: 1 };
  if (chartMs < 84 * DAY) return { kind: 'months', v: 3 };
  return { kind: 'months', v: 12 };
}

/** tf_option: the rule of a Timeframe option ("5 minutes"; "Chart": the chart's bars). */
function tfOption(name: string, chartMs: number) {
  const sp = name.indexOf(' ');
  const num = sp < 0 ? '1' : name.slice(0, sp);
  const unit = sp < 0 ? 'chart' : name.slice(sp + 1);
  const k = Number(num);
  switch (unit.replace(/s+$/, '')) {
    case 'second': return { kind: 'ms', v: k * 1000 };
    case 'minute': return { kind: 'ms', v: k * MINUTE };
    case 'hour': return { kind: 'ms', v: k * HOUR };
    case 'day': return { kind: 'ms', v: k * DAY };
    case 'week': return { kind: 'week', v: 0 };
    case 'month': return { kind: 'months', v: asI64(k) };
    default: return { kind: 'ms', v: fmax(chartMs, 1000) };
  }
}

/** mtpc_htf: the higher timeframe MTPC draws with these inputs (Auto-timeframe, then the
 * Timeframe option among \`options\`) on a chart of \`chartMs\` bars. */
function mtpcHtf(inp: ArrayLike<number>, chartMs: number, options: readonly string[]) {
  if (inp.length > 0 && inp[0] !== 0) return mtpcAuto(chartMs);
  return tfOption(options[asUsize(fmax(inp[1] ?? 19, 0))] ?? 'Chart', chartMs);
}

export default indicator({
  id: 'mtpc', name: 'Multi-Time Period Charts', short: 'MTPC', overlay: true, calculation: false,
  inputs: {
    auto: bool('Auto-timeframe', true, { tip: 'Chooses the higher timeframe from the chart\\'s: 2 hours on seconds charts, 1 day below 1 day, 1 week below 1 week, 1 month below 1 month, 3 months below 3 months, else 12 months.' }),
    tf: choice('Timeframe', ['Chart', '1 second', '5 seconds', '10 seconds', '15 seconds', '30 seconds', '45 seconds', '1 minute', '3 minutes', '5 minutes', '15 minutes', '30 minutes', '45 minutes', '1 hour', '2 hours', '3 hours', '4 hours', '1 day', '1 week', '1 month', '3 months', '6 months', '12 months'], '1 month', { legendAlways: true, when: eq('auto', false) }),
    calc: choice('Calculation', ['High/Low Range', 'Open/Close Range', 'OHLC', 'True Range'], 'High/Low Range'),
    ha: bool('Display Heikin Ashi values', false),
    daily: bool('Use daily-based values', false, { tip: 'Requests the daily and higher timeframe bars directly. Otherwise the boxes are built from the chart\\'s own bars.' }),
    upBorder: color('Up bars', rgb(0x009688), { group: 'Border and fill colors', inline: 'up' }),
    upFill: color('', rgba(0x009688, 30), { group: 'Border and fill colors', inline: 'up' }),
    downBorder: color('Down bars', rgb(0xf44336), { group: 'Border and fill colors', inline: 'down' }),
    downFill: color('', rgba(0xf44336, 30), { group: 'Border and fill colors', inline: 'down' }),
  },
  plots: {
    objects: line('', rgba(0x000000, 0), { internal: true }),
  },
  objects: {
    boxes: obj('Boxes', 'boxes'),
  },
  ready: true,
  // Ported from studies/src/cross.rs calc_mtpc.
  // A box per higher-timeframe bar from its first to its last chart bar, spanning the high-low
  // range, the open-close range, both (OHLC) or the true range; up colors when the close is at
  // or above the open. Heikin Ashi values on request; with "Use daily-based values" daily and
  // higher bars come from feed 0.
  calcRaw(c) {
    const n = c.n;
    c.set('objects', ta.nan(n));
    if (n === 0) return;
    const htf = mtpcHtf(c.inp, c.tf, c.def.inputs[c.k('tf')]!.options);
    const d = c.d;
    const hs = d.h;
    const ls = d.l;
    const keys = htfKeys(htf, d.t);
    // Runs of equal keys (at most ~500 boxes, the most recent): one where the key changes.
    let runs = n > 0 ? 1 : 0;
    for (let i = 1; i < n; i++) if (keys[i] !== keys[i - 1]) runs++;
    const feed = c.b('daily') && !(htf.kind === 'ms' && htf.v < DAY) ? c.feed(0) : null;
    const f = feed ? feed.bars : null;
    const feedKeys = f ? htfKeys(htf, f.t) : null;
    const mode = c.e('calc');
    const upBorder = c.color('upBorder');
    const upFill = c.color('upFill');
    const downBorder = c.color('downBorder');
    const downFill = c.color('downFill');
    const ha = c.b('ha');
    const skip = satSub(runs, idiv(500, mode === 2 ? 2 : 1));
    let haO = NaN;
    let haC = NaN;
    let prevClose = NaN;
    c.draw.group(0);
    // Runs of chart bars per bucket (bars i0 ..= i1), aggregated, then each drawn in turn
    // (Rust collects them first; a run needs only itself and the ones before).
    for (let q = 0, next = 0; next < n; q++) {
      const i0 = next;
      const key = keys[i0]!;
      let i1 = i0;
      let h = hs[i0]!;
      let l = ls[i0]!;
      while (i1 + 1 < n && keys[i1 + 1] === key) {
        i1++;
        // fmax(h, x) and fmin(l, y), inline (a bar each, cold on first use).
        const x = hs[i1]!;
        const y = ls[i1]!;
        h = x !== x ? h : h > x ? h : x;
        l = y !== y ? l : l < y ? l : y;
      }
      next = i1 + 1;
      let o = d.o[i0]!;
      let cl = d.c[i1]!;
      // Daily-based values: the feed bar of the bucket, when there is one.
      const j = f && feedKeys ? feedKeys.indexOf(key) : -1;
      if (f && j >= 0) {
        o = f.o[j]!;
        h = f.h[j]!;
        l = f.l[j]!;
        cl = f.c[j]!;
      }
      let bo = o;
      let bh = h;
      let bl = l;
      let bc = cl;
      if (ha) {
        const hc = (o + h + l + cl) / 4;
        const ho = Number.isFinite(haO) ? (haO + haC) / 2 : (o + cl) / 2;
        haO = ho;
        haC = hc;
        bo = ho;
        bh = fmax(fmax(h, ho), hc);
        bl = fmin(fmin(l, ho), hc);
        bc = hc;
      }
      const pc = prevClose;
      prevClose = bc;
      if (q < skip) continue;
      const up = bc >= bo;
      const border = up ? upBorder : downBorder;
      const bg = up ? upFill : downFill;
      const add = (top: number, bottom: number) => {
        if (Number.isFinite(top) && Number.isFinite(bottom)) c.draw.boxed({ left: i0, right: i1, top, bottom, border, border_width: 1, bg });
      };
      if (mode === 1) add(fmax(bo, bc), fmin(bo, bc));
      else if (mode === 2) {
        add(bh, bl);
        add(fmax(bo, bc), fmin(bo, bc));
      } else if (mode === 3) {
        if (Number.isFinite(pc)) add(fmax(bh, pc), fmin(bl, pc));
        else add(bh, bl);
      } else add(bh, bl);
    }
  },
});
`;export{n as default};
