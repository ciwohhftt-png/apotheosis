import type { IChartApi } from 'lightweight-charts';
import { BRUSH_MAX, MAX_DRAW, NEED, newId } from './draw';
import type { DPt, DStyle, DrawKind, Drawing, DrawStore } from './draw';
import { STYLABLE, handlePts, styleOf } from './drawview';
import type { Cur, DrawLayer, S } from './drawview';
import { TP_DEF, TP_MAX, isPos, stopPrice } from './position';
import { SelBar } from './selbar';
import { askText, ico, toast } from './ui';
import { h } from './util';

/** Alat yang tampil di tray (tiap item Tahap D menambah satu entri). */
export const TOOLS: Array<{ kind: DrawKind; icon: string; label: string; hint: string }> = [
  { kind: 'trend', icon: 'trend', label: 'Trend', hint: 'Trend line: tap two points, or drag' },
  { kind: 'extended', icon: 'trend', label: 'Extended', hint: 'Extended line: tap two points, or drag' },
  { kind: 'arrow', icon: 'ray', label: 'Arrow', hint: 'Arrow: tap two points, or drag' },
  { kind: 'ray', icon: 'ray', label: 'Ray', hint: 'Ray: tap two points, or drag' },
  { kind: 'brush', icon: 'brush', label: 'Brush', hint: 'Brush: drag to draw freehand' },
  { kind: 'hline', icon: 'hline', label: 'H-line', hint: 'Horizontal line: tap or drag, release to place' },
  { kind: 'vline', icon: 'vline', label: 'V-line', hint: 'Vertical line: tap or drag, release to place' },
  { kind: 'rect', icon: 'rect', label: 'Rect', hint: 'Rectangle: tap two corners, or drag' },
  { kind: 'circle', icon: 'circle', label: 'Circle', hint: 'Circle: tap the center then the edge, or drag' },
  { kind: 'channel', icon: 'channel', label: 'Channel', hint: 'Parallel channel: tap 3 points (2 for the base line, 1 for the width)' },
  { kind: 'fib', icon: 'fib', label: 'Fib', hint: 'Fib retracement: tap two points, or drag' },
  { kind: 'fibext', icon: 'fibext', label: 'Fib ext', hint: 'Fib extension: tap 3 points (start, end of the move, end of the pullback)' },
  { kind: 'measure', icon: 'measure', label: 'Measure', hint: 'Measure: tap two points, or drag' },
  { kind: 'zoom', icon: 'zoombox', label: 'Zoom', hint: 'Zoom: drag a box over the bars to enlarge' },
  { kind: 'text', icon: 'text', label: 'Text', hint: 'Text: tap where it goes, then type. Tap the selected text again to edit it' },
  { kind: 'long', icon: 'long', label: 'Long', hint: 'Long position: tap entry then stop loss, or drag from entry to stop. TP levels are 1R apart' },
  { kind: 'short', icon: 'short', label: 'Short', hint: 'Short position: tap entry then stop loss, or drag from entry to stop. TP levels are 1R apart' },
];

/** Seretan gambar terpilih: idx >= 0 = satu titik, -1 = seluruh gambar (S0 = posisi layar awal semua titik). */
interface Edit {
  d: Drawing;
  idx: number;
  S0: S[];
  /** Titik data awal (untuk mengunci sumbu: hline hanya harga, vline hanya waktu). */
  P0: DPt[];
}

interface Gest {
  x0: number;
  y0: number;
  moved: boolean;
  first: boolean;
  edit?: Edit;
}

/** Calon ketukan: gestur yang tidak diambil alih (LWC tetap menerimanya); jadi ketukan kalau dilepas dekat + cepat. */
interface Tap {
  x: number;
  y: number;
  t: number;
}

const MOVE_PX = 10;
/** Toleransi (px): pegangan titik, badan gambar terpilih, pilih lewat ketukan; geser <= DRAG_PX masih ketukan. */
const GRAB_PT = 18;
const GRAB_BODY = 12;
const PICK_PX = 10;
const DRAG_PX = 3;
/** Ketukan = bergeser <= TAP_PX dan dilepas dalam TAP_MS. Dideteksi sendiri: LWC membuang ketukan kedua yang <500 ms dan >= 5 px (mouse) / 30 px (sentuh) dari yang pertama, jadi subscribeClick tidak andal. */
const TAP_PX = 8;
const TAP_MS = 600;
/** Mouse sintetis yang datang tepat setelah sentuhan diabaikan. */
const MOUSE_GUARD = 450;

/** Garis horizontal hanya bergeser di sumbu harga, garis vertikal hanya di sumbu waktu. */
const isLine = (k: DrawKind): boolean => k === 'trend' || k === 'extended' || k === 'arrow' || k === 'ray';
function snap45(a: { x: number; y: number }, x: number, y: number): { x: number; y: number } {
  const step = Math.PI / 4;
  const ang = Math.round(Math.atan2(y - a.y, x - a.x) / step) * step;
  const len = Math.hypot(x - a.x, y - a.y);
  return { x: a.x + len * Math.cos(ang), y: a.y + len * Math.sin(ang) };
}
const lock = (k: DrawKind, old: DPt, q: DPt): DPt => (k === 'hline' ? { t: old.t, p: q.p } : k === 'vline' ? { t: q.t, p: old.p } : q);

