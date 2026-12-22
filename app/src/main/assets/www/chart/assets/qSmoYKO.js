const n=`// RCI Ribbon (rciribbon). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/studies.rs calc_rci_ribbon.
import { indicator, band, fill, int, line, rgb, rgba, source } from '../../sdk';
import { rciOf } from './_lib';

export default indicator({
  id: 'rciribbon', name: 'RCI Ribbon', precision: 2,
  inputs: {
    source: source('Source', 'close'),
    short: int('Short RCI Length', 10, { min: 2, max: 5000 }),
    middle: int('Middle RCI Length', 30, { min: 2, max: 5000 }),
    long: int('Long RCI Length', 50, { min: 2, max: 5000 }),
  },
  plots: {
    short: line('Short RCI', rgb(0x2962ff)),
    middle: line('Middle RCI', rgb(0xf23645)),
    long: line('Long RCI', rgb(0x4caf50)),
  },
  bands: {
    middle: band('Middle band', 0, rgb(0x808080)),
    upper: band('Upper band', 80, rgb(0x808080)),
    lower: band('Lower band', -80, rgb(0x808080)),
  },
  fills: {
    background: fill('Hlines Background', 'upper', 'lower', rgba(0x2962ff, 10)),
  },
  ready: true,
  // Ported from studies/src/studies.rs calc_rci_ribbon.
  calcRaw(c) {
    const src = c.src('source');
    c.set('short', rciOf(src, c.i('short')));
    c.set('middle', rciOf(src, c.i('middle')));
    c.set('long', rciOf(src, c.i('long')));
  },
});
`;export{n as default};
