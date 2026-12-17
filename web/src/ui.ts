import type { Markets } from './market';
import { TFS } from './tf';
import { EX_NAME, nameOf } from './types';
import type { ChartType, ExId, Market, MType } from './types';
import { h } from './util';

const PATHS: Record<string, string> = {
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  chart: '<path d="M3 17l5-6 4 3 8-9"/><path d="M3 21h18"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  candles: '<path d="M8 4v3M8 17v3M16 3v4M16 15v6"/><rect x="6" y="7" width="4" height="10"/><rect x="14" y="7" width="4" height="8"/>',
  more: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>',
  jump: '<path d="M7 6l6 6-6 6M13 6l6 6-6 6"/>',
  fx: '<path d="M4 20c4 0 3-16 8-16M5 10h7"/><path d="M13 13l7 7M20 13l-7 7"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
};

export function ico(name: keyof typeof PATHS | string, size = 20): HTMLElement {
  const s = h('span', { class: 'ico' });
  s.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${PATHS[name] || ''}</svg>`;
  return s;
}

/* ------------------------------ toast ------------------------------ */

let toastEl: HTMLElement | null = null;
let toastT = 0;
export function toast(msg: string, ms = 2600): void {
  if (!toastEl) {
    toastEl = h('div', { class: 'toast' });
    document.body.append(toastEl);
  }
  const el = toastEl;
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(toastT);
  toastT = window.setTimeout(() => el.classList.remove('on'), ms);
}

/* ------------------------------ sheet ------------------------------ */

const stack: Array<() => void> = [];

export function openSheet(title: string, body: HTMLElement, o: { onClose?: () => void; tall?: boolean } = {}): { close: () => void } {
  const back = h('div', { class: 'backdrop' });
  const sheet = h(
    'div',
    { class: 'sheet' + (o.tall ? ' tall' : '') },
    h('div', { class: 'sheet-h' }, h('b', null, title), h('button', { class: 'x', 'aria-label': 'Close', onClick: () => close() }, ico('close'))),
    body,
  );
  back.addEventListener('click', e => {
    if (e.target === back) close();
  });
  back.append(sheet);
  document.body.append(back);
  requestAnimationFrame(() => back.classList.add('on'));
  function close(): void {
    const i = stack.indexOf(close);
    if (i >= 0) stack.splice(i, 1);
    back.remove();
    if (o.onClose) o.onClose();
  }
  stack.push(close);
  return { close };
}

/** Tutup sheet paling atas. true bila ada yang ditutup (dipakai tombol Back Android). */
export function closeTopSheet(): boolean {
  const f = stack[stack.length - 1];
  if (!f) return false;
  f();
  return true;
}

/* ------------------------------ pencarian simbol ------------------------------ */

export function openSearch(o: {
  markets: Markets;
  mode: 'chart' | 'watch';
  inWatch: (key: string) => boolean;
  keyOfMarket: (m: Market) => string;
  onPick: (m: Market) => void;
}): void {
  let ex: ExId | '' = '';
  let type: MType | '' = '';
  const input = h('input', {
    class: 'search-in',
    type: 'text',
    placeholder: 'Search symbol, e.g. BTC or ETHUSDT',
    autocomplete: 'off',
    autocapitalize: 'characters',
    spellcheck: 'false',
  }) as HTMLInputElement;
  const chips = h('div', { class: 'chips' });
  const list = h('div', { class: 'list' });

  const chip = (label: string, on: boolean, fn: () => void) => h('button', { class: 'chip' + (on ? ' on' : ''), onClick: fn }, label);

  function renderChips(): void {
    chips.replaceChildren(
      chip('All', !ex, () => ((ex = ''), renderChips(), renderList())),
      chip('Bybit', ex === 'bybit', () => ((ex = 'bybit'), renderChips(), renderList())),
      chip('Bitget', ex === 'bitget', () => ((ex = 'bitget'), renderChips(), renderList())),
      h('span', { class: 'sep' }),
      chip('Any', !type, () => ((type = ''), renderChips(), renderList())),
      chip('Spot', type === 'spot', () => ((type = 'spot'), renderChips(), renderList())),
      chip('Perp', type === 'perp', () => ((type = 'perp'), renderChips(), renderList())),
    );
  }

  function renderList(): void {
    if (!o.markets.list.length) {
      list.replaceChildren(h('div', { class: 'empty' }, 'Symbol list is not loaded yet. Check your connection and reopen this panel.'));
      return;
    }
    const res = o.markets.search(input.value, { ex: ex || undefined, type: type || undefined });
    if (!res.length) {
      list.replaceChildren(h('div', { class: 'empty' }, 'No symbols found.'));
      return;
    }
    list.replaceChildren(
      ...res.map(m => {
        const key = o.keyOfMarket(m);
        const mark = h('span', { class: 'chk' });
        const paint = () => mark.replaceChildren(o.mode === 'watch' ? ico(o.inWatch(key) ? 'check' : 'plus', 18) : '');
        paint();
        return h(
          'div',
          {
            class: 'row',
            onClick: () => {
              o.onPick(m);
              if (o.mode === 'watch') paint();
              else sheet.close();
            },
          },
          h('div', { class: 'row-main' }, h('b', null, nameOf(m)), h('small', null, `${m.base}/${m.quote}`)),
          h('div', { class: 'row-tags' }, h('span', { class: 'tag' }, m.type === 'perp' ? 'PERP' : 'SPOT'), h('span', { class: 'tag ex' }, EX_NAME[m.ex])),
          mark,
        );
      }),
    );
  }

  input.addEventListener('input', renderList);
  const body = h('div', { class: 'search' }, h('div', { class: 'search-box' }, ico('search', 18), input), chips, list);
  const sheet = openSheet(o.mode === 'watch' ? 'Add to watchlist' : 'Search symbol', body, { tall: true });
  renderChips();
  renderList();
  input.focus();
  setTimeout(() => input.focus(), 120);
}

/* ------------------------------ tipe chart ------------------------------ */

export const CHART_TYPES: Array<{ id: ChartType; label: string }> = [
  { id: 'candles', label: 'Candles' },
  { id: 'hollow', label: 'Hollow candles' },
  { id: 'bars', label: 'Bars' },
  { id: 'line', label: 'Line' },
  { id: 'area', label: 'Area' },
  { id: 'baseline', label: 'Baseline' },
  { id: 'ha', label: 'Heikin Ashi' },
];

export function openTypeSheet(cur: ChartType, onPick: (t: ChartType) => void): void {
  const sheet = openSheet(
    'Chart type',
    h(
      'div',
      { class: 'list' },
      ...CHART_TYPES.map(t =>
        h(
          'div',
          {
            class: 'row' + (t.id === cur ? ' sel' : ''),
            onClick: () => {
              onPick(t.id);
              sheet.close();
            },
          },
          ico('candles', 18),
          h('div', { class: 'row-main' }, h('b', null, t.label)),
          t.id === cur ? ico('check', 18) : null,
        ),
      ),
    ),
  );
}

/* ------------------------------ timeframe ------------------------------ */

export function openTfSheet(cur: string, supported: (id: string) => boolean, favs: string[], onPick: (id: string) => void, onFav: (id: string) => void): void {
  const grid = h('div', { class: 'tf-grid' });
  const sheet = openSheet(
    'Timeframe',
    h('div', null, grid, h('div', { class: 'hint' }, 'Tap a timeframe to open it. Press and hold to add or remove it from the quick bar.')),
  );
  for (const t of TFS) {
    const ok = supported(t.id);
    let pressT = 0;
    const b = h(
      'button',
      { class: 'tfc' + (t.id === cur ? ' on' : '') + (ok ? '' : ' off') + (favs.includes(t.id) ? ' fav' : '') },
      t.id,
    );
    if (ok) {
      b.addEventListener('click', () => {
        if (pressT === -1) return;
        onPick(t.id);
        sheet.close();
      });
      b.addEventListener('touchstart', () => {
        pressT = window.setTimeout(() => {
          pressT = -1;
          onFav(t.id);
          b.classList.toggle('fav');
          setTimeout(() => (pressT = 0), 300);
        }, 550);
      });
      const cancel = () => {
        if (pressT > 0) clearTimeout(pressT);
        if (pressT !== -1) pressT = 0;
      };
      b.addEventListener('touchend', cancel);
      b.addEventListener('touchmove', cancel);
    }
    grid.append(b);
  }
}
