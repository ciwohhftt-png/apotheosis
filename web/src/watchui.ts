import { FLAG_TAB, MAX_LISTS, MAX_SYMS, NAME_MAX, activeList, activeSyms, addList, cleanSort, deleteList, groupKeys, nextSort, removeSym, renameList, sortKeys, tidy, toggleFlag, toggleSym } from './lists';
import type { SortCol, SymGroup, WList } from './lists';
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
  /**
   * Opsional: buka dialog alert untuk simbol ini (menu klik kanan/tekan-tahan "Add alert").
   * Bila koordinator belum menyambungkannya, item menu tidak ditampilkan (bukan tombol mati).
   */
  addAlert?: (key: string) => void;
}

/** Setelan tampilan watchlist (lokal, bukan State): kolom, avatar, grup lipat. */
interface WatchPrefs { last: boolean; chg: boolean; avatar: boolean; group: boolean; collapsed: Partial<Record<SymGroup, boolean>> }
const PREF_KEY = 'apo.watchui.v1';
function loadPrefs(): WatchPrefs {
  let p: Partial<WatchPrefs> = {};
  try { p = JSON.parse(localStorage.getItem(PREF_KEY) || '{}') || {}; } catch { /* bawaan */ }
  return {
    last: p.last !== false,
    chg: p.chg !== false,
    avatar: p.avatar !== false,
    group: !!p.group,
    collapsed: p.collapsed && typeof p.collapsed === 'object' ? p.collapsed : {},
  };
}

type Sheet = { close: () => void };

/**
 * Daftar pantau. Dua tampilan dari satu model: halaman Watchlist mode HP (F4: tab daftar, baris ala TV dengan avatar +
 * bendera, + Add Symbol, menu daftar) dan tabel panel kanan mode laptop (F6: header "Watchlist ▾ + ···", kolom
 * Simbol | Terakhir | Perub% yang bisa disortir, baris simbol chart disorot). Hanya satu set header ada di DOM pada satu
 * waktu (setTable), jadi DOM mode HP sama persis seperti F4 dan label tombol tidak ganda.
 */
export class WatchPage {
  readonly el: HTMLElement;
  editing = false;
  table = false;
  private scroller = h('div', { class: 'wscroll' });
  private list = h('div', { class: 'list wl' });
  private doneBtn: HTMLElement;
  private tDone: HTMLElement;
  private menuBusy = false;
  private pHead: HTMLElement[];
  private tHead: HTMLElement[];
  private tName = h('span', { class: 'wt-name' });
  private tAdd: HTMLElement;
  private cols = {} as Record<SortCol, HTMLElement>;
  private prefs = loadPrefs();

  private savePrefs(): void {
    try { localStorage.setItem(PREF_KEY, JSON.stringify(this.prefs)); } catch { toast('Watchlist settings could not be saved'); }
  }

  constructor(private c: WatchCtx) {
    const done = (): HTMLElement => h('button', { class: 'wdone hide', 'aria-label': 'Done editing', onClick: () => this.setEdit(false) }, 'Done');
    /* ---- header halaman HP ---- */
    const menuBtn = h('button', { class: 'wbtn', 'aria-label': 'List menu', onClick: () => this.openMenu() }, ico('more', 26, 2.6));
    this.doneBtn = done();
    const searchBtn = h('button', { class: 'wbtn', 'aria-label': 'Search symbol', onClick: () => c.searchChart() }, ico('search', 26, 2));
    const allBtn = h('button', { class: 'wall', 'aria-label': 'All lists', onClick: () => this.openLists() }, ico('menu', 24, 2.2));
    this.pHead = [
      h('header', { class: 'wbar' }, menuBtn, h('div', { class: 'grow' }), this.doneBtn, h('div', { class: 'grow' }), searchBtn),
      h('div', { class: 'wtabs' }, allBtn, h('span', { class: 'wsep' }), this.scroller),
    ];
    /* ---- header tabel laptop: nama daftar ▾ (pilih daftar), Done (mode edit), + (tambah simbol), ··· (menu daftar); lalu header kolom ---- */
    this.tDone = done();
    const title = h('button', { class: 'wt-title', 'aria-label': 'Lists', title: 'Switch list', onClick: () => this.openLists() }, this.tName, ico('down', 14, 2.4));
    this.tAdd = h('button', { class: 'wt-b', 'aria-label': 'Add symbol', title: 'Add symbol', onClick: () => this.addSymbol() }, ico('plus', 18, 2));
    const tMenu = h('button', { class: 'wt-b', 'aria-label': 'List menu', title: 'List menu', onClick: () => this.openMenu() }, ico('more', 18, 2.2));
    const col = (id: SortCol, text: string, right: boolean): HTMLElement =>
      (this.cols[id] = h('button', { class: 'wt-col' + (right ? ' r' : ''), 'data-col': id, 'aria-label': 'Sort by ' + text, title: 'Sort by ' + text, onClick: () => this.sortBy(id) }, h('span', null, text), ico('down', 12, 2.4)));
    this.tHead = [
      h('div', { class: 'wt-head' }, title, h('div', { class: 'grow' }), this.tDone, this.tAdd, tMenu),
      h('div', { class: 'wt-cols' }, col('sym', 'Symbol', false), col('last', 'Last', true), col('chg', 'Chg%', true)),
    ];
    this.el = h('section', { class: 'page', id: 'pg-watch' }, ...this.pHead, this.list);
  }

