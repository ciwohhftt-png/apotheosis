const n=`// Up/Down Volume (updownvol). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_up_down_volume.
import { indicator, bool, choice, circles, columns, on, rgb, rgba } from '../../sdk';
import { upDown } from '../plain/_lib';

export default indicator({
  id: 'updownvol', name: 'Up/Down Volume', short: 'Up/Dn Vol', format: 'volume', calculation: false,
  inputs: {
    customTf: bool('Use custom timeframe', false, { tip: 'Apotheosis splits each bar\\'s volume exactly by aggressor side (taker buys and taker sells), so no lower timeframe is scanned and these inputs do not change the result.', unavailable: true }),
    tf: choice('Timeframe', ['1 minute', '3 minutes', '5 minutes', '15 minutes', '30 minutes', '1 hour', '2 hours', '4 hours', '6 hours', '8 hours', '12 hours', '1 day'], '1 minute', { legendAlways: true, when: on('customTf'), unavailable: true }),
  },
  plots: {
    up: columns('Up Volume', rgba(0x4caf50, 40)),
    down: columns('Down Volume', rgba(0xf23645, 40)),
    delta: circles('Delta', [rgb(0x4caf50), rgb(0xf23645)], { colorNames: ['Color 0', 'Color 1'], chip: false }),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_up_down_volume.
  calcRaw(c) {
    const [up, down] = upDown(c);
    const n = c.n;
    // One plain loop: TypedArray.from(src, fn) and .map are several times slower in V8.
    const delta = new Float64Array(n);
    const states = new Uint8Array(n);
    const neg = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const v = up[i]! - down[i]!;
      delta[i] = v;
      states[i] = v > 0 ? 0 : 1;
      neg[i] = -down[i]!;
    }
    c.colors('delta', states);
    c.set('up', up);
    c.set('down', neg);
    c.set('delta', delta);
  },
});
`;export{n as default};
