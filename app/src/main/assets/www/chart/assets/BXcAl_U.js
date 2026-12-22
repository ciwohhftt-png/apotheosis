const t=`// Performance (performance). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/cross.rs calc_performance.
import { indicator, bool, choice, color, float, int, line, obj, rgb, rgba, textArea } from '../../sdk';
import { asI64, idivEuclid, iremEuclid } from '../../num';
import * as ta from '../../ta';
import { DAY, civilFromDays, daysFromCivil, trim } from '../../util';
import { HEAD_BG, INK, SZ_TABLE, WHITE, heat, parseI64, pctText } from './_lib';
import type { Bars } from '../../types';

/** parse_timeframes: "1W, 1M, 3M, 6M, 12M, YTD, 5Y" to labels and periods back: \`unit\` 'days'
 * or 'months' with a count \`k\`, or 'ytd'. At most 20. */
function parseTimeframes(s: string) {
  const out = [];
  for (const piece of s.split(/[,;\\n]/)) {
    if (out.length === 20) break;
    const p = trim(piece).replace(/[a-z]+/g, (w) => w.toUpperCase());
    if (p === 'YTD') {
      out.push({ label: p, unit: 'ytd', k: 0 });
      continue;
    }
    if (p === '') continue;
    // Rust slices off the last byte: a panic inside a multi-byte last char.
    if (p.charCodeAt(p.length - 1) >= 0x80) throw new Error(\`parse_timeframes: byte index is not a char boundary in "\${p}"\`);
    const unit = p[p.length - 1];
    const num = p.length === 1 ? 1 : parseI64(trim(p.slice(0, -1)));
    if (num === null || num <= 0) continue;
    if (unit === 'D') out.push({ label: p, unit: 'days', k: num });
    else if (unit === 'W') out.push({ label: p, unit: 'days', k: num * 7 });
    else if (unit === 'M') out.push({ label: p, unit: 'months', k: num });
    else if (unit === 'Y') out.push({ label: p, unit: 'months', k: num * 12 });
  }
  return out;
}

/** anchor_time: the time a period back from \`t\`: n 24-hour spans back; months and years back
 * to the same day and time (the day clamped to the month's length); YTD: midnight of 1 January. */
function anchorTime(t: number, b: { unit: string; k: number }) {
  const days = asI64(Math.floor(t / DAY));
  const tod = t - days * DAY;
  if (b.unit === 'days') return t - b.k * DAY;
  if (b.unit === 'ytd') return daysFromCivil(civilFromDays(days)[0], 1, 1) * DAY;
  const [y, m, d] = civilFromDays(days);
  const key = y * 12 + m - 1 - b.k;
  const ny = idivEuclid(key, 12);
  const nm = iremEuclid(key, 12) + 1;
  const len = daysFromCivil(nm === 12 ? ny + 1 : ny, nm === 12 ? 1 : nm + 1, 1) - daysFromCivil(ny, nm, 1);
  return daysFromCivil(ny, nm, Math.min(d, len)) * DAY + tod;
}

/** performance: 100 * (latest - past) / past, past = the close of the bar holding the anchor
 * time counted from the last bar's open. */
function performance(f: Bars, b: { unit: string; k: number }) {
  const n = f.t.length;
  if (n === 0) return NaN;
  const at = anchorTime(f.t[n - 1]!, b);
  let j = n - 1;
  while (j >= 0 && !(f.t[j]! <= at)) j--;
  if (j < 0) return NaN;
  const past = f.c[j]!;
  const cur = f.c[n - 1]!;
  return past > 0 ? (cur - past) / past * 100 : NaN;
}

export default indicator({
  id: 'performance', name: 'Performance', calculation: false,
  inputs: {
    includeChart: bool('Include chart symbol', true),
    symbols: textArea('Symbol list', 'ETHUSDT, SOLUSDT, BNBUSDT, XRPUSDT, DOGEUSDT', '', { tip: 'Symbols to compare, separated by commas. A symbol without a venue is a Binance spot pair (ETHUSDT); other venues and perpetuals as VENUE:TICKER (BYBIT:BTCUSDT, BINANCE:BTCUSDT.P). At most 20.' }),
    timeframes: textArea('Timeframe list', '1W, 1M, 3M, 6M, 12M, YTD, 5Y', '', { tip: 'Periods separated by commas: a number of days (D), weeks (W), months (M) or years (Y), or YTD. Each cell compares the latest price with the close at the same time that long ago.' }),
    posColor: color('Positive Color', rgb(0x089981), { group: 'Color settings', tip: 'The base color for boxes and table cells that show positive values.' }),
    negColor: color('Negative Color', rgb(0xf23745), { group: 'Color settings', tip: 'The base color for boxes and table cells that show negative values.' }),
    cutoff: float('Color intensity cutoff (%)', 10, { min: 0.01, max: 1000, step: 1, legend: false, group: 'Color settings', tip: 'The cutoff for maximum color intensity. Absolute values at or above this level have the same color.' }),
    posX: choice('Table position', ['left', 'center', 'right'], 'center', { legend: false, group: 'Table settings', inline: 'pos' }),
    posY: choice('', ['top', 'middle', 'bottom'], 'middle', { legend: false, group: 'Table settings', inline: 'pos' }),
    tableWidth: int('Table width (%)', 100, { min: 0, max: 100, legend: false, group: 'Table settings', tip: 'The table width as a percentage of the pane where the table is located. If this value is 0, the width fits the contents of the table, and the table can be wider than the pane.' }),
    tableHeight: int('Table height (%)', 95, { min: 0, max: 100, legend: false, group: 'Table settings', tip: 'The table height as a percentage of the pane where the table is located. If this value is 0, the height fits the contents of the table, and the table can be taller than the pane.' }),
  },
  plots: {
    objects: line('', rgba(0x000000, 0), { internal: true }),
  },
  objects: {
    tables: obj('Tables', 'tables'),
  },
  ready: true,
  // Ported from studies/src/cross.rs calc_performance.
  // A heatmap of each symbol's change over each period. Feeds: the chart symbol (when
  // included) then the list, daily bars.
  calcRaw(c) {
    c.set('objects', ta.nan(c.n));
    const tfs = parseTimeframes(c.text('timeframes'));
    const pos = c.color('posColor');
    const neg = c.color('negColor');
    const cutoff = c.f('cutoff');
    const rows = [];
    for (let slot = 0; slot < 21; slot++) {
      const f = c.feed(slot);
      if (f) rows.push(f);
    }
    if (tfs.length === 0) return;
    const cells = [];
    for (const [k, tf] of tfs.entries()) cells.push({ col: k + 1, row: 0, text: tf.label, bg: HEAD_BG, color: INK });
    for (const [r, f] of rows.entries()) {
      const row = r + 1;
      cells.push({ col: 0, row, text: f.name, bg: HEAD_BG, color: INK });
      for (const [k, tf] of tfs.entries()) {
        const v = performance(f.bars, tf);
        if (Number.isFinite(v)) {
          const color = ((v >= 0 ? pos : neg) | 0xff) >>> 0;
          cells.push({ col: k + 1, row, text: pctText(v), bg: heat(v, cutoff, pos, neg, 10, 30), color });
        } else cells.push({ col: k + 1, row, text: '—', bg: HEAD_BG, color: INK });
      }
    }
    const x = Math.min(c.e('posX'), 2);
    const y = Math.min(c.e('posY'), 2);
    c.draw.group(0);
    c.draw.table({
      position: y * 3 + x,
      cols: tfs.length + 1,
      rows: rows.length + 1,
      border: WHITE,
      border_width: 3,
      size: SZ_TABLE,
      cells,
      width_pct: c.f('tableWidth'),
      height_pct: c.f('tableHeight'),
    });
  },
});
`;export{t as default};
