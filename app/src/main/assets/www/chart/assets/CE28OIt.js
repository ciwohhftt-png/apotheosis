const e=`// Volume Delta (voldelta). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/indb.rs calc_volume_delta.
import { CANDLE_PARTS } from '../../draw';
import { fmax, fmin } from '../../num';
import { indicator, band, bool, candle, choice, line, on, rgb } from '../../sdk';
import { upDown } from '../plain/_lib';

export default indicator({
  id: 'voldelta', name: 'Volume Delta', format: 'volume', calculation: false,
  inputs: {
    aggregation: choice('Data aggregation', ['Time', '1 tick'], 'Time', { tip: 'Apotheosis splits each bar\\'s volume exactly by aggressor side (taker buys and taker sells), so no lower timeframe is scanned and these inputs do not change the result.', unavailable: true }),
    customTf: bool('Use custom timeframe', false, { tip: 'Apotheosis splits each bar\\'s volume exactly by aggressor side (taker buys and taker sells), so no lower timeframe is scanned and these inputs do not change the result.', unavailable: true }),
    tf: choice('Timeframe', ['1 minute', '3 minutes', '5 minutes', '15 minutes', '30 minutes', '1 hour', '2 hours', '4 hours', '6 hours', '8 hours', '12 hours', '1 day'], '1 minute', { legendAlways: true, when: on('customTf'), unavailable: true }),
  },
  plots: {
    delta: candle('Volume Delta', [rgb(0x089981), rgb(0xf23645), rgb(0x089981), rgb(0xf23645), rgb(0x089981), rgb(0xf23645)], { colorNames: ['Color 0', 'Color 1'] }),
    delta_o: line('Open', rgb(0x089981), { internal: true }),
    delta_h: line('High', rgb(0x089981), { internal: true }),
    delta_l: line('Low', rgb(0x089981), { internal: true }),
  },
  bands: {
    level: band('Level', 0, rgb(0x808080)),
  },
  ready: true,
  // Ported from studies/src/indb.rs calc_volume_delta.
  calcRaw(c) {
    const [up, down] = upDown(c);
    const n = c.n;
    // One plain loop: TypedArray.from(src, fn) and .map are several times slower in V8.
    const delta = new Float64Array(n);
    const states = new Uint8Array(n);
    const o = new Float64Array(n);
    const h = new Float64Array(n);
    const l = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const v = up[i]! - down[i]!;
      delta[i] = v;
      states[i] = v > 0 ? 0 : 1;
      o[i] = Number.isFinite(v) ? 0 : NaN;
      h[i] = fmax(v, 0);
      l[i] = fmin(v, 0);
    }
    c.colors('delta', states);
    c.set('delta_o', o);
    c.set('delta_h', h);
    c.set('delta_l', l);
    c.set('delta', delta);
    c.draw.candlesFlags(c.p('delta'), c.p('delta_o'), c.p('delta_h'), c.p('delta_l'), CANDLE_PARTS, 0, 0);
  },
});
`;export{e as default};