/**
 * Input gambar. Listener CAPTURE touch+mouse di chartEl (LWC memakai touch/mouse, bukan pointer):
 * event diambil alih hanya saat alat aktif (atau menyentuh pegangan/badan gambar terpilih), sisanya
 * lolos ke LWC. Sentuhan 2 jari selalu lolos (cubit-zoom).
 */
export class DrawController {
  tool: DrawKind | null = null;
  readonly tray: HTMLElement;
  private g: Gest | null = null;
  private lastTouch = -1e9;
  private btn = new Map<DrawKind, HTMLElement>();
  private delBtn!: HTMLButtonElement;
  private undoBtn!: HTMLButtonElement;
  private redoBtn!: HTMLButtonElement;
  private clrBtn!: HTMLButtonElement;
  private tap: Tap | null = null;
  /** true selama sheet isi teks terbuka (modal): pratinjau tidak boleh bergerak, Escape ditangani sheet. */
  private busy = false;
  /** Magnet: titik yang ditaruh / diseret ditarik ke O/H/L/C bar terdekat (<= SNAP_PX). Disimpan lewat onMagnet (main.ts -> st.magnet). */
  magnet = false;
  onMagnet: (on: boolean) => void = () => {};
  /** Dipanggil tiap status tombol berubah (undo/redo tersedia, dst.): toolbar bawah ikut menyelaraskan diri. */
  onSync: () => void = () => {};
  private magBtn!: HTMLButtonElement;
  /** Pegangan seret toolbar melayang (disembunyikan CSS di luar mode HP). */
  grip!: HTMLElement;
  private on = false;
  /** Space ditahan (laptop): seret mouse = geser chart, alat / pegangan gambar tidak mengambil alih. */
  panKey = false;
  /** Shift ditahan: garis dikunci ke kelipatan 45 derajat. */
  private shift = false;
  private panDown = false;
  private curCls = '';
  /** Toolbar gaya gambar terpilih (F9). */
  private selbar: SelBar;
  /** Klik kanan mouse di pane harga (hanya mode laptop, tanpa alat aktif): d = gambar di bawah kursor (sudah terpilih) atau null. */
  onContext: (cx: number, cy: number, d: Drawing | null) => void = () => {};
  /** Kunci semua gambar: tidak bisa dipilih/digeser lewat chart (alat gambar tetap bisa menaruh gambar baru). Hanya tampilan, tidak disimpan. */
  locked = false;
  /** Semua gambar disembunyikan (layer.hideAll). Memilih alat gambar menampilkannya lagi, seperti TV. Tidak disimpan. */
  hideAll = false;

  /** true = toolbar gambar dianggap selalu terbuka (mode laptop: rail kiri selalu ada; tray HP disembunyikan CSS, kelasnya tidak disentuh). Juga menyalakan fitur mouse/keyboard laptop (F8). */
  get alwaysOn(): boolean {
    return this.on;
  }
  set alwaysOn(v: boolean) {
    this.on = v;
    if (!v) {
      this.panKey = false;
      this.panDown = false;
    }
    this.setCur(this.baseCur());
  }

  constructor(readonly layer: DrawLayer, readonly store: DrawStore, private el: HTMLElement, private chart: IChartApi) {
    this.watchShift();
    const cap = { capture: true, passive: false } as const;
    el.addEventListener('touchstart', this.onTs, cap);
    el.addEventListener('touchmove', this.onTm, cap);
    el.addEventListener('touchend', this.onTe, cap);
    el.addEventListener('touchcancel', this.onTc, cap);
    el.addEventListener('mousedown', this.onMd, true);
    window.addEventListener('mousemove', this.onMm, true);
    window.addEventListener('mouseup', this.onMu, true);
    el.addEventListener('contextmenu', this.onCtx);
    el.addEventListener('mouseleave', () => {
      if (!this.g && !this.panDown) this.setCur(this.baseCur());
    });
    window.addEventListener('keyup', e => {
      if (e.code === 'Space') this.spaceKey(null, false);
    });
    window.addEventListener('blur', () => this.spaceKey(null, false));
    window.addEventListener('keydown', e => {
      if (this.busy) return;
      if (e.code === 'Space') return this.spaceKey(e, true);
      if (e.key === 'Escape') this.cancel();
      else if ((e.key === 'Delete' || e.key === 'Backspace') && !(e.target instanceof HTMLInputElement)) this.del();
      else if ((e.ctrlKey || e.metaKey) && !(e.target instanceof HTMLInputElement)) {
        const k = e.key.toLowerCase();
        if (k === 'z' || k === 'y') {
          e.preventDefault();
          if (k === 'y' || e.shiftKey) this.redo();
          else this.undo();
        }
      }
    });
    store.onChange = () => {
      layer.refresh();
      this.sync();
    };
    this.selbar = new SelBar({
      style: patch => this.setStyle(patch),
      lock: () => this.toggleLockSel(),
      clone: () => this.clone(),
      tps: () => this.cycleTps(),
      del: () => this.del(),
    });
    el.parentElement?.append(this.selbar.el);
    if (typeof ResizeObserver === 'function') new ResizeObserver(() => this.syncSel()).observe(el);
    this.tray = this.build();
  }

