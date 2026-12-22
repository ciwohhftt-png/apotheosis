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
import { h } from './util';

/* CONFIG */
const SPEEDS = [1, 3, 10, 0.5]; // bar per detik; ketuk tombol kecepatan untuk berputar
const MIN_BARS = 2;
const STEP_S = 0.35; // lama animasi tombol maju 1 bar (paling lama)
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
}

export class Replay {
  private mode: 'off' | 'pick' | 'on' = 'off';
  private playing = false;
  private speed = 0;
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
  private readonly label = h('div', { class: 'rp-label' });
  private readonly playBtn = this.btn('Play', 'play', () => (this.playing ? this.pause() : this.play()));
  private readonly speedBtn = h('button', { class: 'rp-b rp-speed', 'aria-label': 'Replay speed', onClick: () => this.cycle() }, '1x');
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
  private readonly bar = h('div', { class: 'rp hide' }, this.label, h('div', { class: 'rp-row' }, this.ctl, this.btn('Exit replay', 'close', () => this.exit())));

  constructor(private readonly e: ReplayEnv) {
    e.host.append(this.bar);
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
      if (this.mode === 'pick' && p.time != null) this.start((p.time as number) * 1000);
    });
  }

  get active(): boolean {
    return this.mode !== 'off';
  }

  toggle(): void {
    if (this.active) this.exit();
    else if (this.e.feed.candles.length > MIN_BARS) this.pick();
    else this.e.notify('No data to replay yet');
  }

  /** Data untuk chart: potongan sampai posisi replay, atau data feed utuh. */
  slice(cs: Candle[]): Candle[] {
    if (this.mode === 'off' || !this.shown.length) return cs;
    const cut = this.shown[this.shown.length - 1].time;
    this.shown = cs.filter(c => c.time <= cut);
    const a = this.anim;
    if (a && this.shown.length) {
      a.full = this.shown[this.shown.length - 1];
      this.shown[this.shown.length - 1] = forming(a.full, a.t / a.dur);
    }
    return this.shown;
  }

  /** restore=false dipakai saat simbol/TF berganti: data baru akan dipasang oleh feed. */
  exit(restore = true): void {
    if (this.mode === 'off') return;
    void this.stopRec();
    this.pause();
    this.dropAnim();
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
    this.cam.release();
    this.e.picking();
    // pilih ulang: tampilkan lagi seluruh data supaya titik mana pun bisa diketuk
    if (this.mode === 'on') this.e.view.refresh(this.e.feed.candles);
    this.mode = 'pick';
    this.shown = [];
    this.e.view.replaying = false;
    this.bar.classList.remove('hide');
    this.ctl.classList.add('hide');
    this.label.textContent = 'Tap a candle to start replay';
  }

  private start(ms: number): void {
    const all = this.e.feed.candles;
    const i = this.e.view.indexOfTime(ms);
    if (i < 0) return;
    // bar terakhir (masih berjalan) tidak ikut direplay
    this.shown = all.slice(0, Math.max(MIN_BARS, Math.min(i + 1, all.length - 1)));
    this.mode = 'on';
    this.e.view.replaying = true;
    this.e.view.refresh(this.shown);
    this.ctl.classList.remove('hide');
    this.cam.reset();
    this.sync();
    void this.loop();
  }

  private step(): void {
    if (this.mode !== 'on') return;
    // bar yang masih terbentuk: tombol maju menuntaskannya
    if (this.anim) this.grow(Infinity);
    else this.next(Math.min(STEP_S, 1 / SPEEDS[this.speed]), true);
  }

  /** Mulai bentuk bar berikutnya; false bila sudah di bar tertutup terakhir. */
  private next(dur: number, step: boolean): boolean {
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
    const c = forming(all[i], 0);
    this.shown.push(c);
    this.e.view.replayLeft = 1;
    this.e.view.update(c);
    this.sync();
    return true;
  }

  private dropAnim(): void {
    this.anim = null;
    this.e.view.replayLeft = null;
  }

  private grow(dt: number): void {
    const a = this.anim!;
    a.t = Math.min(a.dur, a.t + dt);
    const c = forming(a.full, a.t / a.dur);
    this.shown[this.shown.length - 1] = c;
    const done = a.t >= a.dur;
    this.e.view.replayLeft = done ? (this.playing ? 0 : null) : 1 - a.t / a.dur;
    this.e.view.update(c);
    if (done) this.anim = null;
  }

  private advance(dt: number): void {
    let left = dt;
    if (this.anim && (this.playing || this.anim.step)) {
      const used = Math.min(left, this.anim.dur - this.anim.t);
      this.grow(left);
      left -= used;
    }
    // sisa waktu dipakai bar berikutnya supaya kecepatan tetap tepat
    if (this.playing && !this.anim && this.next(1 / SPEEDS[this.speed], false)) this.grow(left);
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
    if (this.mode !== 'on' || this.shown.length <= MIN_BARS) return;
    this.dropAnim();
    this.shown.pop();
    this.e.view.refresh(this.shown);
    this.sync();
  }

  private cycle(): void {
    this.speed = (this.speed + 1) % SPEEDS.length;
    this.speedBtn.textContent = SPEEDS[this.speed] + 'x';
  }

  private setPlay(on: boolean): void {
    this.playBtn.setAttribute('aria-label', on ? 'Pause' : 'Play');
    this.playBtn.replaceChildren(ico(on ? 'pause' : 'play', 18, 2));
  }

  private sync(): void {
    const c = this.shown[this.shown.length - 1];
    const text = (this.rec ? `REC ${clock(this.rec.seconds)} · ` : 'Replay · ') + this.e.view.timeLabel(c.time);
    if (this.label.textContent !== text) this.label.textContent = text;
  }

  private btn(label: string, icon: string, fn: () => void): HTMLButtonElement {
    return h('button', { class: 'rp-b', 'aria-label': label, title: label, onClick: fn }, ico(icon, 18, 2));
  }
}
