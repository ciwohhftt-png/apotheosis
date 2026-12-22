const t=`// Pivot Points High Low (pivotshl). Metadata generated from the Rust catalog by scripts/gen-indicators.mjs;
// calc: studies/src/indb.rs calc_pivots_hl.
import { LBL_DOWN, LBL_UP } from '../../draw';
import { indicator, color, int, line, obj, rgb, rgba } from '../../sdk';
import * as ta from '../../ta';
import { priceDecimals } from '../../util';
import { isPivot, priceText } from './_lib';

export default indicator({
  id: 'pivotshl', name: 'Pivot Points High Low', short: 'Pivots HL', overlay: true, calculation: false,
  inputs: {
    leftH: int('Pivot High', 10, { max: 5000, group: 'Length left / right', inline: 'ph' }),
    rightH: int('/', 10, { max: 5000, group: 'Length left / right', inline: 'ph' }),
    leftL: int('Pivot Low', 10, { max: 5000, group: 'Length left / right', inline: 'pl' }),
    rightL: int('/', 10, { max: 5000, group: 'Length left / right', inline: 'pl' }),
    textH: color('Pivot High', rgb(0x363a45), { group: 'Text color / label color', inline: 'ch' }),
    labelH: color('', rgb(0xffffff), { group: 'Text color / label color', inline: 'ch' }),
    textL: color('Pivot Low', rgb(0x363a45), { group: 'Text color / label color', inline: 'cl' }),
    labelL: color('', rgb(0xffffff), { group: 'Text color / label color', inline: 'cl' }),
  },
  plots: {
    objects: line('', rgba(0x000000, 0), { internal: true }),
  },
  objects: {
    labels: obj('Pane labels', 'labels'),
  },
  ready: true,
  // Ported from studies/src/indb.rs calc_pivots_hl.
  calcRaw(c) {
    c.set('objects', ta.nan(c.n));
    const d = c.d;
    const n = c.n;
    const dec = priceDecimals(d);
    const lh = c.i('leftH');
    const rh = c.i('rightH');
    const ll = c.i('leftL');
    const rl = c.i('rightL');
    const th = c.color('textH');
    const bh = c.color('labelH');
    const tl = c.color('textL');
    const bl = c.color('labelL');
    c.draw.group(0);
    for (let p = 0; p < n; p++) {
      if (isPivot(d.h, p, lh, rh, true)) {
        c.draw.label({ bar: p, price: d.h[p], style: LBL_DOWN, color: bh, text_color: th, text: priceText(d.h[p]!, dec) });
      }
      if (isPivot(d.l, p, ll, rl, false)) {
        c.draw.label({ bar: p, price: d.l[p], style: LBL_UP, color: bl, text_color: tl, text: priceText(d.l[p]!, dec) });
      }
    }
  },
});
`;export{t as default};