  /* ---------------- status ---------------- */

  setSymbol(key: string): void {
    if (key === this.store.key) return;
    this.reset();
    this.store.setSymbol(key);
  }

  pick(kind: DrawKind): void {
    if (this.hideAll) this.setHide(false);
    this.layer.cur = null;
    this.g = null;
    this.layer.sel = null;
    if (this.tool === kind) this.tool = null;
    else {
      this.tool = kind;
      toast(TOOLS.find(t => t.kind === kind)?.hint ?? '');
    }
    this.layer.refresh();
    this.sync();
  }

  /** Back/Escape: batalkan gambar yang sedang dibuat, lalu alat aktif, lalu pilihan. true bila ada yang dibatalkan. */
  cancel(): boolean {
    if (this.layer.cur) {
      this.layer.cur = null;
      this.g = null;
    } else if (this.tool) this.tool = null;
    else if (this.layer.sel) this.layer.sel = null;
    else return false;
    this.layer.refresh();
    this.sync();
    return true;
  }

  /** Kembali ke kursor (rail laptop): alat aktif dan gambar yang sedang dibuat dibatalkan; pilihan gambar tetap. */
  cursor(): void {
    this.layer.cur = null;
    this.g = null;
    this.tool = null;
    this.layer.refresh();
    this.sync();
  }

  /** Kunci / buka kunci semua gambar. `user` = dari tombol (toast). */
  setLock(on: boolean, user = false): void {
    this.locked = on;
    if (on) this.layer.sel = null;
    this.layer.refresh();
    this.sync();
    if (user) toast(on ? 'Drawings locked: they can no longer be selected or moved' : 'Drawings unlocked');
  }

  /** Sembunyikan / tampilkan semua gambar. Menyembunyikan membatalkan alat aktif + pilihan. */
  setHide(on: boolean, user = false): void {
    this.hideAll = on;
    this.layer.hideAll = on;
    if (on) {
      this.layer.cur = null;
      this.g = null;
      this.tool = null;
      this.layer.sel = null;
    }
    this.layer.refresh();
    this.sync();
    if (user) toast(on ? 'Drawings hidden' : 'Drawings visible');
  }

  /** Tray ditutup / simbol ganti: batalkan semuanya. */
  reset(): void {
    this.layer.cur = null;
    this.g = null;
    this.tool = null;
    this.layer.sel = null;
    this.layer.refresh();
    this.sync();
  }

  /* ---------------- tray ---------------- */

  private build(): HTMLElement {
    const strip = h(
      'div',
      { class: 'dtools' },
      ...TOOLS.map(t => {
        const b = h('button', { class: 'dt', 'data-k': t.kind, 'aria-label': t.hint, onClick: () => this.pick(t.kind) }, ico(t.icon, 20), h('span', null, t.label));
        this.btn.set(t.kind, b);
        return b;
      }),
    );
    const act = (label: string, icon: string, text: string, fn: () => void) =>
      h('button', { class: 'dt', 'aria-label': label, disabled: true, onClick: fn }, ico(icon, 20), h('span', null, text));
    this.undoBtn = act('Undo', 'undo', 'Undo', () => this.undo());
    this.redoBtn = act('Redo', 'redo', 'Redo', () => this.redo());
    this.delBtn = act('Delete drawing', 'trash', 'Delete', () => this.del());
    this.clrBtn = act('Clear all drawings', 'clear', 'Clear', () => this.clearAll());
    this.magBtn = h('button', { class: 'dt', 'aria-label': 'Magnet', 'aria-pressed': 'false', onClick: () => this.setMagnet(!this.magnet, true) }, ico('magnet', 20), h('span', null, 'Magnet'));
    this.grip = h('button', { class: 'dgrip', 'aria-label': 'Move toolbar' }, ico('grip', 18));
    return h('div', { class: 'drawbar hide' }, this.grip, strip, h('div', { class: 'dfix' }, this.magBtn, this.undoBtn, this.redoBtn, this.delBtn, this.clrBtn));
  }

  private sync(): void {
    this.setCur(this.baseCur());
    for (const [k, b] of this.btn) b.classList.toggle('on', this.tool === k);
    this.delBtn.disabled = !this.layer.sel;
    this.undoBtn.disabled = !this.store.canUndo;
    this.redoBtn.disabled = !this.store.canRedo;
    this.clrBtn.disabled = !this.store.items.length;
    this.magBtn.classList.toggle('on', this.magnet);
    this.magBtn.setAttribute('aria-pressed', String(this.magnet));
    this.syncSel();
    this.onSync();
  }

  private selected(): Drawing | undefined {
    const id = this.layer.sel;
    return id ? this.store.items.find(d => d.id === id) : undefined;
  }

