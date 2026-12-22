const n=`// Keltner Channels Strategy (st_kc) as a strategy script: the source crossing over the upper band
// places a buy stop one tick above that candle's high (under the lower band: a sell stop one tick
// under its low); a pending order is cancelled once the source falls back past the middle line or a
// candle reaches the stop. Rules of scripts.rs \`Keltner\`.
import { bool, choice, float, int, line, rgb, source, strategy } from '../../../sdk';
import * as ta from '../../../ta';
import { roundAway } from '../../../num';

const STYLES = ['Average True Range', 'True Range', 'Range'];

/** The price tick the candles' own decimals give (the largest count, 0 to 8, over the last 300
 * candles' prices), as the reference script's stops read it. */
function tickOf(bars: { o: ArrayLike<number>; h: ArrayLike<number>; l: ArrayLike<number>; c: ArrayLike<number>; n: number }): number {
  let best = 0;
  for (let i = Math.max(0, bars.n - 300); i < bars.n; i++) {
    for (const v of [bars.o[i]!, bars.h[i]!, bars.l[i]!, bars.c[i]!]) {
      if (!Number.isFinite(v)) continue;
      let k = 0;
      while (k < 8) {
        const s = v * 10 ** k;
        if (Math.abs(s - roundAway(s)) < 1e-9 + Math.abs(s) * 1e-12) break;
        k++;
      }
      best = Math.max(best, k);
    }
  }
  return 1 / 10 ** best;
}

export default strategy({
  id: 'st_kc',
  name: 'Keltner Channels Strategy',
  inputs: {
    length: int('Length', 20),
    mult: float('Multiplier', 2),
    src: source('Source', 'close'),
    exp: bool('Use Exponential MA', true),
    BandsStyle: choice('Bands Style', ['Average True Range', 'True Range', 'Range'], 'Average True Range'),
    atrlength: int('ATR Length', 10),
  },
  plots: {
    basis: line('Basis', rgb(0x2962ff)),
    upper: line('Upper', rgb(0x2962ff)),
    lower: line('Lower', rgb(0x2962ff)),
  },
  account: { capital: 1000, currency: 'USD', size: 0.1, sizeIn: 'lots', stack: 1, marginLong: 1, marginShort: 1 },
  calc(inputs, bars, out) {
    const n = bars.n;
    const len = Math.max(1, inputs.length as number);
    const mult = inputs.mult as number;
    const src = inputs.src as Float64Array;
    const middle = inputs.exp ? ta.ema(src, len) : ta.sma(src, len);
    const style = STYLES.indexOf(inputs.BandsStyle as string);
    let range: Float64Array;
    if (style === 1) range = ta.tr(bars);
    else if (style === 2) {
      const span = new Float64Array(n);
      for (let i = 0; i < n; i++) span[i] = bars.h[i]! - bars.l[i]!;
      range = ta.rma(span, len);
    } else range = ta.atr(bars, Math.max(1, inputs.atrlength as number));
    const upper = new Float64Array(n);
    const lower = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      upper[i] = middle[i]! + range[i]! * mult;
      lower[i] = middle[i]! - range[i]! * mult;
    }
    out.basis = middle;
    out.upper = upper;
    out.lower = lower;
    // The stop prices of the latest crosses, and whether a cross happened yet.
    const tick = tickOf(bars);
    const buyAt = new Float64Array(n);
    const sellAt = new Float64Array(n);
    const bought = new Float64Array(n);
    const sold = new Float64Array(n);
    for (let k = 0; k < n; k++) {
      const over = k > 0 && src[k]! > upper[k]! && src[k - 1]! <= upper[k - 1]!;
      const under = k > 0 && src[k]! < lower[k]! && src[k - 1]! >= lower[k - 1]!;
      buyAt[k] = over ? bars.h[k]! + tick : k > 0 ? buyAt[k - 1]! : 0;
      sellAt[k] = under ? bars.l[k]! - tick : k > 0 ? sellAt[k - 1]! : 0;
      bought[k] = over ? 1 : k > 0 ? bought[k - 1]! : 0;
      sold[k] = under ? 1 : k > 0 ? sold[k - 1]! : 0;
    }
    return { src: src.slice(), middle, upper, lower, buyAt, sellAt, bought, sold };
  },
  onCandle(inputs, c, me) {
    const crossUp = c.crossUp('src', 'upper');
    const crossDown = c.crossDown('src', 'lower');
    const buyAt = c.at('buyAt');
    const sellAt = c.at('sellAt');
    const src = c.at('src');
    const middle = c.at('middle');
    if (c.at('bought') === 1 && (src < middle || c.h(0) >= buyAt)) me.cancel('KltChLE');
    if (crossUp) me.buy('KltChLE', { stop: buyAt });
    if (c.at('sold') === 1 && (src > middle || c.l(0) <= sellAt)) me.cancel('KltChSE');
    if (crossDown) me.sell('KltChSE', { stop: sellAt });
  },
});
`;export{n as default};
