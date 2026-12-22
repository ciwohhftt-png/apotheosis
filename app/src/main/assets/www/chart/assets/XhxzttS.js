const n=`// Elder Force Index (efi). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_efi.
import { indicator, band, int, line, rgb } from '../../sdk';
import * as ta from '../../ta';

export default indicator({
  id: 'efi', name: 'Elder Force Index', short: 'EFI', format: 'volume',
  inputs: {
    length: int('Length', 13),
  },
  plots: {
    efi: line('Elder Force Index', rgb(0xf23645)),
  },
  bands: {
    zero: band('Zero', 0, rgb(0x787b86)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_efi.
  calcRaw(c) {
    const d = c.d;
    const ch = ta.change(d.c, 1);
    const n = c.n;
    const raw = new Float64Array(n);
    for (let i = 0; i < n; i++) raw[i] = ch[i]! * d.v[i]!;
    c.set('efi', ta.ema(raw, c.i('length')));
  },
});
`;export{n as default};