  private syncSel(): void {
    if (!this.tray) return; // observer bisa jalan sebelum konstruktor selesai
    const d = this.selected();
    if (!d || d.hide || this.tool || this.locked || this.hideAll || this.hidden()) return this.selbar.hide();
    const s = styleOf(d.kind, d.style);
    this.selbar.show({ color: s.color, width: s.w, dash: d.style?.dash ?? 0, fill: s.fill !== undefined, lock: !!d.lock, stylable: STYLABLE.has(d.kind), line: d.kind !== 'text', fillable: d.kind === 'rect' || d.kind === 'channel', tps: isPos(d.kind) ? (d.tps ?? TP_DEF) : 0 });
    const P = this.layer.screenPts(d.pts);
    const pane = this.layer.pane();
    if (P && pane) this.selbar.place(handlePts(d.kind, P), this.el, pane.h);
  }

  /** Ubah gaya gambar terpilih (bisa di-undo). */
  setStyle(patch: DStyle): void {
    const d = this.selected();
    if (!d || d.lock || !STYLABLE.has(d.kind)) return;
    this.store.checkpoint();
    d.style = { ...d.style, ...patch };
    this.store.commit();
  }

  /** Kunci / buka kunci gambar terpilih (bisa di-undo). */
  toggleLockSel(): void {
    const d = this.selected();
    if (!d) return;
    this.store.checkpoint();
    if (d.lock) delete d.lock;
    else d.lock = true;
    this.store.commit();
  }

  /** Jumlah TP posisi terpilih: 1 -> 2 -> 3 -> 4 -> 1 (jarak tetap 1R). */
  cycleTps(): void {
    const d = this.selected();
    if (!d || d.lock || !isPos(d.kind)) return;
    this.store.checkpoint();
    d.tps = ((d.tps ?? TP_DEF) % TP_MAX) + 1;
    this.store.commit();
  }

  /* ---- Object Tree: aksi per gambar (tanpa syarat tray terbuka) ---- */
  select(id: string): void {
    if (this.locked) return;
    if (this.hideAll) this.setHide(false);
    this.tool = null;
    this.layer.cur = null;
    this.layer.sel = id;
    this.layer.refresh();
    this.sync();
  }

  toggle(id: string, key: 'lock' | 'hide'): void {
    const d = this.store.items.find(i => i.id === id);
    if (!d) return;
    this.store.checkpoint();
    if (d[key]) delete d[key];
    else d[key] = true;
    if (d.hide && this.layer.sel === id) this.layer.sel = null;
    this.store.commit();
  }

  removeById(id: string): void {
    if (this.layer.sel === id) this.layer.sel = null;
    this.store.remove(id);
  }

  get canUndo(): boolean {
    return this.store.canUndo;
  }
  get canRedo(): boolean {
    return this.store.canRedo;
  }

  /** Nyalakan/matikan magnet. `user` = dari ketukan tombol (simpan + toast); dari pemuat state cukup menyelaraskan tombol. */
  setMagnet(on: boolean, user = false): void {
    this.magnet = on;
    this.sync();
    if (!user) return;
    this.onMagnet(on);
    toast(on ? 'Magnet on: points snap to open, high, low, close' : 'Magnet off');
  }

  private hidden(): boolean {
    return !this.alwaysOn && this.tray.classList.contains('hide');
  }

  /** Hapus gambar terpilih. */
  del(): void {
    const id = this.layer.sel;
    if (!id || this.hidden()) return;
    this.layer.sel = null;
    this.store.remove(id);
  }

  /** Gandakan gambar terpilih (digeser 14 px ke kanan-bawah supaya terlihat); salinan menjadi pilihan. Bisa di-undo. */
  clone(): void {
    const L = this.layer;
    const d = L.sel ? this.store.items.find(i => i.id === L.sel) : undefined;
    if (!d || this.hidden() || this.locked || this.hideAll) return;
    const S0 = L.screenPts(d.pts);
    const moved = S0 ? S0.map((s, i) => { const q = L.fromScreen(s.x + 14, s.y + 14); return q ? lock(d.kind, d.pts[i], q) : null; }) : null;
    const pts = moved && moved.every(p => p) ? (moved as DPt[]) : d.pts.map(p => ({ ...p }));
    const n: Drawing = { id: newId(), kind: d.kind, pts };
    if (d.txt !== undefined) n.txt = d.txt;
    if (d.style) n.style = { ...d.style };
    if (d.tps) n.tps = d.tps;
    if (!this.store.add(n)) return void toast(`Limit reached: ${MAX_DRAW} drawings per symbol`);
    L.sel = n.id;
    L.refresh();
    this.sync();
  }

  /** Kelas kursor dasar: Space = geser (grab/grabbing), alat aktif = crosshair, selain itu '' (bawaan chart). */
  private baseCur(): string {
    return this.panKey ? (this.panDown ? 'grabbing' : 'grab') : this.tool ? 'cross' : '';
  }

  /** Pasang kelas kursor `cur-*` di elemen chart (hanya mode laptop). */
  private setCur(c: string): void {
    if (!this.on) c = '';
    if (c === this.curCls) return;
    if (this.curCls) this.el.classList.remove('cur-' + this.curCls);
    this.curCls = c;
    if (c) this.el.classList.add('cur-' + c);
  }

