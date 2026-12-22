const n=`// Money Flow Index (mfi). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_mfi.
import { indicator, band, fill, int, line, rgb, rgba } from '../../sdk';
import { mfiOf } from './_lib';

export default indicator({
  id: 'mfi', name: 'Money Flow Index', short: 'MFI', precision: 2,
  inputs: {
    length: int('Length', 14, { max: 2000 }),
  },
  plots: {
    mf: line('MF', rgb(0x7e57c2)),
  },
  bands: {
    overbought: band('Overbought', 80, rgb(0x787b86)),
    middle: band('Middle Band', 50, rgba(0x787b86, 50)),
    oversold: band('Oversold', 20, rgb(0x787b86)),
  },
  fills: {
    background: fill('Background', 'overbought', 'oversold', rgba(0x7e57c2, 10)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_mfi.
  calcRaw(c) {
    c.set('mf', mfiOf(c.d, c.i('length')));
  },
});
`;export{n as default};
