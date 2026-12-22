/**
 * Bar Replay: pilih candle awal, lalu candle berikutnya dimunculkan satu per satu.
 * Feed tetap jalan di belakang; chart hanya diberi salinan data sampai posisi replay.
 */
import type { ChartView } from './chart';
import type { Feed } from './feed';
import type { Candle } from './types';
import { ico } from './ui';
import { h } from './util';

/* CONFIG */
const SPEEDS = [1, 3, 10, 0.5]; // bar per detik; ketuk tombol kecepatan untuk berputar
const MIN_BARS = 2;

export interface ReplayEnv {
  feed: Feed;
  view: ChartView;
  host: HTMLElement;
  /** false = chart sedang tidak tampil (pemutaran ditahan). */
  visible(): boolean;
  /** Dipanggil sebelum memilih titik awal (lepas alat gambar aktif). */
  picking(): void;
  notify(msg: string): void;
}

export class Replay {
  private mode: 'off' | 'pick' | 'on' = 'off';
  private timer = 0;
  private speed = 0;
  /** Bar yang tampil (array yang sama dengan view.data). */
  private shown: Candle[] = [];
  private readonly label = h('div', { class: 'rp-label' });
  private readonly playBtn = this.btn('Play', 'play', () => (this.timer ? this.pause() : this.play()));
  private readonly speedBtn = h('button', { class: 'rp-b rp-speed', 'aria-label': 'Replay speed', onClick: () => this.cycle() }, '1x');
  private readonly ctl = h(
    'div',
    { class: 'rp-ctl' },
    this.btn('Choose start bar', 'scissors', () => this.pick()),
    this.btn('Step back', 'stepback', () => (this.pause(), this.back())),
    this.playBtn,
    this.btn('Step forward', 'stepfwd', () => (this.pause(), this.step())),
    this.speedBtn,
  );
  private readonly bar = h('div', { class: 'rp hide' }, this.label, h('div', { class: 'rp-row' }, this.ctl, this.btn('Exit replay', 'close', () => this.exit())));

  constructor(private readonly e: ReplayEnv) {
    e.host.append(this.bar);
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
    return this.shown;
  }

  /** restore=false dipakai saat simbol/TF berganti: data baru akan dipasang oleh feed. */
  exit(restore = true): void {
    if (this.mode === 'off') return;
    this.pause();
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
    this.pause();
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
    this.sync();
  }

  private step(): void {
    if (this.mode !== 'on') return;
    const all = this.e.feed.candles;
    const cut = this.shown[this.shown.length - 1].time;
    let i = all.length;
    while (i > 0 && all[i - 1].time > cut) i--;
    if (i >= all.length - 1) {
      this.pause();
      this.e.notify('Replay reached the latest closed bar');
      return;
    }
    this.shown.push(all[i]);
    this.e.view.update(all[i]);
    this.sync();
  }

  private back(): void {
    if (this.mode !== 'on' || this.shown.length <= MIN_BARS) return;
    this.shown.pop();
    this.e.view.refresh(this.shown);
    this.sync();
  }

  private play(): void {
    if (this.mode !== 'on') return;
    clearInterval(this.timer);
    this.timer = window.setInterval(() => {
      if (!document.hidden && this.e.visible()) this.step();
    }, 1000 / SPEEDS[this.speed]);
    this.setPlay(true);
  }

  private pause(): void {
    clearInterval(this.timer);
    this.timer = 0;
    this.setPlay(false);
  }

  private cycle(): void {
    this.speed = (this.speed + 1) % SPEEDS.length;
    this.speedBtn.textContent = SPEEDS[this.speed] + 'x';
    if (this.timer) this.play();
  }

  private setPlay(on: boolean): void {
    this.playBtn.setAttribute('aria-label', on ? 'Pause' : 'Play');
    this.playBtn.replaceChildren(ico(on ? 'pause' : 'play', 18, 2));
  }

  private sync(): void {
    const c = this.shown[this.shown.length - 1];
    this.label.textContent = 'Replay · ' + this.e.view.timeLabel(c.time);
  }

  private btn(label: string, icon: string, fn: () => void): HTMLButtonElement {
    return h('button', { class: 'rp-b', 'aria-label': label, title: label, onClick: fn }, ico(icon, 18, 2));
  }
}
