// Alert harga (aktif selama app terbuka). Dicek dari ticker bursa tiap 10 dtk.
import { EXCHANGES } from './exchanges';
import { parseKey } from './types';
import { openSheet, toast } from './ui';
import { h } from './util';

const KEY = 'apo.alerts.v1';
const CHECK_MS = 10000;
const MAX = 50;

export interface Alert { id: number; key: string; price: number; up: boolean; hit?: number }

let list: Alert[] = [];
try {
  const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
  if (Array.isArray(raw)) list = raw.filter(a => a && typeof a.key === 'string' && a.price > 0);
} catch { /* kosong */ }

const save = (): void => {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { toast('Alert could not be saved'); }
};

export const isHit = (a: Alert, last: number): boolean => (a.up ? last >= a.price : last <= a.price);

function beep(): void {
  try {
    navigator.vibrate?.([200, 100, 200]);
    const ac = new AudioContext();
    const o = ac.createOscillator();
    o.frequency.value = 880;
    o.connect(ac.destination);
    o.onended = () => void ac.close();
    o.start();
    o.stop(ac.currentTime + 0.4);
  } catch { /* suara opsional */ }
}

let busy = false;
async function check(): Promise<void> {
  const live = list.filter(a => !a.hit);
  if (busy || !live.length || document.hidden) return;
  busy = true;
  try {
    const groups = new Set(live.map(a => { const k = parseKey(a.key); return k ? `${k.ex} ${k.type}` : ''; }));
    for (const g of groups) {
      if (!g) continue;
      const [ex, type] = g.split(' ') as ['bybit' | 'bitget', 'spot' | 'perp'];
      try {
        const tk = await EXCHANGES[ex].tickers(type);
        for (const a of list) {
          const k = parseKey(a.key);
          if (a.hit || !k || k.ex !== ex || k.type !== type) continue;
          const last = tk.get(k.id)?.last;
          if (last !== undefined && last > 0 && isHit(a, last)) {
            a.hit = Date.now();
            save();
            beep();
            toast(`Alert: ${a.key} ${a.up ? '≥' : '≤'} ${a.price}`, 8000);
          }
        }
      } catch { /* bursa gagal: coba lagi di putaran berikutnya */ }
    }
  } finally {
    busy = false;
  }
}
setInterval(() => void check(), CHECK_MS);

export function openAlerts(key: string, last: () => number | undefined): void {
  const input = h('input', { class: 'txt-in', type: 'text', inputmode: 'decimal', placeholder: 'Target price', autocomplete: 'off' }) as HTMLInputElement;
  const rows = h('div', { class: 'list' });
  const render = (): void => {
    rows.replaceChildren(
      ...list.map(a =>
        h('div', { class: 'al-row' },
          h('span', null, `${a.key} ${a.up ? '≥' : '≤'} ${a.price}${a.hit ? ' ✓' : ''}`),
          h('button', { class: 'btn', onClick: () => { list = list.filter(x => x.id !== a.id); save(); render(); } }, 'Delete'))),
    );
  };
  const add = (): void => {
    const price = Number(input.value.trim().replace(',', '.'));
    const now = last();
    if (!(price > 0)) return toast('Enter a valid price');
    if (!now) return toast('Price not loaded yet');
    if (list.length >= MAX) return toast('Too many alerts');
    list.unshift({ id: Date.now(), key, price, up: price > now });
    input.value = '';
    save();
    render();
  };
  input.addEventListener('keydown', e => { if (e.key === 'Enter') add(); });
  render();
  openSheet(`Alerts · ${key}`, h('div', { class: 'txt' },
    input,
    h('button', { class: 'btn pri', onClick: add }, 'Add alert'),
    h('small', null, 'Alerts only fire while the app is open.'),
    rows), { tall: true });
}