  /** Kursor saat mouse bergerak tanpa alat / Space: move = pegangan / badan gambar terpilih, pick = gambar lain yang bisa dipilih. */
  private hoverCur(x: number, y: number): void {
    let c = this.baseCur();
    if (!c && this.on && !this.busy && !this.locked && !this.hideAll && this.inPane(x, y)) {
      const L = this.layer;
      const q = { x, y };
      const sel = L.sel ? this.store.items.find(i => i.id === L.sel) : undefined;
      if (sel && !sel.lock && (L.hitPoint(sel, q, GRAB_PT) >= 0 || L.dist(sel, q) <= GRAB_BODY)) c = 'move';
      else if (L.hitBody(q, PICK_PX)) c = 'pick';
    }
    this.setCur(c);
  }

  /** Space ditekan / dilepas. Diabaikan saat mengetik atau fokus di tombol (Space = klik tombol). */
  private spaceKey(e: KeyboardEvent | null, down: boolean): void {
    if (down) {
      const t = e?.target;
      if (!e || !this.on || (t instanceof Element && t.closest('input, textarea, select, button, a, [contenteditable=""], [contenteditable="true"], [role="button"], [role="menuitem"]'))) return;
      e.preventDefault();
      if (this.panKey) return;
      this.panKey = true;
    } else {
      if (!this.panKey) return;
      this.panKey = false;
      this.panDown = false;
    }
    this.setCur(this.baseCur());
  }

  /** Klik kanan mouse (laptop): tanpa alat aktif, pilih gambar di bawah kursor lalu minta menu lewat onContext. Sentuhan tekan-tahan diabaikan. */
  private onCtx = (e: MouseEvent): void => {
    if (!this.on) return;
    if ((e as PointerEvent).pointerType === 'touch' || performance.now() - this.lastTouch < 1500) return;
    e.preventDefault();
    if (this.busy || this.tool || this.layer.cur || this.g) return;
    const q = this.local(e.clientX, e.clientY);
    if (!this.inPane(q.x, q.y)) return;
    let hit: Drawing | null = null;
    if (!this.locked && !this.hideAll) {
      hit = this.layer.hitBody(q, PICK_PX);
      if (hit && this.layer.sel !== hit.id) {
        this.layer.sel = hit.id;
        this.layer.refresh();
        this.sync();
      }
    }
    this.onContext(e.clientX, e.clientY, hit);
  };

  /** Undo: gambar yang sedang dibuat dibuang dulu; kalau tidak ada, kembalikan satu perubahan. */
  undo(force = false): void {
    if ((this.hidden() && !force) || this.drop()) return;
    if (this.store.undo()) this.after();
  }

  redo(force = false): void {
    if ((this.hidden() && !force) || this.drop()) return;
    if (this.store.redo()) this.after();
  }

  /** Hapus semua gambar simbol aktif (bisa di-undo, tanpa konfirmasi). */
  clearAll(): void {
    if (this.hidden()) return;
    this.drop();
    if (this.store.clear()) {
      this.after();
      toast('All drawings removed');
    }
  }

  /** Buang gambar yang sedang dibuat; true bila ada. */
  private drop(): boolean {
    if (!this.layer.cur) return false;
    this.layer.cur = null;
    this.g = null;
    this.layer.refresh();
    this.sync();
    return true;
  }

  /** Setelah undo/redo/clear: lepas pilihan yang gambarnya sudah tidak ada. */
  private after(): void {
    const L = this.layer;
    if (L.sel && !this.store.items.some(d => d.id === L.sel)) L.sel = null;
    L.refresh();
    this.sync();
  }

  /* ---------------- koordinat ---------------- */

  private local(cx: number, cy: number): S {
    const r = this.el.getBoundingClientRect();
    return { x: cx - r.left, y: cy - r.top };
  }

  /** Titik hanya boleh di pane harga (bukan sumbu / pane indikator). */
  private inPane(x: number, y: number): boolean {
    const p = this.layer.pane();
    return !!p && x >= 0 && y >= 0 && x <= p.w && y <= p.h;
  }

  private pt(x: number, y: number): DPt | null {
    return this.layer.fromScreen(x, y);
  }

  /** Titik data untuk menaruh/menyeret SATU titik: dengan magnet menyala ditarik ke O/H/L/C. (Menggeser seluruh gambar memakai pt() mentah: bentuk harus tetap.) */
  private watchShift(): void {
    for (const t of ['keydown', 'keyup', 'mousedown', 'mousemove', 'mouseup'] as const) window.addEventListener(t, e => (this.shift = e.shiftKey), true);
  }

  private spt(x: number, y: number, kind: DrawKind): DPt | null {
    return this.magnet ? this.layer.snap(x, y, kind) : this.pt(x, y);
  }

  /* ---------------- gestur ---------------- */

