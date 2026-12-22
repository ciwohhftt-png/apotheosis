const n=`// VWAP Auto Anchored (vwapauto). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_vwap_auto.
import { indicator, bool, choice, fill, float, int, line, on, rgb, rgba, source } from '../../sdk';
import * as ta from '../../ta';
import { fmax } from '../../num';
import { DAY, periodKey } from '../../util';
import { shiftAll } from '../plain/_lib';

export default indicator({
  id: 'vwapauto', name: 'VWAP Auto Anchored', short: 'VWAP AA', overlay: true,
  inputs: {
    anchor: choice('Anchor Period', ['Auto', 'Highest High', 'Lowest Low', 'Highest Volume', 'Session', 'Week', 'Month', 'Year', 'Quarter', 'Decade', 'Century', 'Earnings', 'Dividends', 'Splits'], 'Auto', { group: 'VWAP Settings' }),
    source: source('Source', 'hlc3', { legend: false, group: 'VWAP Settings' }),
    length: int('Length', 20, { max: 5000, group: 'VWAP Settings', tip: 'Bars searched for the anchor. Applies to Highest High, Lowest Low and Highest Volume.' }),
    offset: int('Offset', 0, { min: -500, max: 500, legend: false, group: 'VWAP Settings' }),
    bandsMode: choice('Bands Calculation Mode', ['Standard Deviation', 'Percentage'], 'Standard Deviation', { legend: false, group: 'Bands Settings', tip: 'Determines the units used to calculate the distance of the bands. When \\'Percentage\\' is selected, a multiplier of 1 means 1%.' }),
    showBand1: bool('Bands Multiplier #1', true, { group: 'Bands Settings', inline: 'band1' }),
    mult1: float('', 1, { min: 0, max: 1000000, step: 0.5, legend: false, group: 'Bands Settings', inline: 'band1', when: on('showBand1') }),
    showBand2: bool('Bands Multiplier #2', false, { group: 'Bands Settings', inline: 'band2' }),
    mult2: float('', 2, { min: 0, max: 1000000, step: 0.5, legend: false, group: 'Bands Settings', inline: 'band2', when: on('showBand2') }),
    showBand3: bool('Bands Multiplier #3', false, { group: 'Bands Settings', inline: 'band3' }),
    mult3: float('', 3, { min: 0, max: 1000000, step: 0.5, legend: false, group: 'Bands Settings', inline: 'band3', when: on('showBand3') }),
  },
  plots: {
    vwap: line('VWAP', rgb(0x2962ff)),
    upper1: line('Upper Band #1', rgb(0x4caf50), { when: on('showBand1') }),
    lower1: line('Lower Band #1', rgb(0x4caf50), { when: on('showBand1') }),
    upper2: line('Upper Band #2', rgb(0x808000), { when: on('showBand2') }),
    lower2: line('Lower Band #2', rgb(0x808000), { when: on('showBand2') }),
    upper3: line('Upper Band #3', rgb(0x00897b), { when: on('showBand3') }),
    lower3: line('Lower Band #3', rgb(0x00897b), { when: on('showBand3') }),
  },
  fills: {
    fill1: fill('Bands Fill #1', 'upper1', 'lower1', rgba(0x4caf50, 5), { when: on('showBand1') }),
    fill2: fill('Bands Fill #2', 'upper2', 'lower2', rgba(0x808000, 5), { when: on('showBand2') }),
    fill3: fill('Bands Fill #3', 'upper3', 'lower3', rgba(0x00897b, 5), { when: on('showBand3') }),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_vwap_auto.
  calcRaw(c) {
    // One VWAP (with bands) from the anchor of the last period on the chart to the last bar.
    // Auto picks the period from the bar size (intraday: session, 1D: month, up to 10D:
    // quarter, up to 60D: year, above: decade); Highest High, Lowest Low and Highest Volume
    // anchor on that extreme among the last \`length\` bars. Earnings, dividends and splits
    // never happen on a crypto pair: the anchor is the first bar.
    const d = c.d;
    const n = c.n;
    for (let k = 0; k < 7; k++) c.set(k, ta.nan(n));
    if (n === 0) return;
    const len = Math.min(c.i('length'), n);
    const e = c.e('anchor');
    let period = -1;
    if (e === 0) {
      const days = c.tf / DAY;
      period = days < 1 - 1e-9 ? 0 : days <= 1 + 1e-9 ? 2 : days <= 10 ? 3 : days <= 60 ? 4 : 5;
    } else if (e >= 4 && e <= 10) {
      // Session, Week, Month, Year, Quarter, Decade, Century as periodKey codes.
      period = [0, 1, 2, 4, 3, 5, 6][e - 4]!;
    }
    let anchor = 0;
    if (period >= 0) {
      // First bar of the last period.
      const last = periodKey(d.t[n - 1]!, period);
      anchor = n - 1;
      while (anchor > 0 && periodKey(d.t[anchor - 1]!, period) === last) anchor--;
    } else if (e >= 1 && e <= 3) {
      // The last bar holding the extreme (ties: the later bar).
      const series = e === 1 ? d.h : e === 2 ? d.l : d.v;
      const high = e !== 2;
      anchor = n - len;
      for (let i = n - len; i < n; i++) {
        if ((high && series[i]! >= series[anchor]!) || (!high && series[i]! <= series[anchor]!)) anchor = i;
      }
    }
    const src = c.src('source');
    const pct = c.e('bandsMode') === 1;
    const show = [c.b('showBand1'), c.b('showBand2'), c.b('showBand3')];
    const mult = [c.f('mult1'), c.f('mult2'), c.f('mult3')];
    const vwap = ta.nan(n);
    const upper = [ta.nan(n), ta.nan(n), ta.nan(n)];
    const lower = [ta.nan(n), ta.nan(n), ta.nan(n)];
    let pv = 0;
    let vol = 0;
    let pv2 = 0;
    for (let i = anchor; i < n; i++) {
      const s = src[i]!;
      pv += s * d.v[i]!;
      pv2 += s * s * d.v[i]!;
      vol += d.v[i]!;
      if (vol <= 0) continue;
      const vw = pv / vol;
      vwap[i] = vw;
      const sd = Math.sqrt(fmax(pv2 / vol - vw * vw, 0));
      for (let b = 0; b < 3; b++) {
        if (!show[b]) continue;
        const w = pct ? vw * mult[b]! / 100 : sd * mult[b]!;
        upper[b]![i] = vw + w;
        lower[b]![i] = vw - w;
      }
    }
    c.set('vwap', vwap);
    c.set('upper1', upper[0]!);
    c.set('lower1', lower[0]!);
    c.set('upper2', upper[1]!);
    c.set('lower2', lower[1]!);
    c.set('upper3', upper[2]!);
    c.set('lower3', lower[2]!);
    shiftAll(c, c.s('offset'));
  },
});
`;export{n as default};
