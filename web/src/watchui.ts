import { FLAG_TAB, MAX_LISTS, MAX_SYMS, NAME_MAX, activeList, activeSyms, addList, deleteList, removeSym, renameList, tidy, toggleFlag, toggleSym } from './lists';
import type { WList } from './lists';
import type { Markets, TickerStore } from './market';
import type { State } from './store';
import { EX_NAME, keyOf, nameOf, parseKey } from './types';
import type { Market } from './types';
import { askConfirm, askText, ico, openSearch, openSheet, toast } from './ui';
import { autoDecimals, avatar, decimalsOf, fmtNum, fmtPct, h } from './util';

export interface WatchCtx {
  st: State;
  save: () => void;
  markets: Markets;
  tickers: TickerStore;
  /** Kunci -> Market (data bursa bila sudah dimuat, kalau belum tebakan dari kunci). */
  resolve: (key: string) => Market;
  /** Pindah ke halaman chart dan buka simbol itu. */
  openChart: (key: string) => void;
  /** Cari simbol lalu buka chart (ikon cari di kanan atas). */
  searchChart: () => void;
  /** Daftar aktif / isinya berubah: strip simbol bawah ikut; fetch = muat ulang ticker. */
  changed: (fetch?: boolean) => void;
}

type Sheet = { close: () => void };

/** Halaman Watchlist mode HP (F4): tab daftar, baris ala TV (avatar + bendera), + Add Symbol, menu daftar. */
export class WatchPage {
  readonly el: HTMLElement;
  editing = false;
  private scroller = h('div', { class: 'wscroll' });
  private list = h('div', { class: 'list wl' });
  private doneBtn: HTMLElement;
  private menuBusy = false;

  constructor(private c: WatchCtx) {
    const menuBtn = h('button', { class: 'wbtn', 'aria-label': 'List menu', onClick: () => this.openMenu() }, ico('more', 26, 2.6));
    this.doneBtn = h('button', { class: 'wdone hide', 'aria-label': 'Done editing', onClick: () => this.setEdit(false) }, 'Done');
    const searchBtn = h('button', { class: 'wbtn', 'aria-label': 'Search symbol', onClick: () => c.searchChart() }, ico('search', 26, 2));
    const allBtn = h('button', { class: 'wall', 'aria-label': 'All lists', onClick: () => this.openLists() }, ico('menu', 24, 2.2));
    this.el = h(
      'section',
      { class: 'page', id: 'pg-watch' },
      h('header', { class: 'wbar' }, menuBtn, h('div', { class: 'grow' }), this.doneBtn, h('div', { class: 'grow' }), searchBtn),
      h('div', { class: 'wtabs' }, allBtn, h('span', { class: 'wsep' }), this.scroller),
      this.list,
    );
  }

  render(): void {
    this.renderTabs();
    this.renderRows();
    this.doneBtn.classList.toggle('hide', !this.editing);
  }

  setEdit(on: boolean): void {
    if (this.editing === on) return;
    this.editing = on;
    this.render();
  }

  select(id: string): void {
    const s = this.c.st;
    if (s.list === id) return;
    s.list = id;
    this.editing = false;
    tidy(s);
    this.c.save();
    this.render();
    this.c.changed();
  }

  /* ------------------------------ tab daftar ------------------------------ */

  private renderTabs(): void {
    const s = this.c.st;
    const chips: HTMLElement[] = [];
    if (s.flags.length || s.list === FLAG_TAB) {
      chips.push(h('button', { class: 'wtab flag' + (s.list === FLAG_TAB ? ' on' : ''), 'data-list': FLAG_TAB, 'aria-label': 'Flagged symbols', onClick: () => this.select(FLAG_TAB) }, ico('tvflag', 18, 2)));
    }
    for (const l of s.lists) chips.push(h('button', { class: 'wtab' + (s.list === l.id ? ' on' : ''), 'data-list': l.id, onClick: () => this.select(l.id) }, l.name));
    chips.push(h('button', { class: 'wchip', 'aria-label': 'Add list', onClick: () => this.newList() }, ico('plus', 18, 2.4), 'Add list'));
    this.scroller.replaceChildren(...chips);
    const a = this.scroller.querySelector('.wtab.on') as HTMLElement | null;
    const sc = this.scroller;
    if (a && sc.clientWidth > 0) {
      if (a.offsetLeft < sc.scrollLeft) sc.scrollLeft = Math.max(0, a.offsetLeft - 8);
      else if (a.offsetLeft + a.offsetWidth > sc.scrollLeft + sc.clientWidth) sc.scrollLeft = a.offsetLeft + a.offsetWidth - sc.clientWidth + 8;
    }
  }

  /* ------------------------------ baris ------------------------------ */

