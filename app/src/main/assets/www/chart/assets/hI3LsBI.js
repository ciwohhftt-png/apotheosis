const n=`// Klinger Oscillator (klinger). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_klinger.
import { indicator, line, rgb } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'klinger', name: 'Klinger Oscillator', format: 'volume',
  plots: {
    kvo: line('Klinger Oscillator', rgb(0x2962ff)),
    signal: line('Signal', rgb(0x43a047)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_klinger.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    const src = ta.hlc3(d);
    const sv = new Float64Array(n);
    for (let i = 0; i < n; i++) sv[i] = i > 0 && src[i]! - src[i - 1]! >= 0 ? d.v[i]! : -d.v[i]!;
    const a = ta.ema(sv, 34);
    const b = ta.ema(sv, 55);
    const kvo = new Float64Array(n);
    for (let i = 0; i < n; i++) kvo[i] = a[i]! - b[i]!;
    c.set('signal', ta.ema(kvo, 13));
    c.set('kvo', kvo);
  },
});
`;export{n as default};
