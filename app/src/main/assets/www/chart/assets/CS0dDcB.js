const s=`// MA Cross (macross). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_ma_cross.
import { indicator, cross, int, line, rgb } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'macross', name: 'MA Cross', overlay: true,
  inputs: {
    short: int('Short MA Length', 9),
    long: int('Long MA Length', 21),
  },
  plots: {
    short: line('Short MA', rgb(0xff6d00)),
    long: line('Long MA', rgb(0x43a047)),
    cross: cross('Cross', rgb(0x2962ff), { width: 4, chip: false }),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_ma_cross.
  calcRaw(c) {
    const s = ta.sma(c.d.c, c.i('short'));
    const l = ta.sma(c.d.c, c.i('long'));
    const n = c.n;
    const cross = ta.nan(n);
    for (let i = 1; i < n; i++) {
      const a = s[i]!;
      const b = l[i]!;
      const pa = s[i - 1]!;
      const pb = l[i - 1]!;
      if (a !== a || b !== b || pa !== pa || pb !== pb) continue;
      if ((a > b) !== (pa > pb)) cross[i] = a;
    }
    c.set('short', s);
    c.set('long', l);
    c.set('cross', cross);
  },
});
`;export{s as default};