  private renderRows(): void {
    const s = this.c.st;
    const inFlag = s.list === FLAG_TAB;
    const syms = activeSyms(s);
    const kids: Node[] = syms.map(k => this.row(k, inFlag));
    if (!syms.length) kids.push(h('div', { class: 'empty' }, inFlag ? 'No flagged symbols. Long-press a symbol in a list to flag it.' : 'This list is empty.'));
    if (!inFlag) kids.push(h('div', { class: 'wadd' }, h('button', { class: 'wbtn2', 'aria-label': 'Add symbol', onClick: () => this.addSymbol() }, ico('plus', 20, 2.4), 'Add Symbol')));
    this.list.replaceChildren(...kids);
  }

  private row(k: string, inFlag: boolean): HTMLElement {
    const c = this.c;
    const p = parseKey(k);
    if (!p) return h('div');
    const m = c.resolve(k);
    const t = c.tickers.map.get(k);
    const dec = c.markets.byKey.has(k) ? decimalsOf(m.tick) : t ? autoDecimals(t.last) : 2;
    const flagged = c.st.flags.includes(k);
    const desc = `${EX_NAME[p.ex]} · ${m.base && m.quote ? `${m.base} / ${m.quote}` : m.id} ${p.type === 'perp' ? 'Perpetual' : 'Spot'}`;
    let right: HTMLElement;
    if (this.editing) {
      right = h(
        'div',
        { class: 'wedit' },
        h('button', { class: 'wfl' + (flagged ? ' on' : ''), 'aria-label': flagged ? 'Remove flag' : 'Flag symbol', onClick: (e: Event) => (e.stopPropagation(), this.flag(k)) }, ico('tvflag', 20, 2)),
        inFlag ? null : h('button', { class: 'del', 'aria-label': 'Remove', onClick: (e: Event) => (e.stopPropagation(), this.remove(k)) }, ico('close', 20, 2)),
      );
    } else {
      const prev = t && 1 + t.chg / 100 > 0 ? t.last / (1 + t.chg / 100) : t ? t.last : 0;
      let abs = t ? t.last - prev : 0;
      if (Math.abs(abs) < 0.5 * Math.pow(10, -dec)) abs = 0;
      right = h(
        'div',
        { class: 'wl-r' },
        h('div', { class: 'wl-p' }, t ? fmtNum(t.last, dec) : '–'),
        h('div', { class: 'wl-c ' + (t ? (t.chg >= 0 ? 'up' : 'dn') : '') }, t ? `${abs >= 0 ? '+' : ''}${fmtNum(abs, dec)} ${fmtPct(t.chg)}` : ''),
      );
    }
    const row = h('div', { class: 'row', 'data-key': k }, flagged ? h('span', { class: 'wflag' }) : null, avatar(m.base || m.id, 34), h('div', { class: 'row-main' }, h('b', null, nameOf(p)), h('small', null, desc)), right);

    // ketuk = buka chart; tekan-tahan (sentuh) / klik kanan (mouse) = menu simbol
    let timer = 0;
    let sx = 0;
    let sy = 0;
    let fired = false;
    const cancel = (): void => {
      clearTimeout(timer);
      timer = 0;
    };
    row.addEventListener(
      'touchstart',
      e => {
        if (this.editing || e.touches.length !== 1) return;
        fired = false;
        sx = e.touches[0].clientX;
        sy = e.touches[0].clientY;
        timer = window.setTimeout(() => {
          timer = 0;
          fired = true;
          this.rowMenu(k, inFlag);
        }, 500);
      },
      { passive: true },
    );
    row.addEventListener(
      'touchmove',
      e => {
        const q = e.touches[0];
        if (timer && q && Math.hypot(q.clientX - sx, q.clientY - sy) > 8) cancel();
      },
      { passive: true },
    );
    row.addEventListener('touchend', cancel);
    row.addEventListener('touchcancel', cancel);
    row.addEventListener('contextmenu', e => {
      e.preventDefault();
      if (!this.editing) this.rowMenu(k, inFlag);
    });
    row.addEventListener('click', () => {
      if (fired) {
        fired = false;
        return;
      }
      if (!this.editing) c.openChart(k);
    });
    return row;
  }

  private flag(k: string): void {
    toggleFlag(this.c.st, k);
    this.c.save();
    this.render();
    this.c.changed(false);
  }

  private remove(k: string): void {
    const s = this.c.st;
    const l = activeList(s);
    if (!l) return;
    removeSym(s, l.id, k);
    this.c.save();
    this.render();
    this.c.changed(false);
  }

