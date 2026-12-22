const n=`// Linear Regression Channel (linreg). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_linreg.
import { indicator, bool, fill, float, int, line, on, rgb, rgba, source } from '../../sdk';
import * as ta from '../../ta';
import { sum } from '../../num';

export default indicator({
  id: 'linreg', name: 'Linear Regression Channel', short: 'LinReg', overlay: true, calculation: false, special: 'linreg',
  inputs: {
    length: int('Length', 100, { min: 2, max: 5000 }),
    source: source('Source', 'close'),
    useUpper: bool('Upper Deviation', true, { group: 'Channel Settings', inline: 'upper' }),
    upperMult: float('', 2, { legend: false, group: 'Channel Settings', inline: 'upper', when: on('useUpper') }),
    useLower: bool('Lower Deviation', true, { group: 'Channel Settings', inline: 'lower' }),
    lowerMult: float('', 2, { legend: false, group: 'Channel Settings', inline: 'lower', when: on('useLower') }),
    showPearson: bool('Show Pearson\\'s R', true),
    extendLeft: bool('Extend Lines Left', false),
    extendRight: bool('Extend Lines Right', true),
  },
  plots: {
    base: line('Linear Regression', rgb(0xf23645), { legend: false, chip: false }),
    upper: line('Upper Channel', rgb(0x2962ff), { legend: false, chip: false, when: on('useUpper') }),
    lower: line('Lower Channel', rgb(0xf23645), { legend: false, chip: false, when: on('useLower') }),
    pearson: line('Pearson\\'s R', rgb(0x2962ff), { internal: true }),
  },
  fills: {
    upperFill: fill('Upper Fill', 'upper', 'base', rgba(0x2962ff, 15), { when: on('useUpper') }),
    lowerFill: fill('Lower Fill', 'base', 'lower', rgba(0xf23645, 15), { when: on('useLower') }),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_linreg.
  calcRaw(c) {
    const n = c.n;
    const base = ta.nan(n);
    const upper = ta.nan(n);
    const lower = ta.nan(n);
    const pearson = ta.nan(n);
    const len = Math.min(c.i('length'), n);
    const src = c.src('source');
    if (len >= 2) {
      const from = n - len;
      const fit = ta.fitLine(src, from, n);
      if (fit) {
        const slope = fit[0];
        const icpt = fit[1];
        let acc = 0;
        const meanX = (len - 1) / 2;
        const meanY = sum(src, from, n) / len;
        let sxy = 0;
        let sxx = 0;
        let syy = 0;
        for (let k = 0; k < len; k++) {
          const y = src[from + k]!;
          const line = icpt + slope * k;
          acc += (y - line) * (y - line);
          const dx = k - meanX;
          const dy = y - meanY;
          sxy += dx * dy;
          sxx += dx * dx;
          syy += dy * dy;
        }
        const sd = Math.sqrt(acc / (len - 1));
        const r = sxx === 0 || syy === 0 ? 0 : sxy / Math.sqrt(sxx * syy);
        const up = c.f('upperMult');
        const dn = c.f('lowerMult');
        for (let k = 0; k < len; k++) {
          const i = from + k;
          const line = icpt + slope * k;
          base[i] = line;
          upper[i] = line + up * sd;
          lower[i] = line - dn * sd;
        }
        pearson[n - 1] = r;
      }
    }
    c.set('base', base);
    c.set('upper', upper);
    c.set('lower', lower);
    c.set('pearson', pearson);
  },
});
`;export{n as default};