  /** true = gestur ini diambil alih (jangan sampai ke LWC). */
  private begin(x: number, y: number): boolean {
    if (!this.inPane(x, y)) return false;
    if (!this.tool) return this.grab(x, y);
    const pt = this.spt(x, y, this.tool);
    if (!pt) return false;
    const layer = this.layer;
    const first = !layer.cur;
    if (!layer.cur) layer.cur = { kind: this.tool, pts: [pt], float: pt };
    else layer.cur.float = pt;
    this.g = { x0: x, y0: y, moved: false, first };
    layer.refresh();
    return true;
  }

  /** Tanpa alat: sentuh pegangan / badan gambar terpilih = mulai seret (selain itu lolos ke LWC). */
  private grab(x: number, y: number): boolean {
    const L = this.layer;
    if (this.hidden() || this.locked || this.hideAll) return false;
    const q = { x, y };
    const free = (i: Drawing): boolean => !i.lock && !i.hide;
    let d = this.store.items.find(i => i.id === L.sel && free(i) && (L.hitPoint(i, q, GRAB_PT) >= 0 || L.dist(i, q) <= GRAB_BODY));
    // seperti TradingView: garis / tepi gambar yang belum dipilih bisa langsung diseret (isi bangun tetap menggeser chart)
    if (!d) {
      d = [...this.store.items].reverse().find(i => i.kind !== 'text' && free(i) && L.dist(i, q, false) <= GRAB_BODY);
      if (d) {
        L.sel = d.id;
        L.refresh();
        this.sync();
      }
    }
    if (!d) return false; // terkunci / kosong: biarkan LWC menggeser chart
    let idx = L.hitPoint(d, q, GRAB_PT);
    if (d.kind === 'circle' && idx === 0) idx = -1; // pusat = geser utuh
    if (idx < 0 && L.dist(d, q) > GRAB_BODY) return false;
    const S0 = L.screenPts(d.pts);
    if (!S0) return false;
    this.g = { x0: x, y0: y, moved: false, first: false, edit: { d, idx, S0, P0: d.pts.map(p => ({ ...p })) } };
    return true;
  }

  /** Seret titik/badan; checkpoint undo diambil sekali, saat geseran pertama. Posisi dijepit ke pane harga. */
  private drag(g: Gest, e: Edit, x: number, y: number): void {
    const p = this.layer.pane();
    if (!p) return;
    if (!g.moved) {
      if (Math.hypot(x - g.x0, y - g.y0) <= DRAG_PX) return;
      g.moved = true;
      this.store.checkpoint();
    }
    let cx = Math.max(0, Math.min(p.w, x));
    let cy = Math.max(0, Math.min(p.h, y));
    if (this.shift && (e.idx === 0 || e.idx === 1) && isLine(e.d.kind)) ({ x: cx, y: cy } = snap45(e.S0[1 - e.idx], cx, cy));
    if (isPos(e.d.kind) && e.idx >= 0) {
      // 0 = entry (+ waktu mulai), 1 = SL (harga saja), 2 = lebar (waktu akhir saja)
      const pt = this.spt(cx, cy, e.d.kind);
      if (!pt) return;
      const [a, b] = e.P0;
      const tick = this.layer.tick();
      if (e.idx === 0) e.d.pts = [{ t: Math.min(pt.t, b.t), p: pt.p }, { t: b.t, p: stopPrice(e.d.kind, pt.p, b.p, tick) }];
      else if (e.idx === 1) {
        const long = e.d.kind === 'long';
        const min = tick || Math.abs(a.p) * 1e-6;
        e.d.pts = [a, { t: b.t, p: long ? Math.min(pt.p, a.p - min) : Math.max(pt.p, a.p + min) }];
      } else e.d.pts = [a, { t: Math.max(pt.t, a.t), p: b.p }];
    } else if (e.idx >= NEED[e.d.kind]) {
      // sudut maya persegi: idx 2 = (x titik 1, y titik 2), idx 3 = (x titik 2, y titik 1)
      const pt = this.spt(cx, cy, e.d.kind);
      if (!pt) return;
      const [a, b] = e.P0;
      e.d.pts = e.idx === 2 ? [{ t: pt.t, p: a.p }, { t: b.t, p: pt.p }] : [{ t: a.t, p: pt.p }, { t: pt.t, p: b.p }];
    } else if (e.idx >= 0) {
      const pt = this.spt(cx, cy, e.d.kind);
      if (!pt) return;
      e.d.pts[e.idx] = lock(e.d.kind, e.P0[e.idx], pt);
    } else {
      const out: DPt[] = [];
      for (const s of e.S0) {
        const q = this.pt(s.x + cx - g.x0, s.y + cy - g.y0);
        if (!q) return;
        out.push(lock(e.d.kind, e.P0[out.length], q));
      }
      e.d.pts = out;
    }
    this.layer.refresh();
  }

  private move(x: number, y: number): void {
    const g = this.g;
    if (g?.edit) return this.drag(g, g.edit, x, y);
    const cur = this.layer.cur;
    if (!g || !cur) return;
    if (Math.hypot(x - g.x0, y - g.y0) > MOVE_PX) g.moved = true;
    if (cur.kind === 'brush') return this.stroke(cur, x, y);
    ({ x, y } = this.angle(cur, x, y));
    const pt = this.spt(x, y, cur.kind);
    if (pt) {
      cur.float = pt;
      this.layer.refresh();
    }
  }