  /** Tampilan tabel (panel kanan laptop) atau halaman HP: menukar set header di DOM lalu menggambar ulang. */
  setTable(on: boolean): void {
    if (this.table === on) return;
    this.table = on;
    this.editing = false;
    this.el.classList.toggle('tbl', on);
    this.el.replaceChildren(...(on ? this.tHead : this.pHead), this.list);
    this.render();
  }

  render(): void {
    this.el.classList.toggle('hide-last', !this.prefs.last);
    this.el.classList.toggle('hide-chg', !this.prefs.chg);
    this.el.classList.toggle('no-avatar', !this.prefs.avatar);
    if (this.table) this.renderHead();
    else this.renderTabs();
    this.renderRows();
    for (const b of [this.doneBtn, this.tDone]) b.classList.toggle('hide', !this.editing);
  }

  /** Sorot baris simbol yang sedang tampil di chart (tabel laptop) tanpa menggambar ulang. */
  syncSel(): void {
    if (!this.table) return;
    const cur = this.c.st.symbol;
    for (const r of this.list.querySelectorAll<HTMLElement>('.row')) r.classList.toggle('sel', r.dataset.key === cur);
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

  /** Header tabel: nama daftar aktif, tombol + (tidak ada di tab bendera) dan penanda kolom yang sedang disortir. */
  private renderHead(): void {
    const s = this.c.st;
    const l = activeList(s);
    this.tName.textContent = l ? l.name : 'Flagged symbols';
    this.tAdd.classList.toggle('hide', !l);
    const cur = cleanSort(s.rps);
    for (const id of Object.keys(this.cols) as SortCol[]) {
      const on = cur.slice(0, -1) === id;
      this.cols[id].classList.toggle('on', on);
      this.cols[id].classList.toggle('asc', on && cur.endsWith('+'));
      this.cols[id].setAttribute('aria-sort', on ? (cur.endsWith('+') ? 'ascending' : 'descending') : 'none');
    }
  }

  /** Klik header kolom: hanya urutan tampilan (daftar tersimpan tidak berubah); pilihan tersimpan di st.rps. */
  private sortBy(col: SortCol): void {
    const s = this.c.st;
    s.rps = nextSort(s.rps, col);
    this.c.save();
    this.render();
  }

  private renderRows(): void {
    const c = this.c;
    const s = c.st;
    const inFlag = s.list === FLAG_TAB;
    const base = activeSyms(s);
    const syms = this.table ? sortKeys(base, s.rps, k => c.tickers.map.get(k)) : base;
    const mk = (k: string): HTMLElement => (this.table ? this.rowT(k, inFlag) : this.row(k, inFlag));
    const kids: Node[] = [];
    if (this.prefs.group && syms.length) {
      for (const g of groupKeys(syms)) {
        const shut = !!this.prefs.collapsed[g.id];
        kids.push(h('button', {
          class: 'wgroup' + (shut ? ' shut' : ''),
          'aria-expanded': String(!shut),
          onClick: () => { this.prefs.collapsed[g.id] = !shut; this.savePrefs(); this.renderRows(); },
        }, ico('down', 14, 2.4), h('span', null, g.label), h('span', { class: 'wgroup-n' }, String(g.keys.length))));
        if (!shut) kids.push(...g.keys.map(mk));
      }
    } else kids.push(...syms.map(mk));
    if (!syms.length) kids.push(h('div', { class: 'empty' }, inFlag ? `No flagged symbols. ${this.table ? 'Right-click' : 'Long-press'} a symbol in a list to flag it.` : 'This list is empty.'));
    if (!inFlag && !this.table) kids.push(h('div', { class: 'wadd' }, h('button', { class: 'wbtn2', 'aria-label': 'Add symbol', onClick: () => this.addSymbol() }, ico('plus', 20, 2.4), 'Add Symbol')));
    this.list.replaceChildren(...kids);
  }

  /** Data satu baris (dipakai kedua tampilan); null bila kunci rusak. */
  private info(k: string) {
    const c = this.c;
    const p = parseKey(k);
    if (!p) return null;
    const m = c.resolve(k);
    const t = c.tickers.map.get(k);
    const dec = c.markets.byKey.has(k) ? decimalsOf(m.tick) : t ? autoDecimals(t.last) : 2;
    const desc = `${EX_NAME[p.ex]} · ${m.base && m.quote ? `${m.base} / ${m.quote}` : m.id} ${p.type === 'perp' ? 'Perpetual' : 'Spot'}`;
    return { p, m, t, dec, desc, flagged: c.st.flags.includes(k) };
  }

  /** Tombol mode edit satu baris: bendera + hapus (hapus tidak ada di tab bendera). */
  private editBox(k: string, flagged: boolean, inFlag: boolean): HTMLElement {
    const sz = this.table ? 16 : 20;
    return h(
      'div',
      { class: 'wedit' },
      h('button', { class: 'wfl' + (flagged ? ' on' : ''), 'aria-label': flagged ? 'Remove flag' : 'Flag symbol', onClick: (e: Event) => (e.stopPropagation(), this.flag(k)) }, ico('tvflag', sz, 2)),
      inFlag ? null : h('button', { class: 'del', 'aria-label': 'Remove', onClick: (e: Event) => (e.stopPropagation(), this.remove(k)) }, ico('close', sz, 2)),
    );
  }

  /** Baris halaman HP (F4). */
  private row(k: string, inFlag: boolean): HTMLElement {
    const i = this.info(k);
    if (!i) return h('div');
    const { p, m, t, dec, desc, flagged } = i;
    let right: HTMLElement;
    if (this.editing) {
      right = this.editBox(k, flagged, inFlag);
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
    const row = h('div', { class: 'row', 'data-key': k }, flagged ? h('span', { class: 'wflag' }) : null, this.prefs.avatar ? avatar(m.base || m.id, 34) : null, h('div', { class: 'row-main' }, h('b', null, nameOf(p)), h('small', null, desc)), right);
    this.wire(row, k, inFlag);
    return row;
  }

  /** Baris tabel laptop (F6): [bendera] avatar + nama | harga terakhir | perubahan 24j %; tooltip = bursa + pasangan; baris simbol chart disorot. */
  private rowT(k: string, inFlag: boolean): HTMLElement {
    const i = this.info(k);
    if (!i) return h('div');
    const { p, m, t, dec, desc, flagged } = i;
    const cells: HTMLElement[] = this.editing
      ? [this.editBox(k, flagged, inFlag)]
      : [h('div', { class: 'wt-l' }, t ? fmtNum(t.last, dec) : '–'), h('div', { class: 'wt-c ' + (t ? (t.chg >= 0 ? 'up' : 'dn') : '') }, t ? fmtPct(t.chg) : '')];
    // Tombol hapus muncul saat hover/fokus baris (laptop); di tab bendera tidak ada (bukan anggota daftar).
    const del = !this.editing && !inFlag
      ? h('button', { class: 'wt-del', 'aria-label': 'Remove ' + nameOf(p) + ' from list', title: 'Remove from list', onClick: (e: Event) => (e.stopPropagation(), this.remove(k)) }, ico('close', 14, 2.2))
      : null;
    const row = h('div', { class: 'row' + (k === this.c.st.symbol ? ' sel' : ''), 'data-key': k, title: desc }, flagged ? h('span', { class: 'wflag' }) : null, h('div', { class: 'wt-s' }, this.prefs.avatar ? avatar(m.base || m.id, 18) : null, h('b', null, nameOf(p)), h('small', { class: 'wt-x' }, EX_NAME[p.ex])), ...cells, del);
    this.wire(row, k, inFlag);
    return row;
  }

  /** Ketuk / klik = buka chart; tekan-tahan (sentuh) / klik kanan (mouse) = menu simbol. */
  private wire(row: HTMLElement, k: string, inFlag: boolean): void {
    const c = this.c;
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

  /** Dialog tambah simbol: mode 'watch' di openSearch (ui.ts) tidak menutup sheet setelah memilih, jadi bisa tambah banyak sekaligus; tanda centang/plus ikut berubah. */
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

  private copySymbol(k: string): void {
    const done = (): void => toast('Copied ' + k);
    const fail = (): void => toast('Copy failed');
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(k).then(done, fail);
      return;
    }
    // WebView lama tanpa Clipboard API: textarea sementara + execCommand.
    const ta = h('textarea', { style: { position: 'fixed', opacity: '0' } }) as HTMLTextAreaElement;
    ta.value = k;
    document.body.append(ta);
    ta.select();
    try { document.execCommand('copy') ? done() : fail(); } catch { fail(); }
    ta.remove();
  }

  /** Menu simbol (klik kanan / tekan-tahan): buka chart, alert, salin simbol, bendera, keluarkan dari daftar. */
  private rowMenu(k: string, inFlag: boolean): void {
    if (this.menuBusy) return;
    this.menuBusy = true;
    let sh: Sheet | null = null;
    const r = (label: string, icon: string, fn: () => void, cls = '') => this.mrow(() => sh, label, icon, fn, cls);
    const flagged = this.c.st.flags.includes(k);
    const addAlert = this.c.addAlert;
    sh = openSheet(nameOf(parseKey(k)!), h('div', { class: 'settings' },
      r('Open chart', 'candles', () => this.c.openChart(k)),
      addAlert ? r('Add alert', 'alarm', () => addAlert(k)) : null,
      r('Copy symbol', 'copy', () => this.copySymbol(k)),
      r(flagged ? 'Remove flag' : 'Flag symbol', 'tvflag', () => this.flag(k)),
      inFlag ? null : r('Remove from list', 'trash', () => this.remove(k), 'danger')), {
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
    const kids: HTMLElement[] = [
      r(this.editing ? 'Done editing' : 'Edit symbols', 'edit', () => this.setEdit(!this.editing)),
      r('Watchlist settings', 'gear', () => this.openSettings()),
    ];
    if (l) {
      kids.push(r('Rename list', 'pen', () => this.rename(l)));
      if (s.lists.length > 1) kids.push(r('Delete list', 'trash', () => this.del(l), 'danger'));
    }
    sh = openSheet(l ? l.name : 'Flagged symbols', h('div', { class: 'settings' }, ...kids));
  }

  /** Pengaturan watchlist: kolom Last/Chg%, avatar koin, grup Perpetual/Spot yang bisa dilipat. Tersimpan lokal. */
  private openSettings(): void {
    const rows: Array<[keyof Omit<WatchPrefs, 'collapsed'>, string, string]> = [
      ['last', 'Last column', 'Show the last price'],
      ['chg', 'Chg% column', 'Show the 24h change'],
      ['avatar', 'Coin avatar', 'Show the letter avatar next to each symbol'],
      ['group', 'Group by type', 'Perpetual and Spot sections, tap a section to collapse it'],
    ];
    const body = h('div', { class: 'settings' }, ...rows.map(([id, label, sub]) => {
      const input = h('input', { type: 'checkbox', class: 'mc-chk' }) as HTMLInputElement;
      input.checked = this.prefs[id];
      input.addEventListener('change', () => {
        this.prefs[id] = input.checked;
        this.savePrefs();
        this.render();
      });
      return h('label', { class: 'set-row mc-sync-row' },
        h('span', { class: 'mc-sync-tx' }, h('b', null, label), h('small', null, sub)), input);
    }));
    openSheet('Watchlist settings', body);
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
