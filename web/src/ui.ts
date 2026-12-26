import type { Markets } from './market';
import { TFS, addCustomTf, isCustomTf, removeCustomTf } from './tf';
import type { TfUnit } from './tf';
import { EX_NAME, nameOf } from './types';
import type { ChartType, ExId, Market, MType } from './types';
import { avatar, h } from './util';
import { LUCIDE, nodeToSvg } from './icons';

/** Ikon khusus alat gambar (garis + simpul) dan fx/clear: tidak ada padanannya di Lucide. Lainnya = Lucide (icons.ts). */
const PATHS: Record<string, string> = {
  fx: '<path d="M4 20c4 0 3-16 8-16M5 10h7"/><path d="M13 13l7 7M20 13l-7 7"/>',
  trend: '<path d="M4 19L20 5"/><circle cx="4" cy="19" r="1.7"/><circle cx="20" cy="5" r="1.7"/>',
  extended: '<path d="M2 21L22 3"/><circle cx="8" cy="15.6" r="1.7"/><circle cx="16" cy="8.4" r="1.7"/>',
  arrow: '<path d="M4 20L20 4M11 4h9v9"/><circle cx="4" cy="20" r="1.7"/>',
  ray: '<path d="M4 18L22 6"/><circle cx="4" cy="18" r="1.7"/><circle cx="13" cy="12" r="1.4"/>',
  hline: '<path d="M3 12h18"/><circle cx="12" cy="12" r="1.7"/>',
  vline: '<path d="M12 3v18"/><circle cx="12" cy="12" r="1.7"/>',
  channel: '<path d="M3 14L17 4M7 20L21 10"/><path d="M3 14l4 6M17 4l4 6" stroke-dasharray="2 2"/>',
  fib: '<path d="M3 4h18M3 9h18M3 15h18M3 20h18"/><path d="M6 20L18 4" stroke-dasharray="2 2"/>',
  fibext: '<path d="M3 5h18M3 11h18M3 17h18"/><path d="M4 19l5-8 4 5 6-11"/>',
  long: '<path d="M3 4h18M3 15h18M3 20h18"/><path d="M12 13V7M9 9.5L12 7l3 2.5"/>',
  short: '<path d="M3 4h18M3 9h18M3 20h18"/><path d="M12 11v6M9 14.5L12 17l3-2.5"/>',
  tree: '<path d="M12 4l9 5-9 5-9-5zM3 14l9 5 9-5"/>',
  layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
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

/** Toast dengan satu tombol aksi nyata (mis. Undo hapus indikator); klik = jalankan + tutup. */
export function toastAction(msg: string, label: string, fn: () => void, ms = 6000): void {
  if (!toastEl) {
    toastEl = h('div', { class: 'toast' });
    document.body.append(toastEl);
  }
  const el = toastEl;
  const btn = h('button', {
    class: 'toast-act',
    onClick: () => {
      clearTimeout(toastT);
      el.classList.remove('on');
      fn();
    },
  }, label);
  el.replaceChildren(h('span', null, msg), btn);
  el.classList.add('on');
  clearTimeout(toastT);
  toastT = window.setTimeout(() => el.classList.remove('on'), ms);
}

/* ------------------------------ sheet ------------------------------ */

const stack: Array<() => void> = [];
window.addEventListener('keydown', e => {
  if (e.key === 'Escape' && stack.length) { e.preventDefault(); stack[stack.length - 1](); }
});

export function openSheet(title: string, body: HTMLElement, o: { onClose?: () => void; tall?: boolean; wide?: boolean; grace?: number } = {}): { close: () => void } {
  const back = h('div', { class: 'backdrop' });
  // grace (ms): sheet dibuka saat jari masih menekan (tekan-tahan) -> abaikan ketukan susulan sebentar
  if (o.grace) {
    back.style.pointerEvents = 'none';
    setTimeout(() => (back.style.pointerEvents = ''), o.grace);
  }
  const sheet = h(
    'div',
    { class: 'sheet' + (o.tall ? ' tall' : '') + (o.wide ? ' wide' : '') },
    h('div', { class: 'sheet-h' }, h('b', null, title), h('button', { class: 'x', 'aria-label': 'Close', onClick: () => close() }, ico('close'))),
    body,
  );
  back.addEventListener('click', e => {
    if (e.target === back) close();
  });
  /* Swipe-down dismiss rasa iPhone: seret header sheet ke bawah mengikuti jari;
     lepas >90px atau flick cepat = tutup, selain itu snap-back 180ms ease-out.
     Hanya header (isi sheet tetap bisa scroll tanpa konflik). */
  {
    const head = sheet.querySelector('.sheet-h') as HTMLElement | null;
    if (head) {
      head.style.touchAction = 'none';
      let sy = 0, dy = 0, t0 = 0, dragging = false;
      head.addEventListener('pointerdown', e => {
        if ((e.target as HTMLElement).closest('button')) return;
        dragging = true; sy = e.clientY; dy = 0; t0 = performance.now();
        head.setPointerCapture(e.pointerId);
        sheet.style.transition = 'none';
      });
      head.addEventListener('pointermove', e => {
        if (!dragging) return;
        dy = Math.max(0, e.clientY - sy);
        sheet.style.transform = `translateY(${dy}px)`;
      });
      const end = (): void => {
        if (!dragging) return;
        dragging = false;
        const v = dy / Math.max(1, performance.now() - t0);
        sheet.style.transition = 'transform 180ms cubic-bezier(0.32,0.72,0,1)';
        if (dy > 90 || (dy > 40 && v > 0.5)) {
          sheet.style.transform = 'translateY(105%)';
          setTimeout(close, 160);
        } else {
          sheet.style.transform = '';
          setTimeout(() => { sheet.style.transition = ''; }, 200);
        }
      };
      head.addEventListener('pointerup', end);
      head.addEventListener('pointercancel', end);
    }
  }
  back.style.zIndex = String(30 + stack.length);
  back.append(sheet);
  document.body.append(back);
  requestAnimationFrame(() => back.classList.add('on'));
  let closing = false;
  function close(): void {
    if (closing) return;
    closing = true;
    const i = stack.indexOf(close);
    if (i >= 0) stack.splice(i, 1);
    back.classList.remove('on');
    back.style.pointerEvents = 'none';
    setTimeout(() => back.remove(), 150);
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
  let quote = '';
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
      chip('Binance', ex === 'binance', () => ((ex = 'binance'), renderChips(), renderList())),
      chip('OKX', ex === 'okx', () => ((ex = 'okx'), renderChips(), renderList())),
      h('span', { class: 'sep' }),
      chip('Any', !type, () => ((type = ''), renderChips(), renderList())),
      chip('Spot', type === 'spot', () => ((type = 'spot'), renderChips(), renderList())),
      chip('Perp', type === 'perp', () => ((type = 'perp'), renderChips(), renderList())),
      h('span', { class: 'sep' }),
      ...['', 'USDT', 'USDC', 'FDUSD', 'BTC', 'ETH', 'BNB'].map(q =>
        chip(q || 'All quotes', quote === q, () => ((quote = q), renderChips(), renderList())),
      ),
    );
  }

  function renderList(): void {
    if (!o.markets.list.length) {
      list.replaceChildren(h('div', { class: 'empty' }, 'Symbol list is not loaded yet. Check your connection and reopen this panel.'));
      return;
    }
    const res = o.markets.search(input.value, { ex: ex || undefined, type: type || undefined, quote: quote || undefined });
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
          avatar(m.base || m.id, 30),
          h('div', { class: 'row-main' }, h('b', null, nameOf(m)), h('small', null, `${m.base} / ${m.quote} · ${EX_NAME[m.ex]} · ${m.type === 'perp' ? 'Perpetual' : 'Spot'}`)),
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
  { id: 'bars', label: 'Bars' },
  { id: 'candles', label: 'Candles' },
  { id: 'hollow', label: 'Hollow candles' },
  { id: 'volcandles', label: 'Volume candles' },
  { id: 'line', label: 'Line' },
  { id: 'markers', label: 'Line with markers' },
  { id: 'step', label: 'Step line' },
  { id: 'area', label: 'Area' },
  { id: 'hlcarea', label: 'HLC area' },
  { id: 'baseline', label: 'Baseline' },
  { id: 'columns', label: 'Columns' },
  { id: 'highlow', label: 'High-low bars' },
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

const TF_GROUPS: Array<{ unit: TfUnit; label: string }> = [
  { unit: 'm', label: 'Minutes' },
  { unit: 'h', label: 'Hours' },
  { unit: 'D', label: 'Days' },
  { unit: 'W', label: 'Weeks' },
  { unit: 'M', label: 'Months' },
];

export function openTfSheet(cur: string, supported: (id: string) => boolean, favs: string[], onPick: (id: string) => void, onFav: (id: string) => void): void {
  const favSet = new Set(favs); // salinan lokal: onFav parent bisa mengganti array favs-nya sendiri
  const body = h('div', { class: 'tf-sheet' });
  const sheet = openSheet('Timeframe', body, { tall: true });

  const toggleFav = (id: string): void => {
    if (favSet.has(id)) favSet.delete(id);
    else favSet.add(id);
    onFav(id);
    render();
  };

  function cell(id: string): HTMLElement {
    const ok = supported(id);
    const custom = isCustomTf(id);
    let pressT = 0;
    let touchAt = -1e9;
    const star = h(
      'button',
      {
        class: 'tf-star' + (favSet.has(id) ? ' on' : ''),
        'aria-label': `Favorite ${id}`,
        onClick: (e: Event) => {
          e.stopPropagation();
          toggleFav(id);
        },
      },
      favSet.has(id) ? '★' : '☆',
    );
    const main = h('button', { class: 'tfc-main' }, id);
    const wrap = h(
      'div',
      { class: 'tfc' + (id === cur ? ' on' : '') + (ok ? '' : ' off') + (favSet.has(id) ? ' fav' : '') + (custom ? ' custom' : '') },
      main,
      star,
      custom
        ? h(
            'button',
            {
              class: 'tf-del',
              'aria-label': `Remove ${id}`,
              onClick: (e: Event) => {
                e.stopPropagation();
                if (favSet.has(id)) toggleFav(id); // keluarkan juga dari bar cepat
                removeCustomTf(id);
                render();
              },
            },
            '×',
          )
        : null,
    );
    if (ok) {
      main.addEventListener('click', () => {
        if (pressT === -1) return;
        onPick(id);
        sheet.close();
      });
      // mouse (laptop): klik kanan = tambah/hapus dari bar cepat. contextmenu susulan tekan-tahan sentuh diabaikan (sudah ditangani di bawah).
      wrap.addEventListener('contextmenu', e => {
        e.preventDefault();
        if (performance.now() - touchAt < 2000) return;
        toggleFav(id);
      });
      main.addEventListener('touchstart', () => {
        touchAt = performance.now();
        pressT = window.setTimeout(() => {
          pressT = -1;
          toggleFav(id);
          setTimeout(() => (pressT = 0), 300);
        }, 550);
      });
      const cancel = () => {
        if (pressT > 0) clearTimeout(pressT);
        if (pressT !== -1) pressT = 0;
      };
      main.addEventListener('touchend', cancel);
      main.addEventListener('touchmove', cancel);
    }
    return wrap;
  }

  function render(): void {
    const kids: HTMLElement[] = [];
    for (const g of TF_GROUPS) {
      const items = TFS.filter(t => t.unit === g.unit).sort((a, b) => a.n - b.n);
      if (!items.length) continue;
      kids.push(h('div', { class: 'tf-group' }, g.label), h('div', { class: 'tf-grid' }, ...items.map(t => cell(t.id))));
    }
    kids.push(
      h(
        'button',
        { class: 'btn tf-add', onClick: () => openCustomTfDialog() },
        '+ Add custom timeframe',
      ),
      h('div', { class: 'hint' }, 'Tap a timeframe to open it. Tap the star (or press and hold) to add or remove it from the quick bar.'),
    );
    body.replaceChildren(...kids);
  }

  /** Dialog "Add custom timeframe": jenis + angka. Berhasil = tersimpan dan langsung dibuka. */
  function openCustomTfDialog(): void {
    let unit: TfUnit = 'm';
    const chips = h('div', { class: 'chips tf-units' });
    const input = h('input', {
      class: 'txt-in tf-num',
      type: 'number',
      min: '1',
      step: '1',
      inputmode: 'numeric',
      placeholder: '45',
      autocomplete: 'off',
    }) as HTMLInputElement;
    const err = h('div', { class: 'hint tf-err' });
    const renderChips = (): void => {
      chips.replaceChildren(
        ...TF_GROUPS.map(g =>
          h(
            'button',
            {
              class: 'chip' + (unit === g.unit ? ' on' : ''),
              onClick: () => {
                unit = g.unit;
                renderChips();
              },
            },
            g.label,
          ),
        ),
      );
    };
    const dlg = openSheet(
      'Add custom timeframe',
      h(
        'div',
        { class: 'txt tf-custom' },
        h('div', { class: 'tf-field' }, h('span', null, 'Unit'), chips),
        h('div', { class: 'tf-field' }, h('span', null, 'Value'), input),
        err,
        h(
          'div',
          { class: 'txt-btns' },
          h('button', { class: 'btn', onClick: () => dlg.close() }, 'Cancel'),
          h(
            'button',
            {
              class: 'btn pri',
              onClick: () => {
                const r = addCustomTf(unit, Number(input.value));
                if (typeof r === 'string') {
                  err.textContent = r;
                  return;
                }
                dlg.close();
                if (supported(r.id)) {
                  onPick(r.id);
                  sheet.close();
                } else {
                  toast('Timeframe not supported for this symbol');
                  render();
                }
              },
            },
            'Add',
          ),
        ),
      ),
    );
    renderChips();
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') (e.target as HTMLElement).closest('.txt')?.querySelector<HTMLButtonElement>('.btn.pri')?.click();
    });
    input.focus();
    setTimeout(() => input.focus(), 120);
  }

  render();
}