  /** Brush: tambah titik tiap >= 4 px (mentah, tanpa magnet); penuh = buang titik selang-seling. */
  private stroke(cur: Cur, x: number, y: number): void {
    const p = this.layer.pane();
    if (!p) return;
    x = Math.max(0, Math.min(p.w, x));
    y = Math.max(0, Math.min(p.h, y));
    const last = this.layer.screenPts(cur.pts.slice(-1))?.[0];
    if (last && Math.hypot(x - last.x, y - last.y) < 4) return;
    const pt = this.pt(x, y);
    if (!pt) return;
    cur.pts.push(pt);
    if (cur.pts.length > BRUSH_MAX) cur.pts = cur.pts.filter((_, i) => i % 2 === 0 || i === cur.pts.length - 1);
    cur.float = null;
    this.layer.refresh();
  }

  private end(x: number, y: number): void {
    const g = this.g;
    if (g?.edit) {
      this.drag(g, g.edit, x, y);
      this.g = null;
      if (g.moved) this.store.commit();
      else if (g.edit.d.kind === 'text') this.editText(g.edit.d);
      return;
    }
    const cur = this.layer.cur;
    this.g = null;
    if (!g || !cur) return;
    if (cur.kind === 'brush') {
      this.stroke(cur, x, y);
      cur.float = null;
      if (cur.pts.length >= NEED.brush) return this.finish(cur);
      this.layer.cur = null; // ketukan tanpa seret: alat tetap aktif
      return this.layer.refresh();
    }
    const need = NEED[cur.kind];
    if (!g.first || g.moved) ({ x, y } = this.angle(cur, x, y));
    const up = this.spt(x, y, cur.kind);
    if (g.first) {
      // ketuk: titik 1 di posisi sentuh; seret: titik 1 di awal, titik 2 di akhir seretan
      if (need === 1) {
        if (up) cur.pts[0] = up;
      } else if (g.moved && up) cur.pts.push(up);
    } else if (up) cur.pts.push(up);
    cur.float = null;
    if (cur.pts.length < need) this.layer.refresh();
    else if (cur.kind === 'text') this.askNew(cur);
    else this.finish(cur);
  }

  /** Gestur dibatalkan (sentuhan 2 jari / touchcancel): gambar yang baru mulai dibuang. */
  private abort(): void {
    const g = this.g;
    this.g = null;
    if (g?.edit) {
      if (g.moved) this.store.commit();
      return;
    }
    const cur = this.layer.cur;
    if (!g || !cur) return;
    if (g.first) this.layer.cur = null;
    else cur.float = null;
    this.layer.refresh();
  }

  /** Alat Teks: titik sudah ditaruh -> tanya isinya; Cancel / kosong = tidak jadi, alat kembali ke kursor. */
  private askNew(cur: Cur): void {
    this.busy = true;
    this.layer.refresh();
    askText(
      'Text',
      '',
      t => {
        this.busy = false;
        this.finish(cur, t);
      },
      () => {
        this.busy = false;
        this.layer.cur = null;
        this.tool = null;
        this.layer.refresh();
        this.sync();
      },
    );
  }

  /** Ketuk teks yang sudah terpilih = ubah isinya (bisa di-undo). */
  private editText(d: Drawing): void {
    if (d.lock) return;
    this.busy = true;
    askText(
      'Edit text',
      d.txt ?? '',
      t => {
        this.busy = false;
        if (t === d.txt || !this.store.items.includes(d)) return;
        this.store.checkpoint();
        d.txt = t;
        this.store.commit();
      },
      () => {
        this.busy = false;
      },
    );
  }

  private finish(cur: Cur, txt?: string): void {
    if (cur.kind === 'zoom') return this.zoomTo(cur.pts);
    const d: Drawing = { id: newId(), kind: cur.kind, pts: cur.kind === 'brush' ? cur.pts : cur.pts.slice(0, NEED[cur.kind]) };
    if (txt !== undefined) d.txt = txt;
    if (isPos(d.kind)) d.pts = this.layer.posNorm(d.kind, d.pts);
    this.layer.cur = null;
    this.tool = null;
    if (!this.store.add(d)) toast(`Limit reached: ${MAX_DRAW} drawings per symbol`);
    else if (!this.locked) this.layer.sel = d.id;
    this.layer.refresh();
    this.sync();
  }

  /** Zoom kotak: perbesar rentang waktu yang dipilih (harga ikut skala otomatis); tidak disimpan. */
  private zoomTo(pts: DPt[]): void {
    const ts = this.chart.timeScale();
    const P = this.layer.screenPts(pts);
    const a = P && ts.coordinateToLogical(Math.min(P[0].x, P[1].x));
    const b = P && ts.coordinateToLogical(Math.max(P[0].x, P[1].x));
    this.layer.cur = null;
    this.tool = null;
    if (a != null && b != null && b - a >= 3) ts.setVisibleLogicalRange({ from: a, to: b });
    else toast('Zoom box is too narrow');
    this.layer.refresh();
    this.sync();
  }

