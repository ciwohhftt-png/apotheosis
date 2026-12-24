// Compare simbol: garis close simbol lain di chart utama, skala persen. Ditulis sendiri.
import { LineSeries, type ISeriesApi, type UTCTimestamp } from 'lightweight-charts';
import type { ChartView } from './chart';
import { EXCHANGES } from './exchanges';
import { nameOf, type Candle, type Market, type TF } from './types';
import { toast } from './ui';
import { h } from './util';

const COLOR = '#FF9800';
const MAX_PAGES = 10;

export interface CompareDeps {
  view: ChartView;
  host: HTMLElement;
  /** Candle yang sedang tampil di chart utama (sudah terpotong saat replay). */
  shown: () => Candle[];
  tf: () => TF;
  scale: () => 'auto' | 'log' | 'pct';
  setScale: (s: 'auto' | 'log' | 'pct') => void;
}

export class Compare {
  private m: Market | null = null;
  private line: ISeriesApi<'Line'> | null = null;
  private data = new Map<number, number>();
  private tfId = '';
  private prev: 'auto' | 'log' | 'pct' = 'auto';
  private busy = false;
  private fetched = 0;
  private sig = '';
  private chip = h('button', { class: 'cmp-chip', 'aria-label': 'Remove comparison', onClick: () => this.remove() });
  mode: 'pct' | 'ratio' | 'spread' = 'pct';
  private modeBtn = h('button', { class: 'cmp-chip cmp-mode', 'aria-label': 'Compare mode', onClick: () => {
    this.mode = this.mode === 'pct' ? 'ratio' : this.mode === 'ratio' ? 'spread' : 'pct';
    this.sig = '';
    this.syncChip();
    this.draw(this.d.shown());
  } });

  constructor(private d: CompareDeps) {
    setInterval(() => void this.tick(), 1000);
  }

  add(m: Market): void {
    if (!EXCHANGES[m.ex].supports(m, this.d.tf())) return toast('Timeframe not supported for this symbol');
    if (!this.m) this.prev = this.d.scale();
    this.m = m;
    this.reset();
    this.line ??= this.d.view.chart.addSeries(LineSeries, { color: COLOR, lineWidth: 2, priceLineVisible: false });
    this.syncChip();
    this.d.host.append(this.chip, this.modeBtn);
    this.d.setScale('pct');
    void this.tick();
  }

  remove(): void {
    if (!this.m) return;
    this.m = null;
    this.reset();
    if (this.line) this.d.view.chart.removeSeries(this.line);
    this.line = null;
    this.chip.remove();
    this.modeBtn.remove();
    this.d.setScale(this.prev);
  }

  private syncChip(): void {
    if (this.m) this.chip.textContent = `${nameOf(this.m)}  ✕`;
    this.modeBtn.textContent = this.mode === 'pct' ? 'Compare %' : this.mode === 'ratio' ? 'Ratio' : 'Spread %';
  }

  private reset(): void {
    this.data.clear();
    this.tfId = '';
    this.fetched = 0;
    this.sig = '';
    this.line?.setData([]);
  }

  private async tick(): Promise<void> {
    const m = this.m;
    const main = this.d.shown();
    const tf = this.d.tf();
    if (!m || !main.length || document.hidden) return;
    if (this.tfId && this.tfId !== tf.id) this.reset();
    this.draw(main);
    if (this.busy || Date.now() - this.fetched < 5000) return; // throttle selalu: jangan hantam API tiap detik
    this.busy = true;
    try {
      const api = EXCHANGES[m.ex];
      if (!api.supports(m, tf)) return this.remove();
      let page = await api.candles(m, tf, {});
      for (let i = 0; page.length && i < MAX_PAGES; i++) {
        if (m !== this.m || tf.id !== this.d.tf().id) return;
        for (const c of page) this.data.set(c.time, c.close);
        const first = Math.min(...this.data.keys());
        if (first <= main[0].time) break;
        page = (await api.candles(m, tf, { before: first })).filter(c => c.time < first);
      }
      this.tfId = tf.id;
      this.fetched = Date.now();
      this.sig = '';
      this.draw(this.d.shown());
    } catch {
      this.fetched = Date.now(); // coba lagi nanti
    } finally {
      this.busy = false;
    }
  }

  /** false bila chart utama sudah memuat riwayat lebih lama daripada data pembanding. */
  private covered(main: Candle[]): boolean {
    return this.data.size > 0 && Math.min(...this.data.keys()) <= main[0].time;
  }

  private draw(main: Candle[]): void {
    const end = main[main.length - 1]?.time;
    const sig = `${this.mode}:${main.length}:${main[0]?.time}:${end}:${this.data.get(end)}:${main[main.length - 1]?.close}`;
    if (!this.line || !this.data.size || sig === this.sig) return;
    this.sig = sig;
    const common = main.filter(c => this.data.has(c.time));
    if (!common.length) return;
    const baseMain = common[0].close;
    const baseCmp = this.data.get(common[0].time)!;
    this.line.setData(common.map(c => {
      const cmp = this.data.get(c.time)!;
      const value = this.mode === 'pct' ? cmp
        : this.mode === 'ratio' ? (cmp ? (c.close / cmp) * (baseCmp / baseMain) * baseMain : NaN)
        : baseMain * (1 + ((c.close / baseMain - 1) - (cmp / baseCmp - 1)));
      return { time: (c.time / 1000) as UTCTimestamp, value };
    }).filter(x => isFinite(x.value)));
  }
}
