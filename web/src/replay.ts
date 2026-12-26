/**
 * Bar Replay: pilih candle awal, lalu candle berikutnya terbentuk satu per satu.
 * Feed tetap jalan di belakang; chart hanya diberi salinan data sampai posisi replay.
 * Gerak di dalam bar (open -> low/high -> close) hanya animasi: urutan harga aslinya tidak diketahui.
 */
import { Camera } from './camera';
import { THEMES } from './chart';
import type { ChartView } from './chart';
import type { Feed } from './feed';
import { REC_FPS, REC_MAX_S, Recorder } from './recorder';
import { saveVideo } from './shot';
import type { Candle } from './types';
import { ico } from './ui';
import { autoDecimals, fmtNum, fmtPx, h } from './util';

/* CONFIG */
const SPEEDS = [0.1, 0.2, 0.3, 0.5, 1, 3, 5, 7, 10]; // langkah (bar) per detik, dipilih dari menu kecepatan
const STEP_S = 0.35; // lama animasi tombol maju 1 bar (paling lama)
const ANIM_S = 1; // candle terbentuk paling lama 1 dtk; sisa interval kecepatan rendah = jeda terjadwal sebelum bar berikut
const PREF_KEY = 'apo.replay.v1'; // pilihan kecepatan + qty paper (bukan posisi: posisi tidak pernah disimpan)
const DRAG_PX = 12; // geser sejauh ini = pengguna ambil alih, Follow mati

/** Candle yang baru terbentuk sebagian (p = 0..1). Naik: O-L-H-C, turun: O-H-L-C. */
export function forming(c: Candle, p: number): Candle {
  if (p >= 1) return c;
  const path = c.close >= c.open ? [c.open, c.low, c.high, c.close] : [c.open, c.high, c.low, c.close];
  let left = p * (Math.abs(path[1] - path[0]) + Math.abs(path[2] - path[1]) + Math.abs(path[3] - path[2]));
  let price = c.open;
  let high = c.open;
  let low = c.open;
  for (let i = 1; i < path.length && left > 0; i++) {
    const d = path[i] - path[i - 1];
    price = path[i - 1] + d * (Math.abs(d) > left ? left / Math.abs(d) : 1);
    left -= Math.abs(d);
    high = Math.max(high, price);
    low = Math.min(low, price);
  }
  return { time: c.time, open: c.open, high, low, close: price, volume: c.volume * p };
}

const frame = (): Promise<number> => new Promise(r => requestAnimationFrame(r));
const clock = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/**
 * Buku paper trading murni (simulasi lokal, tanpa order/API key/leverage/biaya).
 * Satu posisi bersih: beli saat short / jual saat long mengurangi, menutup, atau membalik posisi.
 * PnL long = (keluar - masuk) * qty; short sebaliknya. Masuk dirata-rata tertimbang qty saat menambah.
 */
export class PaperBook {
  dir: 0 | 1 | -1 = 0; // 1 = long, -1 = short, 0 = datar
  qty = 0;
  entry = 0; // harga masuk rata-rata tertimbang
  realized = 0; // PnL terealisasi total sesi replay ini

  trade(side: 1 | -1, qty: number, price: number): void {
    if (!(qty > 0) || !(price > 0)) return;
    if (this.dir === 0) {
      this.dir = side;
      this.qty = qty;
      this.entry = price;
      return;
    }
    if (this.dir === side) {
      this.entry = (this.entry * this.qty + price * qty) / (this.qty + qty);
      this.qty += qty;
      return;
    }
    const closed = Math.min(this.qty, qty);
    this.realized += this.dir * (price - this.entry) * closed;
    if (qty < this.qty - 1e-9) this.qty -= closed;
    else if (qty > this.qty + 1e-9) {
      this.dir = side; // sisa qty membalik posisi di harga ini
      this.qty = qty - closed;
      this.entry = price;
    } else this.flat();
  }

  close(price: number): void {
    if (this.dir !== 0 && price > 0) this.realized += this.dir * (price - this.entry) * this.qty;
    this.flat();
  }

  unrealized(price: number): number {
    return this.dir === 0 ? 0 : this.dir * (price - this.entry) * this.qty;
  }

  reset(): void {
    this.flat();
    this.realized = 0;
  }

  private flat(): void {
    this.dir = 0;
    this.qty = 0;
    this.entry = 0;
  }
}