  private angle(cur: Cur, x: number, y: number): { x: number; y: number } {
    const a = this.shift && isLine(cur.kind) && cur.pts.length === 1 ? this.layer.screenPts(cur.pts)?.[0] : undefined;
    return a ? snap45(a, x, y) : { x, y };
  }

  private hover(x: number, y: number): void {
    const cur = this.layer.cur;
    if (!cur || !cur.pts.length || this.g || this.busy || !this.inPane(x, y)) return;
    ({ x, y } = this.angle(cur, x, y));
    const pt = this.spt(x, y, cur.kind);
    if (!pt) return;
    cur.float = pt;
    this.layer.refresh();
  }

  /* ---------------- event ---------------- */

  private far(cx: number, cy: number, tp: Tap): boolean {
    const q = this.local(cx, cy);
    return Math.hypot(q.x - tp.x, q.y - tp.y) > TAP_PX;
  }

  /** Jari/kursor dilepas: dekat + cepat = ketukan. */
  private endTap(cx: number, cy: number): void {
    const tp = this.tap;
    this.tap = null;
    if (!tp || !isFinite(cx) || performance.now() - tp.t > TAP_MS || this.far(cx, cy, tp)) return;
    this.pickAt(tp.x, tp.y);
  }

  /** Ketukan tanpa alat: pilih gambar di bawah jari (<= PICK_PX), ketuk ruang kosong melepas pilihan. Hanya saat tray terbuka dan di pane harga. */
  private pickAt(x: number, y: number): void {
    if (this.tool || this.hidden() || this.locked || this.hideAll || !this.inPane(x, y)) return;
    const hit = this.layer.hitBody({ x, y }, PICK_PX);
    const id = hit ? hit.id : null;
    if (id === this.layer.sel) return;
    this.layer.sel = id;
    this.layer.refresh();
    this.sync();
  }

  private onTs = (e: TouchEvent): void => {
    this.lastTouch = performance.now();
    this.tap = null;
    if (e.touches.length > 1) {
      this.abort();
      return; // 2 jari: lolos ke LWC
    }
    const t = e.touches[0];
    if (!t) return;
    const q = this.local(t.clientX, t.clientY);
    if (!this.begin(q.x, q.y)) {
      this.tap = { x: q.x, y: q.y, t: performance.now() };
      return;
    }
    e.stopPropagation();
    if (e.cancelable) e.preventDefault();
  };

  private onTm = (e: TouchEvent): void => {
    this.lastTouch = performance.now();
    const t = e.touches[0];
    if (this.tap && (e.touches.length > 1 || !t || this.far(t.clientX, t.clientY, this.tap))) this.tap = null;
    if (!this.g) return;
    if (t) {
      const q = this.local(t.clientX, t.clientY);
      this.move(q.x, q.y);
    }
    e.stopPropagation();
    if (e.cancelable) e.preventDefault();
  };

  private onTe = (e: TouchEvent): void => {
    this.lastTouch = performance.now();
    const t = e.changedTouches[0];
    this.endTap(t ? t.clientX : NaN, t ? t.clientY : NaN);
    if (!this.g) return;
    if (t) {
      const q = this.local(t.clientX, t.clientY);
      this.end(q.x, q.y);
    } else this.abort();
    e.stopPropagation();
    if (e.cancelable) e.preventDefault();
  };

  private onTc = (e: TouchEvent): void => {
    this.lastTouch = performance.now();
    this.tap = null;
    if (!this.g) return;
    this.abort();
    e.stopPropagation();
  };

  private onMd = (e: MouseEvent): void => {
    if (e.button !== 0 || performance.now() - this.lastTouch < MOUSE_GUARD) return;
    const q = this.local(e.clientX, e.clientY);
    this.tap = null;
    if (this.panKey) {
      this.panDown = true; // Space + seret: LWC menggeser chart; alat / pegangan gambar tidak mengambil alih
      this.setCur('grabbing');
      return;
    }
    if (!this.begin(q.x, q.y)) {
      this.tap = { x: q.x, y: q.y, t: performance.now() };
      return;
    }
    e.stopPropagation();
    e.preventDefault();
  };

  private onMm = (e: MouseEvent): void => {
    if (performance.now() - this.lastTouch < MOUSE_GUARD) return;
    const q = this.local(e.clientX, e.clientY);
    if (this.tap && Math.hypot(q.x - this.tap.x, q.y - this.tap.y) > TAP_PX) this.tap = null;
    if (this.g) {
      this.setCur(this.g.edit ? 'move' : this.baseCur());
      this.move(q.x, q.y);
      e.stopPropagation();
      e.preventDefault();
    } else {
      this.hover(q.x, q.y);
      if (!this.panDown) this.hoverCur(q.x, q.y);
    }
  };

  private onMu = (e: MouseEvent): void => {
    if (this.panDown) {
      this.panDown = false;
      this.setCur(this.baseCur());
    }
    if (performance.now() - this.lastTouch < MOUSE_GUARD) return;
    this.endTap(e.clientX, e.clientY);
    if (!this.g) return;
    const q = this.local(e.clientX, e.clientY);
    this.end(q.x, q.y);
    e.stopPropagation();
    e.preventDefault();
  };
}
