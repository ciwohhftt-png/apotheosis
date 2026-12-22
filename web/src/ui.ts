import type { Markets } from './market';
import { TFS } from './tf';
import { EX_NAME, nameOf } from './types';
import type { ChartType, ExId, Market, MType } from './types';
import { h } from './util';
import { LUCIDE, nodeToSvg } from './icons';

/** Ikon khusus alat gambar (garis + simpul) dan fx/clear: tidak ada padanannya di Lucide. Lainnya = Lucide (icons.ts). */
const PATHS: Record<string, string> = {
  fx: '<path d="M4 20c4 0 3-16 8-16M5 10h7"/><path d="M13 13l7 7M20 13l-7 7"/>',
  trend: '<path d="M4 19L20 5"/><circle cx="4" cy="19" r="1.7"/><circle cx="20" cy="5" r="1.7"/>',
  ray: '<path d="M4 18L22 6"/><circle cx="4" cy="18" r="1.7"/><circle cx="13" cy="12" r="1.4"/>',
  hline: '<path d="M3 12h18"/><circle cx="12" cy="12" r="1.7"/>',
  vline: '<path d="M12 3v18"/><circle cx="12" cy="12" r="1.7"/>',
  channel: '<path d="M3 14L17 4M7 20L21 10"/><path d="M3 14l4 6M17 4l4 6" stroke-dasharray="2 2"/>',
  fib: '<path d="M3 4h18M3 9h18M3 15h18M3 20h18"/><path d="M6 20L18 4" stroke-dasharray="2 2"/>',
  fibext: '<path d="M3 5h18M3 11h18M3 17h18"/><path d="M4 19l5-8 4 5 6-11"/>',
  long: '<path d="M3 4h18M3 15h18M3 20h18"/><path d="M12 13V7M9 9.5L12 7l3 2.5"/>',
  short: '<path d="M3 4h18M3 9h18M3 20h18"/><path d="M12 11v6M9 14.5L12 17l3-2.5"/>',
  tree: '<path d="M12 4l9 5-9 5-9-5zM3 14l9 5 9-5"/>',
  clear: '<path d="M4 7h16M10 4h4M6 7l1 13h10l1-13"/><path d="M10 11l4 4M14 11l-4 4"/>',
};

export function ico(name: keyof typeof PATHS | string, size = 20, sw = 1.8): HTMLElement {
  const s = h('span', { class: 'ico' });
  s.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${LUCIDE[name] ? nodeToSvg(LUCIDE[name]) : PATHS[name] || ''}</svg>`;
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

export function openSheet(title: string, body: HTMLElement, o: { onClose?: () => void; tall?: boolean; grace?: number } = {}): { close: () => void } {
  const back = h('div', { class: 'backdrop' });
  // grace (ms): sheet dibuka saat jari masih menekan (tekan-tahan) -> abaikan ketukan susulan sebentar
  if (o.grace) {
    back.style.pointerEvents = 'none';
    setTimeout(() => (back.style.pointerEvents = ''), o.grace);
  }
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

/** Sheet satu kolom teks (alat Teks). onOk hanya bila isi tidak kosong; Cancel / ditutup / kosong = onCancel. */
export function askText(title: string, init: string, onOk: (t: string) => void, onCancel: () => void, o: { placeholder?: string; max?: number; ok?: string } = {}): void {
  const input = h('input', { class: 'txt-in', type: 'text', maxlength: o.max || 200, placeholder: o.placeholder || 'Type text', autocomplete: 'off', spellcheck: 'false', value: init }) as HTMLInputElement;
  let fin = false;
  const done = (yes: boolean): void => {
    if (fin) return;
    fin = true;
    const v = input.value.trim();
    sheet.close();
    if (yes && v) onOk(v);
    else onCancel();
  };
  const sheet = openSheet(
    title,
    h(
      'div',
      { class: 'txt' },
      input,
      h('div', { class: 'txt-btns' }, h('button', { class: 'btn', onClick: () => done(false) }, 'Cancel'), h('button', { class: 'btn pri', onClick: () => done(true) }, o.ok || 'Done')),
    ),
    {
      onClose: () => {
        if (fin) return;
        fin = true;
        onCancel();
      },
    },
  );
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') done(true);
    else if (e.key === 'Escape') {
      e.stopPropagation();
      done(false);
    }
  });
  input.focus();
  setTimeout(() => input.focus(), 120);
}

/** Sheet konfirmasi (mis. hapus daftar). onOk hanya bila tombol merah ditekan. */
export function askConfirm(title: string, msg: string, okLabel: string, onOk: () => void): void {
  const sheet = openSheet(
    title,
    h(
      'div',
      { class: 'txt' },
      h('p', { class: 'cf-msg' }, msg),
      h(
        'div',
        { class: 'txt-btns' },
        h('button', { class: 'btn', onClick: () => sheet.close() }, 'Cancel'),
        h(
          'button',
          {
            class: 'btn pri dng',
            onClick: () => {
              sheet.close();
              onOk();
            },
          },
          okLabel,
        ),
      ),
    ),
  );
}

/* ------------------------------ pencarian simbol ------------------------------ */

export function openSearch(o: {
  markets: Markets;
  mode: 'chart' | 'watch';
  title?: string;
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
  const sheet = openSheet(o.title || (o.mode === 'watch' ? 'Add to watchlist' : 'Search symbol'), body, { tall: true });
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
    h('div', null, grid, h('div', { class: 'hint' }, 'Tap a timeframe to open it. Press and hold (or right-click) to add or remove it from the quick bar.')),
  );
  for (const t of TFS) {
    const ok = supported(t.id);
    let pressT = 0;
    let touchAt = -1e9;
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
      // mouse (laptop): klik kanan = tambah/hapus dari bar cepat. contextmenu susulan tekan-tahan sentuh diabaikan (sudah ditangani di bawah).
      b.addEventListener('contextmenu', e => {
        e.preventDefault();
        if (performance.now() - touchAt < 2000) return;
        onFav(t.id);
        b.classList.toggle('fav');
      });
      b.addEventListener('touchstart', () => {
        touchAt = performance.now();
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