  private addSymbol(): void {
    const c = this.c;
    const l = activeList(c.st);
    if (!l) return;
    openSearch({
      markets: c.markets,
      mode: 'watch',
      title: 'Add to ' + l.name,
      inWatch: k => l.syms.includes(k),
      keyOfMarket: keyOf,
      onPick: m => {
        if (toggleSym(c.st, l.id, keyOf(m)) === null) {
          toast(`A list holds up to ${MAX_SYMS} symbols`);
          return;
        }
        c.save();
        this.render();
        c.changed();
      },
    });
  }

  /* ------------------------------ menu + sheet ------------------------------ */

  private mrow(sh: () => Sheet | null, label: string, icon: string, fn: () => void, cls = ''): HTMLElement {
    return h(
      'button',
      {
        class: 'set-row more-row ' + cls,
        onClick: () => {
          sh()?.close();
          fn();
        },
      },
      h('span', { class: 'more-l' }, ico(icon, 18), h('span', null, label)),
    );
  }

  /** Menu simbol (tekan-tahan): buka chart, bendera, keluarkan dari daftar. */
  private rowMenu(k: string, inFlag: boolean): void {
    if (this.menuBusy) return;
    this.menuBusy = true;
    let sh: Sheet | null = null;
    const r = (label: string, icon: string, fn: () => void, cls = '') => this.mrow(() => sh, label, icon, fn, cls);
    const flagged = this.c.st.flags.includes(k);
    sh = openSheet(nameOf(parseKey(k)!), h('div', { class: 'settings' }, r('Open chart', 'candles', () => this.c.openChart(k)), r(flagged ? 'Remove flag' : 'Flag symbol', 'tvflag', () => this.flag(k)), inFlag ? null : r('Remove from list', 'trash', () => this.remove(k), 'danger')), {
      onClose: () => (this.menuBusy = false),
      grace: 450,
    });
  }

  /** Menu tiga titik: edit simbol, ganti nama / hapus daftar aktif. */
  private openMenu(): void {
    const s = this.c.st;
    const l = activeList(s);
    let sh: Sheet | null = null;
    const r = (label: string, icon: string, fn: () => void, cls = '') => this.mrow(() => sh, label, icon, fn, cls);
    const kids: HTMLElement[] = [r(this.editing ? 'Done editing' : 'Edit symbols', 'edit', () => this.setEdit(!this.editing))];
    if (l) {
      kids.push(r('Rename list', 'pen', () => this.rename(l)));
      if (s.lists.length > 1) kids.push(r('Delete list', 'trash', () => this.del(l), 'danger'));
    }
    sh = openSheet(l ? l.name : 'Flagged symbols', h('div', { class: 'settings' }, ...kids));
  }

  /** Semua daftar (ikon tiga garis): pilih daftar, tambah daftar. */
  private openLists(): void {
    const s = this.c.st;
    let sh: Sheet | null = null;
    const item = (id: string, name: string, n: number): HTMLElement =>
      h(
        'button',
        {
          class: 'set-row more-row lrow',
          'data-list': id,
          onClick: () => {
            sh?.close();
            this.select(id);
          },
        },
        h('span', { class: 'more-l' }, s.list === id ? ico('check', 18) : h('span', { class: 'lgap' }), h('span', null, name)),
        h('span', { class: 'lcount' }, String(n)),
      );
    const kids: HTMLElement[] = [];
    if (s.flags.length) kids.push(item(FLAG_TAB, 'Flagged symbols', s.flags.length));
    for (const l of s.lists) kids.push(item(l.id, l.name, l.syms.length));
    kids.push(this.mrow(() => sh, 'Add list', 'plus', () => this.newList()));
    sh = openSheet('My lists', h('div', { class: 'settings' }, ...kids));
  }

  private newList(): void {
    const c = this.c;
    if (c.st.lists.length >= MAX_LISTS) {
      toast(`Up to ${MAX_LISTS} lists`);
      return;
    }
    askText(
      'New list',
      '',
      name => {
        addList(c.st, name);
        this.editing = false;
        c.save();
        this.render();
        c.changed();
      },
      () => {},
      { placeholder: 'List name', max: NAME_MAX, ok: 'Create' },
    );
  }

  private rename(l: WList): void {
    const c = this.c;
    askText(
      'Rename list',
      l.name,
      name => {
        renameList(c.st, l.id, name);
        c.save();
        this.render();
      },
      () => {},
      { placeholder: 'List name', max: NAME_MAX, ok: 'Save' },
    );
  }

  private del(l: WList): void {
    const c = this.c;
    const n = l.syms.length;
    askConfirm('Delete list', `Delete "${l.name}" and its ${n} symbol${n === 1 ? '' : 's'}?`, 'Delete', () => {
      if (!deleteList(c.st, l.id)) return;
      this.editing = false;
      c.save();
      this.render();
      c.changed();
    });
  }
}
