const n=`// Bollinger Bars (bbbars). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/indb.rs calc_bollinger_bars.
import { CANDLE_PARTS } from '../../draw';
import { indicator, candle, line, rgb, rgba } from '../../sdk';

export default indicator({
  id: 'bbbars', name: 'Bollinger Bars', overlay: true, calculation: false,
  plots: {
    wicks: candle('Bollinger Bars Wicks', [rgb(0x0d349e), rgba(0xffffff, 0), rgb(0x0d349e)], { colorNames: ['Color 0'], legend: false, chip: false }),
    wicks_o: line('Open', rgb(0x2962ff), { internal: true }),
    wicks_h: line('High', rgb(0x2962ff), { internal: true }),
    wicks_l: line('Low', rgb(0x2962ff), { internal: true }),
    body: candle('Bollinger Bars Body', [rgb(0x089981), rgb(0xf23645), rgba(0xffffff, 0), rgba(0xffffff, 0), rgb(0x089981), rgb(0xf23645)], { colorNames: ['Color 0', 'Color 1'] }),
    body_o: line('Open', rgb(0x089981), { internal: true }),
    body_h: line('High', rgb(0x089981), { internal: true }),
    body_l: line('Low', rgb(0x089981), { internal: true }),
  },
  ready: true,
  // Ported from studies/src/indb.rs calc_bollinger_bars.
  calcRaw(c) {
    const d = c.d;
    const n = c.n;
    c.set('wicks', d.l.slice());
    c.set('wicks_o', d.h.slice());
    c.set('wicks_h', d.h.slice());
    c.set('wicks_l', d.l.slice());
    // A plain loop: Uint8Array.from(src, fn) is several times slower in V8.
    const states = new Uint8Array(n);
    for (let i = 0; i < n; i++) states[i] = d.c[i]! >= d.o[i]! ? 0 : 1;
    c.colors('body', states);
    c.set('body', d.c.slice());
    c.set('body_o', d.o.slice());
    c.set('body_h', d.h.slice());
    c.set('body_l', d.l.slice());
    c.draw.candlesFlags(c.p('wicks'), c.p('wicks_o'), c.p('wicks_h'), c.p('wicks_l'), CANDLE_PARTS, 0, 0);
    c.draw.candlesFlags(c.p('body'), c.p('body_o'), c.p('body_h'), c.p('body_l'), CANDLE_PARTS, 0, 0);
  },
});
`;export{n as default};