const fmtPnl = (v: number): string => {
  const a = Math.abs(v);
  return (v > 0 ? '+' : '') + fmtNum(v, a >= 1 || a === 0 ? 2 : a >= 0.01 ? 4 : 6);
};
const fmtQty = (q: number): string => {
  const dec = q.toFixed(8).replace(/0+$/, '').split('.')[1]?.length ?? 0;
  return fmtNum(q, dec);
};
/** Nilai untuk input datetime-local (zona waktu perangkat). */
const localInput = (ms: number): string => new Date(ms - new Date(ms).getTimezoneOffset() * 60000).toISOString().slice(0, 16);

export interface ReplayEnv {
  feed: Feed;
  view: ChartView;
  host: HTMLElement;
  /** false = chart sedang tidak tampil (pemutaran ditahan). */
  visible(): boolean;
  /** Dipanggil sebelum memilih titik awal / merekam (lepas alat gambar aktif). */
  picking(): void;
  /** true = alat gambar sedang dipakai (seretan bukan geser chart). */
  drawing(): boolean;
  /** Nama dasar file rekaman, mis. apotheosis-BTCUSDT.P-1h. */
  fileName(): string;
  notify(msg: string): void;
  /** Sakelar tab Trading di Pengaturan chart. */
  paperPrefs(): { btns: boolean; line: boolean; pnl: boolean };
}

export class Replay {
  private mode: 'off' | 'menu' | 'pick' | 'on' = 'off';
  private playing = false;
  private speed = SPEEDS.indexOf(1);
  /** Jeda terjadwal (detik) sebelum bar berikutnya dimulai saat play; inilah yang membuat 0,1x benar-benar 1 bar/10 dtk. */
  private wait = 0;
  /** Jeda yang berlaku begitu animasi bar berjalan selesai. */
  private pendingWait = 0;
  private dateOpen = false;
  private speedOpen = false;
  private readonly paper = new PaperBook();
  private qty = 0.1;
  /** Bar yang sedang terbentuk. */
  private anim: { full: Candle; t: number; dur: number; step: boolean } | null = null;
  private follow = true;
  private readonly cam: Camera;
  private looping = false;
  private rec: Recorder | null = null;
  /** true selama perekam disiapkan / video disimpan. */
  private busy = false;
  private readonly fingers = new Map<number, { x: number; y: number }>();
  /** Bar yang tampil (array yang sama dengan view.data). */
  private shown: Candle[] = [];
  /** Batas bawah replay: bar sebelum titik awal tidak boleh ikut tampil walau feed memuat data lama (prepend). */
  private startMs = 0;
  private readonly label = h('div', { class: 'rp-label' });
  private readonly playBtn = this.btn('Play', 'play', () => (this.playing ? this.pause() : this.play()));
  private readonly speedBtn = h('button', { class: 'rp-b rp-speed', 'aria-label': 'Replay speed', title: 'Replay speed', onClick: () => { this.speedOpen = !this.speedOpen; this.ui(); } }, '1x');
  private readonly speedOpts = SPEEDS.map((v, i) => h('button', { class: 'rp-speed-opt', onClick: () => this.setSpeed(i) }, `${v}x`));
  private readonly speeds = h('div', { class: 'rp-speeds hide' }, ...this.speedOpts);
  private readonly menu = h(
    'div',
    { class: 'rp-menu hide' },
    h('span', { class: 'rp-hint' }, 'Tap a candle, or choose another way to start below.'),
    h('button', { class: 'rp-menu-b rp-menu-main', onClick: () => this.pick() }, 'Pick a candle'),
    h('button', { class: 'rp-menu-b', onClick: () => this.openDate() }, 'Pick a date…'),
    h('button', { class: 'rp-menu-b', onClick: () => this.startAt(0) }, 'Earliest date'),
    h('button', { class: 'rp-menu-b', onClick: () => this.startRandom() }, 'Random candle'),
  );
  private readonly dateIn = h('input', { class: 'rp-date-in', type: 'datetime-local', 'aria-label': 'Start date and time' });
  private readonly dateRow = h(
    'div',
    { class: 'rp-date hide' },
    this.dateIn,
    h('button', { class: 'rp-menu-b rp-date-go', onClick: () => this.startDate() }, 'Start replay'),
  );
  private readonly qtyIn = h('input', { class: 'rp-qty', type: 'text', inputmode: 'decimal', value: '0.10', 'aria-label': 'Quantity', title: 'Quantity' });
  private readonly closePosBtn = h('button', { class: 'rp-paper-b rp-closepos', onClick: () => this.closePaper() }, 'Close position');
  private readonly paperRow = h(
    'div',
    { class: 'rp-paper hide' },
    h('button', { class: 'rp-paper-b rp-sell', 'aria-label': 'Sell', onClick: () => this.trade(-1) }, 'Sell'),
    h('span', { class: 'rp-qty-l' }, 'Qty'),
    this.qtyIn,
    h('button', { class: 'rp-paper-b rp-buy', 'aria-label': 'Buy', onClick: () => this.trade(1) }, 'Buy'),
    this.closePosBtn,
    h('button', { class: 'rp-paper-b rp-reset', onClick: () => { this.paper.reset(); this.syncPaper(); } }, 'Reset paper'),
  );
  private readonly posDir = h('span', { class: 'rp-pos-dir' }, 'No position');
  private readonly posVal = h('span', { class: 'rp-pos-val' });
  private readonly uPnl = h('span', { class: 'rp-pnl rp-upnl' }, '0.00');
  private readonly rPnl = h('span', { class: 'rp-pnl rp-rpnl' }, '0.00');
  private readonly paperInfo = h(
    'div',
    { class: 'rp-paper-info hide' },
    this.posDir,
    this.posVal,
    h('span', { class: 'rp-pnl-l' }, 'Unrealized PnL'),
    this.uPnl,
    h('span', { class: 'rp-pnl-l' }, 'Realized PnL'),
    this.rPnl,
    h('span', { class: 'rp-paper-note' }, 'Paper trading simulation'),
  );
  private readonly followBtn = this.btn('Follow price', 'follow', () => this.setFollow(!this.follow));
  private readonly recBtn = this.btn('Record video', 'record', () => void (this.rec ? this.stopRec() : this.startRec()));
  private readonly ctl = h(
    'div',
    { class: 'rp-ctl' },
    this.btn('Choose start bar', 'scissors', () => this.pick()),
    this.btn('Step back', 'stepback', () => (this.pause(), this.back())),
    this.playBtn,
    this.btn('Step forward', 'stepfwd', () => (this.pause(), this.step())),
    this.speedBtn,
    this.followBtn,
    this.recBtn,
  );
  private readonly bar = h(
    'div',
    { class: 'rp hide' },
    this.label,
    this.menu,
    this.dateRow,
    this.speeds,
    h('div', { class: 'rp-row' }, this.ctl, this.btn('Exit replay', 'close', () => this.exit())),
    this.paperRow,
    this.paperInfo,
  );

