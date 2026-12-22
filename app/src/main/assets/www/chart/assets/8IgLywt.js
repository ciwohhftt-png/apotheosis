const n=`// Know Sure Thing (kst). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_kst.
import { indicator, band, int, line, rgb } from '../../sdk';
import * as ta from '../../ta';
import { rocOf } from './_lib';

export default indicator({
  id: 'kst', name: 'Know Sure Thing', short: 'KST',
  inputs: {
    roc1: int('ROC Length #1', 10),
    roc2: int('ROC Length #2', 15),
    roc3: int('ROC Length #3', 20),
    roc4: int('ROC Length #4', 30),
    sma1: int('SMA Length #1', 10),
    sma2: int('SMA Length #2', 10),
    sma3: int('SMA Length #3', 10),
    sma4: int('SMA Length #4', 15),
    signal: int('Signal Line Length', 9),
  },
  plots: {
    kst: line('KST', rgb(0x089981)),
    signal: line('Signal', rgb(0xf23645)),
  },
  bands: {
    zero: band('Zero', 0, rgb(0x787b86)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_kst.
  calcRaw(c) {
    const cl = c.d.c;
    const part = (r: number, s: number) => ta.sma(rocOf(cl, r), s);
    const p1 = part(c.i('roc1'), c.i('sma1'));
    const p2 = part(c.i('roc2'), c.i('sma2'));
    const p3 = part(c.i('roc3'), c.i('sma3'));
    const p4 = part(c.i('roc4'), c.i('sma4'));
    const n = c.n;
    const k = new Float64Array(n);
    for (let i = 0; i < n; i++) k[i] = p1[i]! + 2 * p2[i]! + 3 * p3[i]! + 4 * p4[i]!;
    c.set('signal', ta.sma(k, c.i('signal')));
    c.set('kst', k);
  },
});
`;export{n as default};
