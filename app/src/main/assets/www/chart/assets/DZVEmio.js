const e=`// Seasonality (seasonality). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/cross.rs calc_seasonality.
import { indicator, bool, choice, color, float, int, line, obj, rgb, textArea } from '../../sdk';
import { POS_MIDDLE_CENTER, POS_MIDDLE_LEFT, POS_MIDDLE_RIGHT, SZ_AUTO } from '../../draw';
import { asI64, fmax, fmin, idivEuclid, iremEuclid, powi, roundAway, satSub, sum } from '../../num';
import * as ta from '../../ta';
import { DAY, daysFromCivil, trim } from '../../util';
import { HEAD_BG, INK, SZ_TABLE, WHITE, alpha, fixedInt, heat, indexAfter, monthKey, monthKeys, parseI64, pctText } from './_lib';
import type { Ctx } from '../../sdk';
import type { Bars } from '../../types';

/** SEASON_MONTHS: monthly bars Seasonality reads at most (the last 108). */
const SEASON_MONTHS = 108;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** month_start: the time of a month key's first day. */
function monthStart(key: number) {
  return daysFromCivil(idivEuclid(key, 12), iremEuclid(key, 12) + 1, 1) * DAY;
}

/** monthly_changes: month-over-month change % by month key from monthly bars (the last
 * SEASON_MONTHS of them); ignored months are left out. */
function monthlyChanges(f: Bars, ignored: number[]) {
  const out = [];
  const len = f.t.length;
  // Both months of a change inside the window.
  for (let k = Math.max(satSub(len, SEASON_MONTHS - 1), 1); k < len; k++) {
    const a = f.c[k - 1]!;
    const b = f.c[k]!;
    const key = monthKey(f.t[k]!);
    // Consecutive months only (a gap leaves the month empty).
    if (monthKey(f.t[k - 1]!) !== key - 1 || !(a > 0 && Number.isFinite(b)) || ignored.includes(key)) continue;
    out.push({ key, v: (b / a - 1) * 100 });
  }
  return out;
}

/** parse_months: "2020-03, 2021-12" to month keys. */
function parseMonths(s: string) {
  const out = [];
  for (const piece of s.split(/[, ;\\n]/)) {
    const p = trim(piece);
    const dash = p.indexOf('-');
    if (dash < 0) continue;
    const y = parseI64(p.slice(0, dash));
    const m = parseI64(p.slice(dash + 1));
    if (y !== null && m !== null && m >= 1 && m <= 12) out.push(y * 12 + m - 1);
  }
  return out;
}

/** stats: mean, sample standard deviation and share of positive values (%) of a set. */
function stats(v: number[]) {
  if (v.length === 0) return { mean: NaN, sd: NaN, pos: NaN };
  const n = v.length;
  const mean = sum(v) / n;
  const sd = v.length > 1 ? Math.sqrt(sum(v.map((x) => powi(x - mean, 2))) / (n - 1)) : NaN;
  const pos = v.filter((x) => x > 0).length / n * 100;
  return { mean, sd, pos };
}

/** seasonality_table: the heatmap table in the study's pane (object group 1). */
function seasonalityTable(c: Ctx, f: Bars, changes: { key: number; v: number }[], start: number, pos: number, neg: number, cutoff: number) {
  const d = c.d;
  const n = c.n;
  // Heatmap: years from the first with data (not before the starting year).
  const lastKey = Math.max(monthKey(f.t[f.t.length - 1]!), monthKey(d.t[n - 1]!));
  // From the first year with a change (the window's first month is only a base).
  const firstYear = Math.max(start, idivEuclid(changes.length > 0 ? changes[0]!.key : monthKey(f.t[0]!), 12));
  const lastYear = idivEuclid(lastKey, 12);
  if (lastYear < firstYear) return;
  const showAvg = c.b('showAvg');
  const showSd = c.b('showStd');
  const showPos = c.b('showPos');
  const statRows = [showAvg, showSd, showPos].filter((x) => x).length;
  const years = lastYear - firstYear + 1;
  const rows = 1 + years + (statRows > 0 ? 1 + statRows : 0);
  const cells = [];
  const head = (col: number, row: number, text: string) => ({ col, row, text, bg: HEAD_BG, color: INK });
  cells.push(head(0, 0, 'Year'));
  for (let m = 0; m < 12; m++) cells.push(head(m + 1, 0, MONTHS[m]!));
  const value = (key: number) => {
    const x = changes.find((x) => x.key === key);
    return x ? x.v : NaN;
  };
  for (let y = firstYear; y <= lastYear; y++) {
    const row = y - firstYear + 1;
    cells.push(head(0, row, String(y)));
    for (let m = 0; m < 12; m++) {
      const v = value(y * 12 + m);
      const bg = Number.isFinite(v) ? heat(v, cutoff, pos, neg, 10, 50) : WHITE;
      cells.push({ col: m + 1, row, text: pctText(v), bg, color: INK });
    }
  }
  if (statRows > 0) {
    const sep = years + 1;
    for (let col = 0; col < 13; col++) cells.push(head(col, sep, ''));
    let row = sep + 1;
    const perMonth = [];
    for (let m = 0; m < 12; m++) perMonth.push(stats(changes.filter((x) => iremEuclid(x.key, 12) === m).map((x) => x.v)));
    if (showAvg) {
      cells.push(head(0, row, 'Avgs:'));
      for (const [m, s] of perMonth.entries()) {
        const bg = Number.isFinite(s.mean) ? heat(s.mean, cutoff, pos, neg, 10, 50) : WHITE;
        cells.push({ col: m + 1, row, text: pctText(s.mean), bg, color: INK });
      }
      row += 1;
    }
    if (showSd) {
      cells.push(head(0, row, 'StDev:'));
      for (const [m, s] of perMonth.entries()) {
        const text = Number.isFinite(s.sd) ? fixedInt(s.sd, 2) : 'NaN';
        cells.push({ col: m + 1, row, text, bg: HEAD_BG, color: INK });
      }
      row += 1;
    }
    if (showPos) {
      cells.push(head(0, row, 'Pos%:'));
      for (const [m, s] of perMonth.entries()) {
        // Intensity by the distance from 50 %.
        const bg = Number.isFinite(s.pos) ? heat((s.pos - 50) / 50, 1, pos, neg, 10, 50) : WHITE;
        const text = Number.isFinite(s.pos) ? fixedInt(s.pos, 0) + '%' : 'NaN%';
        cells.push({ col: m + 1, row, text, bg, color: INK });
      }
    }
  }
  c.draw.group(1);
  c.draw.table({
    position: [POS_MIDDLE_CENTER, POS_MIDDLE_LEFT, POS_MIDDLE_RIGHT][Math.min(c.e('tablePos'), 2)],
    cols: 13,
    rows,
    size: SZ_TABLE,
    cells,
    width_pct: c.f('tableWidth'),
    height_pct: c.f('tableHeight'),
  });
}

export default indicator({
  id: 'seasonality', name: 'Seasonality', calculation: false,
  inputs: {
    start: int('Starting year', 2015, { min: 1900, max: 2100, legend: false, tip: 'The year to start seasonality calculations. Box drawings start one year after this value.' }),
    posColor: color('Positive Color', rgb(0x089981), { group: 'Color settings', tip: 'The base color for boxes and table cells that show positive values.' }),
    negColor: color('Negative Color', rgb(0xf23745), { group: 'Color settings', tip: 'The base color for boxes and table cells that show negative values.' }),
    cutoff: float('Color intensity cutoff (%)', 10, { min: 0.01, max: 1000, step: 1, legend: false, group: 'Color settings', tip: 'The cutoff for maximum color intensity. Absolute values at or above this level have the same color.' }),
    tablePos: choice('Table Position', ['Center', 'Left', 'Right'], 'Center', { legend: false, group: 'Heatmap settings' }),
    tableWidth: int('Table Width (%)', 100, { min: 0, max: 100, legend: false, group: 'Heatmap settings', tip: 'The table width as a percentage of the pane where the table is located. If this value is 0, the width fits the contents of the table, and the table can be wider than the pane.' }),
    tableHeight: int('Table Height (%)', 95, { min: 0, max: 100, legend: false, group: 'Heatmap settings', tip: 'The table height as a percentage of the pane where the table is located. If this value is 0, the height fits the contents of the table, and the table can be taller than the pane.' }),
    showAvg: bool('Show Averages', true, { group: 'Heatmap settings', tip: 'Toggles the \\'Avgs\\' row, which shows average change percentages for each month.' }),
    showStd: bool('Show Standard Deviation', true, { group: 'Heatmap settings', tip: 'Toggles the \\'StDev\\' row, which shows the standard deviation of each month\\'s percentages.' }),
    showPos: bool('Show Percent Positive', true, { group: 'Heatmap settings', tip: 'Toggles the \\'Pos%\\' row, which shows the percentage of positive changes in each month\\'s column.' }),
    ignored: textArea('Ignored months', '', 'YYYY-MM, YYYY-MM', { group: 'Additional settings', tip: 'Specifies months to skip. Write months in the \\'YYYY-MM\\' format, separated by commas and spaces.' }),
  },
  plots: {
    expected: line('Expected price for current month', [rgb(0x089981), rgb(0xf23745)], { colorNames: ['Positive', 'Negative'], pane: false, colorInputs: ['posColor', 'negColor'] }),
    average: line('Historical average for current month', [rgb(0x089981), rgb(0xf23745)], { colorNames: ['Positive', 'Negative'], pane: false, colorInputs: ['posColor', 'negColor'], format: 'percent', precision: 2 }),
    stdev: line('Historical standard deviation for current month', rgb(0x787b86), { pane: false, format: 'price', precision: 2 }),
    count: line('No. of months used in the current average', rgb(0x787b86), { pane: false, legend: false, format: 'price', precision: 0 }),
  },
  objects: {
    boxes: obj('Boxes', 'boxes'),
    tables: obj('Tables', 'tables'),
  },
  ready: true,
  // Ported from studies/src/cross.rs calc_seasonality.
  // Each year's month-to-month change % in a heatmap (rows by year from the starting year,
  // then Avgs, StDev, Pos%); at each month's open, the average, standard deviation and count
  // of that calendar month's changes in the years before, the price the month would close at
  // with the average change, and a box in the price pane from the previous close to that
  // projection (from the year after the starting year). Feed 0: the symbol's monthly bars.
  calcRaw(c) {
    const n = c.n;
    for (let k = 0; k < 4; k++) c.set(k, ta.nan(n));
    const feed = c.feed(0);
    if (!feed) return;
    const f = feed.bars;
    if (f.t.length === 0 || n === 0) return;
    const start = asI64(roundAway(c.f('start')));
    const pos = c.color('posColor');
    const neg = c.color('negColor');
    const cutoff = c.f('cutoff');
    const ignored = parseMonths(c.text('ignored'));
    // The forming month (the chart's last bar's) has no change yet: left empty.
    const live = monthKey(c.d.t[n - 1]!);
    const changes = monthlyChanges(f, ignored).filter((x) => idivEuclid(x.key, 12) >= start && x.key < live);
    const before = (key: number) => {
      const m = iremEuclid(key, 12);
      return changes.filter((x) => iremEuclid(x.key, 12) === m && x.key < key).map((x) => x.v);
    };
    // Close of each month (feed), by key.
    const feedKeys = monthKeys(f.t);
    const closeOf = (key: number) => {
      const j = feedKeys.indexOf(key);
      return j >= 0 ? f.c[j]! : NaN;
    };
    const d = c.d;
    const expected = ta.nan(n);
    const average = ta.nan(n);
    const stdev = ta.nan(n);
    const count = ta.nan(n);
    const cidx = new Uint8Array(n);
    const boxes = [];
    // Chart bars by month: runs of equal keys, bars i0 ..= i1.
    const keys = monthKeys(d.t);
    for (let i0 = 0; i0 < n; ) {
      const key = keys[i0]!;
      let i1 = i0;
      while (i1 + 1 < n && keys[i1 + 1] === key) i1++;
      const hist = before(key);
      const { mean: avg, sd } = stats(hist);
      const prev = closeOf(key - 1);
      const exp = prev * (1 + avg / 100);
      expected.fill(exp, i0, i1 + 1);
      average.fill(avg, i0, i1 + 1);
      stdev.fill(sd, i0, i1 + 1);
      count.fill(hist.length === 0 ? NaN : hist.length, i0, i1 + 1);
      cidx.fill(avg < 0 ? 1 : 0, i0, i1 + 1);
      if (idivEuclid(key, 12) > start && Number.isFinite(avg) && Number.isFinite(prev)) {
        // From the month's first bar to the next month's (the current month reaches its end
        // in the future area).
        const right = i1 + 1 < n ? i1 + 1 : indexAfter(d, c.tf, monthStart(key + 1));
        const col = avg >= 0 ? pos : neg;
        boxes.push({
          left: i0,
          right,
          top: fmax(prev, exp),
          bottom: fmin(prev, exp),
          border: (col | 0xff) >>> 0,
          border_width: 1,
          border_style: 1,
          bg: heat(avg, cutoff, pos, neg, 10, 50),
          text: pctText(avg),
          text_color: alpha(INK, 40),
          size: SZ_AUTO,
        });
      }
      i0 = i1 + 1;
    }
    c.set('expected', expected);
    c.set('average', average);
    c.set('stdev', stdev);
    c.set('count', count);
    c.colors('expected', cidx);
    c.colors('average', cidx);
    seasonalityTable(c, f, changes, start, pos, neg, cutoff);
    // The boxes go to the price pane: after the overlay marker (last).
    c.draw.group(0);
    c.draw.overlay();
    for (const b of boxes) c.draw.boxed(b);
  },
});
`;export{e as default};
