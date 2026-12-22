const n=`// Parabolic SAR Strategy (st_psar) as a strategy script: the script's own SAR (started on the second
// candle from the direction of its close); on each closed candle a stop order the other way at the
// next candle's SAR, the opposite one cancelled. Plots the SAR and the next candle's SAR. Rules of
// scripts.rs \`Psar\`.
import { cross, float, rgb, strategy } from '../../../sdk';
import * as ta from '../../../ta';
import { fmax, fmin } from '../../../num';

export default strategy({
  id: 'st_psar',
  name: 'Parabolic SAR Strategy',
  inputs: {
    start: float('start', 0.02, { step: 0.01 }),
    increment: float('increment', 0.02, { step: 0.01 }),
    maximum: float('maximum', 0.2, { step: 0.01 }),
  },
  plots: {
    sar: cross('Plot', rgb(0xff9800), { width: 3 }),
    next: cross('Plot', rgb(0x00bcd4), { width: 3 }),
  },
  account: { capital: 1000, currency: 'USD', size: 0.1, sizeIn: 'lots', stack: 1, marginLong: 1, marginShort: 1 },
  calc(inputs, bars, out) {
    const n = bars.n;
    const { h, l, c } = bars;
    const start = inputs.start as number;
    const inc = inputs.increment as number;
    const max = inputs.maximum as number;
    const sars = ta.nan(n);
    const nexts = ta.nan(n);
    const ups = ta.nan(n);
    let uptrend: boolean | null = null;
    let ep = NaN;
    let af = start;
    let next = NaN;
    for (let i = 1; i < n; i++) {
      let first = false;
      let sar = next;
      if (i === 1) {
        let prevSar: number;
        let prevEp: number;
        if (c[i]! > c[i - 1]!) {
          uptrend = true;
          ep = h[i]!;
          prevSar = l[i - 1]!;
          prevEp = h[i]!;
        } else {
          uptrend = false;
          ep = l[i]!;
          prevSar = h[i - 1]!;
          prevEp = l[i]!;
        }
        first = true;
        sar = prevSar + start * (prevEp - prevSar);
      }
      if (uptrend === true) {
        if (sar > l[i]!) {
          first = true;
          uptrend = false;
          sar = fmax(ep, h[i]!);
          ep = l[i]!;
          af = start;
        }
      } else if (sar < h[i]!) {
        first = true;
        uptrend = true;
        sar = fmin(ep, l[i]!);
        ep = h[i]!;
        af = start;
      }
      const up = uptrend === true;
      if (!first) {
        if (up) {
          if (h[i]! > ep) {
            ep = h[i]!;
            af = fmin(af + inc, max);
          }
        } else if (l[i]! < ep) {
          ep = l[i]!;
          af = fmin(af + inc, max);
        }
      }
      if (up) {
        sar = fmin(sar, l[i - 1]!);
        if (i > 1) sar = fmin(sar, l[i - 2]!);
      } else {
        sar = fmax(sar, h[i - 1]!);
        if (i > 1) sar = fmax(sar, h[i - 2]!);
      }
      next = sar + af * (ep - sar);
      sars[i] = sar;
      nexts[i] = next;
      ups[i] = up ? 1 : 0;
    }
    out.sar = sars;
    out.next = nexts;
    return { up: ups };
  },
  onCandle(inputs, c, me) {
    if (c.i === 0 || !c.confirmed) return;
    const next = c.at('next');
    if (c.at('up') === 1) {
      me.sell('ParSE', { stop: next });
      me.cancel('ParLE');
    } else {
      me.buy('ParLE', { stop: next });
      me.cancel('ParSE');
    }
  },
});
`;export{n as default};
