const n=`// Awesome Oscillator (ao). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_ao.
import { indicator, columns, rgb } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'ao', name: 'Awesome Oscillator', short: 'AO',
  plots: {
    ao: columns('AO', [rgb(0x089981), rgb(0xf23645)], { colorNames: ['Growing', 'Falling'] }),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_ao.
  calcRaw(c) {
    const hl2 = ta.source(c.d, 4);
    const a = ta.sma(hl2, 5);
    const b = ta.sma(hl2, 34);
    const n = c.n;
    const ao = new Float64Array(n);
    const ci = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      ao[i] = a[i]! - b[i]!;
      if (i >= 1) ci[i] = ao[i]! - ao[i - 1]! <= 0 ? 1 : 0;
    }
    c.colors('ao', ci);
    c.set('ao', ao);
  },
});
`;export{n as default};
