// Ringkasan teknikal (Beli/Jual) dari candle yang sedang dimuat. Ditulis sendiri, rumus umum.
import { ema, rsi, stoch } from './indicators';
import type { Candle } from './types';
import { openSheet } from './ui';
import { h, numLocale } from './util';

export type Vote = -1 | 0 | 1;
export interface Row { name: string; value: number; vote: Vote }

const LENS = [10, 20, 30, 50, 100, 200];
const at = (a: ArrayLike<number | null | undefined>, back = 0): number | null => {
  const v = a[a.length - 1 - back];
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
};
const sign = (n: number): Vote => (n > 0 ? 1 : n < 0 ? -1 : 0);
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;

export function analyze(cs: Candle[]): { ma: Row[]; osc: Row[] } {
  const c = cs.map(x => x.close);
  const ma: Row[] = [];
  const osc: Row[] = [];
  const last = c[c.length - 1];
  if (last === undefined) return { ma, osc };
  for (const n of LENS) {
    if (c.length < n) continue;
    const s = mean(c.slice(-n));
    ma.push({ name: `SMA ${n}`, value: s, vote: sign(last - s) });
    const e = at(ema(c, n));
    if (e !== null) ma.push({ name: `EMA ${n}`, value: e, vote: sign(last - e) });
  }
  const r = rsi(c, 14);
  const r0 = at(r), r1 = at(r, 1);
  if (r0 !== null && r1 !== null) osc.push({ name: 'RSI 14', value: r0, vote: r0 < 30 && r0 > r1 ? 1 : r0 > 70 && r0 < r1 ? -1 : 0 });
  const [kv, dv] = stoch(cs, 14, 3, 3);
  const k = at(kv), d = at(dv);
  if (k !== null && d !== null) osc.push({ name: 'Stoch 14 3 3', value: k, vote: k < 20 && k > d ? 1 : k > 80 && k < d ? -1 : 0 });
  if (c.length >= 35) {
    const fast = ema(c, 12), slow = ema(c, 26);
    const macd: number[] = [];
    c.forEach((_, i) => {
      const f = fast[i], s = slow[i];
      if (typeof f === 'number' && typeof s === 'number') macd.push(f - s);
    });
    const sig = at(ema(macd, 9)), m = at(macd);
    if (m !== null && sig !== null) osc.push({ name: 'MACD 12 26 9', value: m, vote: sign(m - sig) });
  }
  if (c.length > 10) {
    const m = last - c[c.length - 11]!;
    osc.push({ name: 'Momentum 10', value: m, vote: sign(m) });
  }
  return { ma, osc };
}

export const score = (rows: Row[]) => (rows.length ? mean(rows.map(r => r.vote)) : 0);
export const label = (s: number) =>
  s > 0.5 ? 'Strong buy' : s > 0.1 ? 'Buy' : s < -0.5 ? 'Strong sell' : s < -0.1 ? 'Sell' : 'Neutral';
const color = (s: number) => (s > 0.1 ? '#2962ff' : s < -0.1 ? '#f23645' : '#8c8c8c');

function gauge(title: string, rows: Row[]): HTMLElement {
  const s = score(rows);
  const a = Math.PI * (1 - (s + 1) / 2); // -1 = kiri, +1 = kanan
  const el = h('div', {});
  el.style.cssText = 'text-align:center;flex:1;min-width:96px';
  const n = (v: Vote) => rows.filter(r => r.vote === v).length;
  el.innerHTML = `<div>${title}</div><svg viewBox="0 0 100 56" width="100%" style="max-width:150px" fill="none">
<path d="M10 50A40 40 0 0 1 90 50" stroke="#8884" stroke-width="7"/>
<path d="M50 50L${50 + 32 * Math.cos(a)} ${50 - 32 * Math.sin(a)}" stroke="currentColor" stroke-width="2.5"/>
</svg><b style="color:${color(s)}">${rows.length ? label(s) : '—'}</b><div style="font-size:11px;opacity:.7">Sell ${n(-1)} · Neutral ${n(0)} · Buy ${n(1)}</div>`;
  return el;
}

function table(title: string, rows: Row[]): HTMLElement {
  const el = h('div', {});
  el.style.cssText = 'margin-top:14px;font-size:13px';
  const fmt = (v: number) => v.toLocaleString(numLocale(), { maximumSignificantDigits: 7 });
  el.innerHTML = `<b>${title}</b>` + rows.map(r =>
    `<div style="display:flex;gap:8px;padding:5px 0;border-bottom:1px solid #8883;box-sizing:border-box;max-width:100%"><span style="flex:1;min-width:0">${r.name}</span><span style="font-variant-numeric:tabular-nums">${fmt(r.value)}</span><span style="flex:none;min-width:52px;text-align:right;color:${color(r.vote)}">${r.vote > 0 ? 'Buy' : r.vote < 0 ? 'Sell' : 'Neutral'}</span></div>`).join('');
  return el;
}

/** Sheet Technicals; angka diperbarui tiap 3 detik selama terbuka. */
export function openTechnicals(candles: () => Candle[], title: () => string): void {
  const body = h('div', { class: 'settings tech' });
  body.style.cssText = 'padding:0 16px 16px;box-sizing:border-box'; // kolom suara tidak terpotong tepi sheet
  const render = () => {
    const { ma, osc } = analyze(candles());
    const head = h('div', {});
    head.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px';
    head.append(gauge('Oscillators', osc), gauge('Summary', [...osc, ...ma]), gauge('Moving averages', ma));
    const sub = h('div', {});
    sub.style.cssText = 'font-size:12px;opacity:.7;margin-bottom:8px';
    sub.textContent = title();
    body.replaceChildren(sub, head, table('Oscillators', osc), table('Moving averages', ma));
  };
  render();
  const timer = setInterval(render, 3000);
  openSheet('Technicals', body, { tall: true, onClose: () => clearInterval(timer) });
}
