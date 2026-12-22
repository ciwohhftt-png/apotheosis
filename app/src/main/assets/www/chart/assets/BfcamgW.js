const o=`// Volume (volume). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_volume.
import { indicator, bool, columns, int, line, rgb, rgba } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'volume', name: 'Volume', short: 'Vol', overlay: true, format: 'volume', scale: 'none', bottom: 0.25, calculation: false,
  inputs: {
    maLength: int('MA Length', 20, { max: 5000, legendPlot: 'volMa' }),
    colorPrev: bool('Color based on previous close', false),
  },
  plots: {
    vol: columns('Volume', [rgba(0x26a69a, 50), rgba(0xef5350, 50)], { colorNames: ['Growing', 'Falling'] }),
    volMa: line('Volume MA', rgb(0x2962ff), { visible: false }),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_volume.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    const prev = c.b('colorPrev');
    const ci = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const r = prev && i > 0 ? d.c[i - 1]! : d.o[i]!;
      ci[i] = d.c[i]! >= r ? 0 : 1;
    }
    c.colors('vol', ci);
    c.set('vol', d.v.slice());
    c.set('volMa', ta.sma(d.v, c.i('maLength')));
  },
});
`;export{o as default};