  constructor(private readonly e: ReplayEnv) {
    try {
      const j = JSON.parse(localStorage.getItem(PREF_KEY) || '{}') as { speed?: number; qty?: number };
      const i = SPEEDS.indexOf(j.speed as number);
      if (i >= 0) this.speed = i;
      if (typeof j.qty === 'number' && j.qty > 0) this.qty = j.qty;
    } catch { /* pilihan lama rusak: pakai bawaan */ }
    this.speedBtn.textContent = `${SPEEDS[this.speed]}x`;
    this.speedOpts[this.speed].classList.add('on');
    this.qtyIn.value = this.qty === 0.1 ? '0.10' : String(this.qty);
    e.host.append(this.bar);
    this.syncPaper();
    this.cam = new Camera(e.view);
    this.followBtn.classList.add('on');
    const el = e.view.element;
    el.addEventListener('pointerdown', ev => this.fingers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY }), true);
    const up = (ev: PointerEvent): void => void this.fingers.delete(ev.pointerId);
    window.addEventListener('pointerup', up, true);
    window.addEventListener('pointercancel', up, true);
    el.addEventListener(
      'pointermove',
      ev => {
        const a = this.fingers.get(ev.pointerId);
        // satu jari digeser = lihat-lihat sendiri; cubit (dua jari) = zoom, tetap mengikuti
        if (a && this.fingers.size === 1 && this.mode === 'on' && !e.drawing() && Math.hypot(ev.clientX - a.x, ev.clientY - a.y) > DRAG_PX) this.setFollow(false);
      },
      true,
    );
    e.view.chart.subscribeClick(p => {
      // Menu mulai terbuka pun ketukan candle langsung memulai replay;
      // dulu ketukan itu diam saja sampai "Pilih candle" ditekan dulu.
      if ((this.mode === 'pick' || this.mode === 'menu') && p.time != null && !this.dateOpen) {
        this.start((p.time as number) * 1000);
      }
    });
  }

  get active(): boolean {
    return this.mode !== 'off';
  }

  toggle(): void {
    if (this.active) this.exit();
    else if (this.e.feed.candles.length > 1) this.menuStart();
    else this.e.notify('No data to replay yet');
  }

  /** Menu mulai (dari keadaan mati). Tombol keluar + Back tetap bekerja dari sini. */
  private menuStart(): void {
    void this.stopRec();
    this.pause();
    this.dropAnim();
    this.wait = 0;
    this.cam.release();
    this.e.picking();
    this.mode = 'menu';
    this.shown = [];
    this.dateOpen = false;
    this.speedOpen = false;
    this.e.view.replaying = false;
    this.bar.classList.remove('hide');
    this.ui();
  }

  private openDate(): void {
    const all = this.e.feed.candles;
    if (all.length < 2) return;
    const last = all[all.length - 2].time; // bar terakhir masih berjalan, tidak direplay
    this.dateIn.min = localInput(all[0].time);
    this.dateIn.max = localInput(last);
    if (!this.dateIn.value) this.dateIn.value = localInput(all[Math.floor((all.length - 1) / 2)].time);
    this.dateOpen = true;
    this.ui();
    this.dateIn.focus();
  }

  private startDate(): void {
    const all = this.e.feed.candles;
    const ms = this.dateIn.value ? new Date(this.dateIn.value).getTime() : NaN;
    if (!isFinite(ms)) return this.e.notify('Pick a valid date');
    if (ms > all[all.length - 2].time) return this.e.notify('No closed bar at that date yet');
    // bar tertutup terakhir pada/sebelum tanggal pilihan; sebelum data termuat = bar paling awal
    let lo = 0;
    let hi = all.length - 2;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      if (all[mid].time <= ms) lo = mid;
      else hi = mid - 1;
    }
    this.startAt(lo);
  }

  private startRandom(): void {
    const n = this.e.feed.candles.length;
    const lastClosed = n - 2;
    // acak yang masuk akal: sisakan ruang di depan untuk diputar, jangan bar terakhir/tertutup terakhir
    const hi = Math.max(0, lastClosed - Math.max(5, Math.floor(n * 0.05)));
    const lo = Math.min(20, hi);
    this.startAt(lo + Math.floor(Math.random() * (hi - lo + 1)));
  }

  /** Tampilkan/sembunyikan bagian bar sesuai mode. */
  private ui(): void {
    const on = this.mode === 'on';
    this.menu.classList.toggle('hide', this.mode !== 'menu');
    this.dateRow.classList.toggle('hide', !(this.mode === 'menu' && this.dateOpen));
    this.ctl.classList.toggle('hide', !on);
    this.speeds.classList.toggle('hide', !(on && this.speedOpen));
    const pp = this.e.paperPrefs();
    this.paperRow.classList.toggle('hide', !on || !pp.btns);
    this.paperInfo.classList.toggle('hide', !on || !pp.pnl);
    if (!on || !pp.line) this.e.view.setPaperLine(null);
    if (this.mode === 'menu') this.label.textContent = 'Start replay from:';
    else if (this.mode === 'pick') this.label.textContent = 'Tap a candle to start replay';
  }

  /** Data untuk chart: potongan sampai posisi replay, atau data feed utuh. */
  slice(cs: Candle[]): Candle[] {
    if (this.mode === 'off' || !this.shown.length) return cs;
    const cut = this.shown[this.shown.length - 1].time;
    this.shown = cs.filter(c => c.time >= this.startMs && c.time <= cut);
    const a = this.anim;
    if (a && this.shown.length) {
      a.full = this.shown[this.shown.length - 1];
      this.shown[this.shown.length - 1] = forming(a.full, a.t / a.dur);
    }
    if (this.mode === 'on') this.syncPaper();
    return this.shown;
  }

  /** restore=false dipakai saat simbol/TF berganti: data baru akan dipasang oleh feed. */
  exit(restore = true): void {
    if (this.mode === 'off') return;
    void this.stopRec();
    this.pause();
    this.dropAnim();
    this.wait = 0;
    // Posisi paper tidak bocor ke mode live: keluar replay (termasuk ganti simbol/TF) = posisi ditutup & sesi direset.
    this.paper.reset();
    this.dateOpen = false;
    this.speedOpen = false;
    this.cam.release();
    this.mode = 'off';
    this.shown = [];
    this.bar.classList.add('hide');
    this.e.view.replaying = false;
    if (restore) {
      this.e.view.refresh(this.e.feed.candles);
      this.e.view.scrollToEnd();
    }
  }

  private pick(): void {
    void this.stopRec();
    this.pause();
    this.dropAnim();
    this.wait = 0;
    this.paper.reset(); // pilih ulang titik awal = sesi paper baru
    this.cam.release();
    this.e.picking();
    // pilih ulang: tampilkan lagi seluruh data supaya titik mana pun bisa diketuk
    if (this.mode === 'on') this.e.view.refresh(this.e.feed.candles);
    this.mode = 'pick';
    this.shown = [];
    this.dateOpen = false;
    this.speedOpen = false;
    this.e.view.replaying = false;
    this.bar.classList.remove('hide');
    this.ui();
  }

  private start(ms: number): void {
    const i = this.e.view.indexOfTime(ms);
    if (i >= 0) this.startAt(i);
  }

  /** Mulai replay dengan bar ke-i sebagai bar aktif terakhir yang tampil. */
  private startAt(i: number): void {
    const all = this.e.feed.candles;
    if (all.length < 2) return;
    this.pause();
    this.dropAnim();
    this.wait = 0;
    this.paper.reset(); // sesi paper baru tiap titik awal baru
    // bar terakhir (masih berjalan) tidak ikut direplay; paling awal = bar pertama data termuat saja
    const idx = Math.max(0, Math.min(i, all.length - 2));
    this.shown = all.slice(0, idx + 1);
    this.startMs = this.shown[0].time;
    this.mode = 'on';
    this.dateOpen = false;
    this.speedOpen = false;
    this.e.view.replaying = true;
    this.e.view.refresh(this.shown);
    this.bar.classList.remove('hide');
    this.ui();
    this.cam.reset();
    this.sync();
    void this.loop();
  }

  private step(): void {
    if (this.mode !== 'on') return;
    this.wait = 0; // langkah manual tidak menunggu jadwal kecepatan
    // bar yang masih terbentuk: tombol maju menuntaskannya
    if (this.anim) { this.grow(Infinity); this.wait = 0; }
    else this.next(STEP_S, true, 0);
    this.sync();
  }

  /** Mulai bentuk bar berikutnya; false bila sudah di bar tertutup terakhir. waitAfter = jeda terjadwal sesudah animasi selesai. */
  private next(dur: number, step: boolean, waitAfter: number): boolean {
    const all = this.e.feed.candles;
    const cut = this.shown[this.shown.length - 1].time;
    let i = all.length;
    while (i > 0 && all[i - 1].time > cut) i--;
    if (i >= all.length - 1) {
      this.pause();
      this.e.notify('Replay reached the latest closed bar');
      return false;
    }
    this.anim = { full: all[i], t: 0, dur, step };
    this.pendingWait = waitAfter;
    const c = forming(all[i], 0);
    this.shown.push(c);
    this.e.view.replayLeft = 1;
    this.e.view.update(c);
    this.sync();
    return true;
  }

  private dropAnim(): void {
    this.anim = null;
    this.pendingWait = 0;
    this.e.view.replayLeft = null;
  }

  private grow(dt: number): void {
    const a = this.anim!;
    a.t = Math.min(a.dur, a.t + dt);
    const c = forming(a.full, a.t / a.dur);
    this.shown[this.shown.length - 1] = c;
    const done = a.t >= a.dur;
    // sisa interval langkah (animasi + jeda terjadwal), bukan hanya sisa animasi
    const total = a.dur + this.pendingWait;
    this.e.view.replayLeft = done && !this.playing ? null : (a.dur - a.t + this.pendingWait) / total;
    this.e.view.update(c);
    if (done) {
      this.anim = null;
      this.wait = this.pendingWait; // jadwal langkah berikutnya mulai dihitung dari sini
      this.pendingWait = 0;
    }
  }

  /**
   * Jadwal langkah: interval = 1/kecepatan detik per bar. Animasi pembentukan dibatasi ANIM_S;
   * sisanya jeda (wait) sebelum bar berikutnya, jadi 0,1x = 1 bar per 10 dtk tanpa animasi dipaksa melar.
   * Di kecepatan >= 1x animasi mengisi seluruh interval seperti sebelumnya.
   */
  private advance(dt: number): void {
    let left = dt;
    if (this.anim && !this.playing && this.anim.step) {
      this.grow(left); // animasi langkah manual tetap jalan saat jeda
      left = 0;
    }
    while (this.playing && left > 0) {
      if (this.anim) {
        const used = Math.min(left, this.anim.dur - this.anim.t);
        this.grow(used);
        left -= used;
      } else if (this.wait > 0) {
        const used = Math.min(left, this.wait);
        this.wait -= used;
        left -= used;
      } else {
        const interval = 1 / SPEEDS[this.speed];
        const dur = Math.min(ANIM_S, interval);
        if (!this.next(dur, false, interval - dur)) break; // sudah di bar tertutup terakhir: pause + notify di next()
      }
    }
    const a = this.anim as { t: number; dur: number } | null;
    if (this.follow && !this.fingers.size) this.cam.frame(dt, a ? a.t / a.dur : 1);
  }

  /** Satu putaran per frame layar; saat merekam, waktu maju tepat 1/120 dtk per frame video. */
  private async loop(): Promise<void> {
    if (this.looping) return;
    this.looping = true;
    let last = performance.now();
    while (this.mode === 'on') {
      const now = await frame();
      if (this.mode !== 'on') break;
      const dt = Math.min(0.1, Math.max(0, now - last) / 1000);
      last = now;
      if (document.hidden || !this.e.visible()) continue;
      const rec = this.rec;
      if (!rec) {
        this.advance(dt);
        this.sync();
        continue;
      }
      // chart sudah tergambar oleh frame ini: salin dulu, baru majukan
      await rec.frame();
      if (this.rec !== rec) continue;
      if (rec.broken || rec.seconds >= REC_MAX_S) {
        if (!rec.broken) this.e.notify('Recording stopped at the 3 minute limit');
        void this.stopRec();
        continue;
      }
      this.advance(1 / REC_FPS);
      this.sync();
    }
    this.looping = false;
  }

  private play(): void {
    if (this.mode !== 'on') return;
    this.playing = true;
    this.setPlay(true);
  }

  private pause(): void {
    this.playing = false;
    this.setPlay(false);
  }

  private setFollow(on: boolean): void {
    if (on === this.follow) return;
    this.follow = on;
    this.followBtn.classList.toggle('on', on);
    if (on) this.cam.reset();
    // lepas: skala kembali manual/otomatis biasa di posisi sekarang
    else this.cam.release();
  }

  private async startRec(): Promise<void> {
    if (this.mode !== 'on' || this.busy) return;
    this.busy = true;
    const view = this.e.view;
    this.e.picking();
    view.setRecording(true);
    (window as any).ApoAndroid?.setRecording?.(true);
    await frame();
    await frame();
    let rec: Recorder | null = null;
    try {
      rec = await Recorder.create({ panes: () => view.paneCanvases(), title: () => view.title, fg: () => (view.theme === 'dark' ? '#D1D4DC' : '#131722'), bg: () => THEMES[view.theme].bg, top: () => THEMES[view.theme].top, line: () => THEMES[view.theme].border });
    } catch {
      rec = null;
    }
    this.busy = false;
    if (!rec || this.mode !== 'on') {
      this.endRecUi();
      if (!rec) this.e.notify('Video recording is not supported on this device');
      return;
    }
    this.rec = rec;
    this.recBtn.classList.add('rec');
    this.recBtn.setAttribute('aria-label', 'Stop recording');
    this.recBtn.replaceChildren(ico('stop', 18, 2));
    this.sync();
  }

  private async stopRec(): Promise<void> {
    const rec = this.rec;
    if (!rec) return;
    this.rec = null;
    this.busy = true;
    const name = `${this.e.fileName()}-${Date.now()}.mp4`.replace(/[^\w.-]/g, '_');
    this.endRecUi();
    this.e.notify('Saving video…');
    try {
      const blob = await rec.finish();
      const ok = !!blob && (await saveVideo(blob, name));
      this.e.notify(ok ? 'Video saved: ' + name : 'Recording failed');
    } catch {
      this.e.notify('Recording failed');
    } finally {
      this.busy = false;
    }
  }

  private endRecUi(): void {
    this.e.view.setRecording(false);
    (window as any).ApoAndroid?.setRecording?.(false);
    this.recBtn.classList.remove('rec');
    this.recBtn.setAttribute('aria-label', 'Record video');
    this.recBtn.replaceChildren(ico('record', 18, 2));
    if (this.mode === 'on') this.sync();
  }

  private back(): void {
    if (this.mode !== 'on' || this.shown.length <= 1) return;
    this.dropAnim();
    this.wait = 0;
    this.shown.pop();
    this.e.view.refresh(this.shown);
    this.sync();
  }

  private setSpeed(i: number): void {
    const oldInterval = 1 / SPEEDS[this.speed];
    this.speed = i;
    const interval = 1 / SPEEDS[this.speed];
    if (this.wait > 0) this.wait *= interval / oldInterval; // jeda berjalan diskalakan, tidak mulai dari nol
    if (this.anim && !this.anim.step) this.pendingWait = Math.max(0, interval - this.anim.dur);
    this.speedBtn.textContent = `${SPEEDS[this.speed]}x`;
    this.speedOpts.forEach((b, k) => b.classList.toggle('on', k === i));
    this.speedOpen = false;
    this.savePref();
    this.ui();
  }

  private savePref(): void {
    try { localStorage.setItem(PREF_KEY, JSON.stringify({ speed: SPEEDS[this.speed], qty: this.qty })); } catch { /* abaikan */ }
  }

  /* Paper trading: harga = close bar replay aktif yang tampil (bar terbentuk = harga formasinya, bukan close masa depan). */
  private trade(side: 1 | -1): void {
    if (this.mode !== 'on' || !this.shown.length) return;
    const q = Number(this.qtyIn.value.trim().replace(',', '.'));
    if (!(q > 0) || !isFinite(q)) {
      this.qtyIn.value = this.qty === 0.1 ? '0.10' : String(this.qty);
      return this.e.notify('Enter a quantity above 0');
    }
    this.qty = q;
    this.savePref();
    this.paper.trade(side, q, this.shown[this.shown.length - 1].close);
    this.syncPaper();
  }

  private closePaper(): void {
    if (this.mode !== 'on' || !this.shown.length || this.paper.dir === 0) return;
    this.paper.close(this.shown[this.shown.length - 1].close);
    this.syncPaper();
  }

  private syncPaper(): void {
    const price = this.shown.length ? this.shown[this.shown.length - 1].close : 0;
    const b = this.paper;
    this.posDir.textContent = b.dir === 0 ? 'No position' : b.dir === 1 ? 'Long' : 'Short';
    this.posDir.className = 'rp-pos-dir' + (b.dir === 1 ? ' rp-up' : b.dir === -1 ? ' rp-down' : '');
    this.posVal.textContent = b.dir === 0 ? '' : `${fmtQty(b.qty)} @ ${fmtPx(b.entry, autoDecimals(b.entry))}`;
    const u = b.unrealized(price);
    this.uPnl.textContent = fmtPnl(u);
    this.uPnl.className = 'rp-pnl rp-upnl' + (u > 0 ? ' rp-up' : u < 0 ? ' rp-down' : '');
    this.rPnl.textContent = fmtPnl(b.realized);
    this.rPnl.className = 'rp-pnl rp-rpnl' + (b.realized > 0 ? ' rp-up' : b.realized < 0 ? ' rp-down' : '');
    this.closePosBtn.disabled = b.dir === 0;
    const pp = this.e.paperPrefs();
    this.e.view.setPaperLine(this.mode === 'on' && pp.line && b.dir !== 0 ? b.entry : null);
  }

  private setPlay(on: boolean): void {
    this.playBtn.setAttribute('aria-label', on ? 'Pause' : 'Play');
    this.playBtn.replaceChildren(ico(on ? 'pause' : 'play', 18, 2));
  }

  private sync(): void {
    if (this.mode !== 'on' || !this.shown.length) return;
    const c = this.shown[this.shown.length - 1];
    const text = (this.rec ? `REC ${clock(this.rec.seconds)} · ` : 'Replay · ') + this.e.view.timeLabel(c.time);
    if (this.label.textContent !== text) this.label.textContent = text;
    this.syncPaper();
  }

  private btn(label: string, icon: string, fn: () => void): HTMLButtonElement {
    return h('button', { class: 'rp-b', 'aria-label': label, title: label, onClick: fn }, ico(icon, 18, 2));
  }
}
