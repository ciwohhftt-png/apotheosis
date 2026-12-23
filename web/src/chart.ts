import { alpha } from './candle';
import type { CandleColors } from './candle';
import {
  AreaSeries,
  BarSeries,
  BaselineSeries,
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  LineStyle,
  PriceScaleMode,
  TickMarkType,
  createChart,
  createTextWatermark,
} from 'lightweight-charts';
import type { IChartApi, ISeriesApi, Time, UTCTimestamp } from 'lightweight-charts';
import type { IndCfg } from './indicators';
import { DrawStore } from './draw';
import { DrawLayer } from './drawview';
import { Indicators } from './indview';
import { PREF_DEF } from './chartset';
import type { Prefs } from './chartset';
import { AXIS_FS, LastBar } from './lastbar';
import { MIN_VISIBLE, NEAR_EDGE, lowerBound } from './ranges';
import { nextStart } from './tf';
import type { Candle, ChartType, Market, TF } from './types';
import { EX_NAME, keyOf, nameOf } from './types';
import { decimalsOf, fmtCompact, fmtNum, fmtPct, fmtPx, getNumFmt } from './util';

export type ThemeName = 'dark' | 'light';

export const THEMES = {
  dark: { bg: '#000000', top: '#0D1422', mut: '#787B86', grid: '#141821', border: '#262626' },
  light: { bg: '#FFFFFF', top: '#FFFFFF', mut: '#787B86', grid: '#F0F3FA', border: '#E0E3EB' },
} as const;

export const UP = '#089981';
export const DN = '#F23645';
const ACC = '#2962FF';
const SPACING = 8;
const RIGHT_OFFSET = 6;
/** Batas zoom-out biasa (px/bar); showFrom() menurunkannya sementara bila rentang yang diminta lebih rapat. */
const MIN_SPACING = 0.3;

export interface ChartOpts {
  theme: ThemeName;
  tz: 'local' | 'utc';
  type: ChartType;
  vol: boolean;
  grid: boolean;
  scale: 'auto' | 'log' | 'pct';
  ind: IndCfg;
  /** Hitung mundur tutup bar di bawah label harga terakhir. */
  cd: boolean;
  candle: CandleColors;
}

/** Latar gradasi halus (tema terang tetap rata karena kedua warnanya sama). */
const background = (t: { bg: string; top: string }) => ({ type: ColorType.VerticalGradient as const, topColor: t.top, bottomColor: t.bg });

const toT = (ms: number): UTCTimestamp => Math.floor(ms / 1000) as UTCTimestamp;
const volBar = (c: Candle, k: CandleColors) => ({ time: toT(c.time), value: c.volume, color: alpha(c.close >= c.open ? k.bUp : k.bDn, 0.38) });
const ohlc = (c: Candle) => ({ time: toT(c.time), open: c.open, high: c.high, low: c.low, close: c.close });

/** Opsi warna candle/bar menurut tipe chart. */
function candleOpts(type: ChartType, k: CandleColors): Record<string, unknown> {
  if (type === 'bars') return { upColor: k.bUp, downColor: k.bDn };
  return { upColor: type === 'hollow' ? 'rgba(0,0,0,0)' : k.up, downColor: k.dn, borderUpColor: k.bUp, borderDownColor: k.bDn, wickUpColor: k.wUp, wickDownColor: k.wDn };
}

function mainDef(type: ChartType, k: CandleColors): [any, any] {
  switch (type) {
    case 'hollow':
      return [CandlestickSeries, { ...candleOpts(type, k), borderVisible: true }];
    case 'bars':
      return [BarSeries, { ...candleOpts(type, k), thinBars: false }];
    case 'line':
      return [LineSeries, { color: ACC, lineWidth: 2 }];
    case 'area':
      return [AreaSeries, { lineColor: ACC, topColor: 'rgba(41,98,255,0.28)', bottomColor: 'rgba(41,98,255,0.02)', lineWidth: 2 }];
    case 'baseline':
      return [
        BaselineSeries,
        {
          baseValue: { type: 'price', price: 0 },
          topLineColor: UP,
          topFillColor1: 'rgba(8,153,129,0.28)',
          topFillColor2: 'rgba(8,153,129,0.05)',
          bottomLineColor: DN,
          bottomFillColor1: 'rgba(242,54,69,0.05)',
          bottomFillColor2: 'rgba(242,54,69,0.28)',
          lineWidth: 2,
        },
      ];
    default:
      return [CandlestickSeries, { ...candleOpts(type, k), borderVisible: true }];
  }
}

/** Heikin Ashi dihitung berurutan dari bar `from` (ha[from-1] harus sudah ada). */
function haFrom(data: Candle[], ha: Candle[], from: number): void {
  for (let i = from; i < data.length; i++) {
    const c = data[i];
    const p = ha[i - 1];
    const close = (c.open + c.high + c.low + c.close) / 4;
    const open = p ? (p.open + p.close) / 2 : (c.open + c.close) / 2;
    ha[i] = { time: c.time, open, close, high: Math.max(c.high, open, close), low: Math.min(c.low, open, close), volume: c.volume };
  }
}

export class ChartView {
  readonly chart: IChartApi;
  main: any;
  readonly vol: ISeriesApi<'Histogram'>;
  data: Candle[] = [];
  private readonly ind: Indicators;
  private readonly el: HTMLElement;
  readonly drawStore = new DrawStore();
  /** TF + simbol milik `data` yang sedang tampil: gambar memakai ini supaya tidak meleset saat data baru belum tiba. */
  private dataTf: TF | null = null;
  private dataKey = '';
  readonly drawLayer = new DrawLayer(this.drawStore, { bars: () => this.data, tf: () => this.dataTf, key: () => this.dataKey, dec: () => this.dec, tick: () => this.tick, snapVals: i => this.snapAt(i), theme: () => this.theme });
  /** Hitung mundur tutup bar (label sumbu kedua di bawah harga terakhir). */
  readonly lastBar = new LastBar({
    price: () => this.lastPrice(),
    color: () => this.lastColor(),
    remain: () => {
      if (!this.data.length || !this.dataTf) return null;
      const t = this.data[this.data.length - 1].time;
      const end = nextStart(t, this.dataTf);
      // replay: hitung mundur mengikuti candle yang sedang terbentuk
      if (this.replaying) return this.replayLeft === null ? null : (end - t) * this.replayLeft;
      return end - Date.now();
    },
    on: () => this.cdOn,
  });
  private cdOn: boolean;
  /** Bar Replay aktif: hitung mundur jam asli tidak berlaku. */
  replaying = false;
  /** Replay: bagian bar yang belum terbentuk (1..0); null = tidak ada bar berjalan. */
  replayLeft: number | null = null;
  private baseVal = 0;
  type: ChartType;
  private candle: CandleColors;
  private prefs: Prefs = PREF_DEF;
  private mark: { detach(): void } | null = null;
  theme: ThemeName;
  tz: 'local' | 'utc';
  market: Market | null = null;
  tf: TF | null = null;
  dec = 2;
  tick = 0.01;
  onNeedOlder: () => void = () => {};
  onAtEnd: (atEnd: boolean) => void = () => {};
  /** Rentang terlihat berubah: jarak antar bar (px) dan offset kanan (bar kosong di kanan bar terakhir). Dipakai sorotan tombol rentang (F7).
   *  Jarak bar (bukan jumlah bar terlihat) supaya perubahan lebar sumbu harga tidak dianggap pengguna menggeser/zoom. */
  onVisible: (bs: number, ro: number) => void = () => {};
  /** Selama setData/prepend/refresh berjalan, perubahan rentang yang ditimbulkan app sendiri tidak boleh memicu muat-lama. */
  private quietUntil = 0;
  private quietT = 0;
  /** showFrom() sengaja berhenti di ujung kiri data (batas bar / riwayat habis): jangan muat-lama otomatis sampai releaseOlder() (pengguna menyentuh chart). */
  private holdOlder = false;

  private ha: Candle[] = [];
  private atEnd = true;
  private fmts = new Map<string, Intl.DateTimeFormat>();
  private lg: { dot: HTMLElement; title: HTMLElement; ohlc: HTMLElement; vol: HTMLElement; ind: HTMLElement };

  constructor(el: HTMLElement, legendEl: HTMLElement, o: ChartOpts) {
    this.type = o.type;
    this.candle = o.candle;
    this.cdOn = o.cd;
    this.theme = o.theme;
    this.tz = o.tz;
    const t = THEMES[o.theme];
    const cross = { color: '#758696', width: 1 as const, style: LineStyle.LargeDashed, labelBackgroundColor: '#363A45' };

    this.chart = createChart(el, {
      autoSize: true,
      layout: { background: background(t), textColor: t.mut, fontSize: AXIS_FS, attributionLogo: true, panes: { separatorColor: t.border } },
      grid: { vertLines: { color: t.grid, visible: o.grid }, horzLines: { color: t.grid, visible: o.grid } },
      crosshair: { mode: CrosshairMode.Normal, vertLine: cross, horzLine: cross },
      rightPriceScale: { borderColor: t.border, scaleMargins: { top: 0.1, bottom: 0.2 } },
      timeScale: {
        borderColor: t.border,
        timeVisible: true,
        secondsVisible: false,
        rightOffset: RIGHT_OFFSET,
        barSpacing: SPACING,
        minBarSpacing: MIN_SPACING,
        tickMarkFormatter: (time: Time, type: TickMarkType) => this.tickFmt(time, type),
      },
      localization: { timeFormatter: (time: Time) => this.crossFmt(time) },
      handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: true },
      handleScale: { mouseWheel: true, pinch: true, axisPressedMouseMove: true, axisDoubleClickReset: true },
      kineticScroll: { touch: true, mouse: false },
    });

    // Volume: histogram di skala sendiri, menempel di dasar chart
    this.vol = this.chart.addSeries(HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceScaleId: '',
      lastValueVisible: false,
      priceLineVisible: false,
      visible: o.vol,
    });
    this.chart.priceScale('').applyOptions({ scaleMargins: { top: 0.86, bottom: 0 } });

    this.main = this.addMain(o.type);
    this.setScale(o.scale);
    this.el = el;
    this.ind = new Indicators(this.chart, o.ind, t.mut);
    this.ind.build(o.ind);
    this.ind.attach(this.main);
    this.main.attachPrimitive(this.drawLayer);
    this.main.attachPrimitive(this.lastBar);
    new ResizeObserver(() => this.layout()).observe(el);

    // Legenda (kiri atas, seperti TradingView)
    const mkEl = (cls: string) => {
      const d = document.createElement('div');
      d.className = cls;
      legendEl.append(d);
      return d;
    };
    const title = mkEl('lg-title');
    const dot = document.createElement('span');
    dot.className = 'dot loading';
    title.append(dot);
    const tt = document.createElement('span');
    title.append(tt);
    this.lg = { dot, title: tt, ohlc: mkEl('lg-ohlc'), vol: mkEl('lg-vol'), ind: mkEl('lg-ind') };
    this.lg.vol.style.display = o.vol ? '' : 'none';

    this.chart.subscribeCrosshairMove(p => {
      if (p.time == null || !p.point) {
        this.showBar(this.data.length - 1);
        return;
      }
      const i = this.indexOfTime((p.time as number) * 1000);
      this.showBar(i >= 0 ? i : this.data.length - 1);
    });

    this.chart.timeScale().subscribeVisibleLogicalRangeChange(r => {
      if (!r || !this.data.length) return;
      if (r.from < NEAR_EDGE) this.needOlder();
      const end = r.to >= this.data.length - 2;
      if (end !== this.atEnd) {
        this.atEnd = end;
        this.onAtEnd(end);
      }
      const w = this.chart.timeScale().width();
      if (w > 0) this.onVisible(w / (r.to - r.from + 1), r.to - (this.data.length - 1));
    });

    // Hitung mundur: repaint label sekali per detik (hanya bila nyala dan halaman terlihat)
    window.setInterval(() => {
      if (this.cdOn && !document.hidden) this.lastBar.refresh();
    }, 1000);
  }

  setCountdown(on: boolean): void {
    this.cdOn = on;
    this.lastBar.refresh();
  }

  /** Format angka/tanggal berubah (st.numfmt): terapkan ulang format seri harga, sumbu waktu, legend. */
  setNumFmt(): void {
    this.fmts.clear();
    this.applyPriceFormat();
    this.setTz(this.tz);
    this.showBar(this.data.length - 1);
  }

  /** Candle hollow: LWC memakai warna badan (transparan) untuk label/garis harga terakhir -> pil hitam; paksa warna naik/turun. */
  private syncLast(): void {
    if (this.type === 'hollow' || this.type === 'candles' || this.type === 'ha') this.main.applyOptions({ priceLineColor: this.lastColor() });
  }

  /** Harga label terakhir yang dipakai LWC: close bar terakhir (Heikin Ashi = close HA). */
  private lastPrice(): number | null {
    const i = this.data.length - 1;
    if (i < 0) return null;
    return this.type === 'ha' ? (this.ha[i] ? this.ha[i].close : null) : this.data[i].close;
  }

  /** Warna label harga terakhir bawaan LWC: candle/bar naik-turun, garis/area = aksen, baseline = di atas/bawah garis dasar. */
  private lastColor(): string {
    const i = this.data.length - 1;
    const k = this.candle;
    if (i < 0) return k.bUp;
    const t = this.type;
    if (t === 'line' || t === 'area') return ACC;
    const c = this.data[i];
    if (t === 'baseline') return c.close >= this.baseVal ? UP : DN;
    const b = t === 'ha' && this.ha[i] ? this.ha[i] : c;
    const ref = this.prefs.prev ? (t === 'ha' ? this.ha[i - 1]?.close : this.data[i - 1]?.close) : undefined;
    return b.close >= (ref ?? b.open) ? k.bUp : k.bDn;
  }

  /** Minta data lama; kalau sedang masa tenang (setelah setData/prepend), tunda lalu cek ulang rentang yang tampil. */
  private needOlder(): void {
    if (this.holdOlder) return;
    const wait = this.quietUntil - performance.now();
    if (wait <= 0) {
      this.onNeedOlder();
      return;
    }
    if (this.quietT) return;
    this.quietT = window.setTimeout(() => {
      this.quietT = 0;
      const r = this.chart.timeScale().getVisibleLogicalRange();
      if (r && r.from < NEAR_EDGE && !this.holdOlder) this.onNeedOlder();
    }, wait + 20);
  }

  /* ----------------------------- data ----------------------------- */

  setMarket(m: Market, tf: TF): void {
    this.market = m;
    // simbol/TF baru: kembali ke autoskala, rentang manual lama bisa membuat candle di luar layar
    this.chart.priceScale('right').applyOptions({ autoScale: true });
    this.tf = tf;
    this.tick = m.tick;
    this.dec = this.prefs.prec ? this.prefs.prec - 1 : decimalsOf(m.tick);
    this.applyPriceFormat();
    this.chart.timeScale().applyOptions({ timeVisible: tf.ms < 864e5 });
    this.lg.title.textContent = ` ${nameOf(m)} · ${tf.id} · ${EX_NAME[m.ex]}`;
    this.applyMark();
  }

  setStatus(s: string): void {
    this.lg.dot.className = 'dot ' + s;
  }

  get indLegend(): HTMLElement {
    return this.lg.ind;
  }

  setData(cs: Candle[], reset = true): void {
    this.quietUntil = performance.now() + 250;
    if (reset) this.holdOlder = false;
    // reset dulu SEBELUM data diganti: offset lama bisa jauh di kiri, dan scrollToRealTime() beranimasi
    // (frame-frame antara akan terlihat seperti "di ujung kiri" dan memicu muat-lama yang tak perlu).
    if (reset) this.chart.timeScale().applyOptions({ barSpacing: SPACING, rightOffset: this.prefs.right, minBarSpacing: MIN_SPACING });
    this.data = cs;
    this.dataTf = this.tf;
    this.dataKey = this.market ? keyOf(this.market) : '';
    this.ha = [];
    this.main.setData(this.mainData());
    this.vol.setData(cs.map(x => volBar(x, this.candle)));
    this.ind.setData(cs);
    this.updateBaseline();
    this.syncLast();
    this.showBar(cs.length - 1);
  }

  /** Data lama ditambahkan di depan: pertahankan posisi pandangan. */
  prepend(cs: Candle[], added: number): void {
    const r = this.chart.timeScale().getVisibleLogicalRange();
    this.setData(cs, false);
    if (r) this.chart.timeScale().setVisibleLogicalRange({ from: r.from + added, to: r.to + added });
  }

  /** setData ulang tanpa menggeser pandangan (dipakai saat bar lama dikoreksi). */
  refresh(cs: Candle[]): void {
    const r = this.chart.timeScale().getVisibleLogicalRange();
    this.setData(cs, false);
    if (r) this.chart.timeScale().setVisibleLogicalRange(r);
  }

  /** Perbarui bar terakhir atau tambah bar baru (c harus bar terakhir / bar yang lebih baru). */
  update(c: Candle): void {
    const i = this.indexOfTime(c.time);
    if (i < 0) return;
    if (this.type === 'ha') haFrom(this.data, this.ha, Math.min(i, this.ha.length));
    this.main.update(this.barAt(i));
    this.vol.update(volBar(c, this.candle));
    this.ind.update(this.data, i);
    if (i === this.data.length - 1) {
      this.syncLast();
      this.showBar(i);
    }
  }

  /* ----------------------------- tampilan ----------------------------- */

  /** Ganti warna candle: seri harga, volume, label harga terakhir, legenda. */
  setCandle(k: CandleColors): void {
    this.candle = k;
    this.styleMain();
    this.main.setData(this.mainData());
    this.vol.setData(this.data.map(c => volBar(c, k)));
    this.syncLast();
    this.lastBar.refresh();
    this.showBar(this.data.length - 1);
  }

  setPrefs(p: Prefs): void {
    this.prefs = p;
    const t = THEMES[this.theme];
    // warna gelap bawaan (applyLook) jangan menimpa tema terang; setelan tersimpan tidak diubah
    if (this.theme === 'light') p = { ...p, bg: p.bg === '#0F0F0F' ? '' : p.bg, text: p.text === '#B8B8B8' ? '' : p.text };
    const bg = !p.grad ? { type: ColorType.Solid as const, color: p.bg || t.bg } : p.bg ? { type: ColorType.VerticalGradient as const, topColor: t.top, bottomColor: p.bg } : background(t);
    const line = { color: p.cross || '#758696', style: p.crossStyle as LineStyle };
    this.chart.applyOptions({
      layout: { background: bg, textColor: p.text || t.mut, fontSize: p.fs || AXIS_FS, panes: { separatorColor: p.sep || t.border } },
      grid: { vertLines: { color: p.gridC || t.grid }, horzLines: { color: p.gridHC || t.grid } },
      crosshair: { vertLine: line, horzLine: line },
      rightPriceScale: { scaleMargins: { top: p.top / 100, bottom: p.bottom / 100 }, alignLabels: p.align, borderColor: p.line || t.border },
      timeScale: { rightOffset: p.right, borderColor: p.line || t.border },
    });
    if (this.market) {
      this.dec = p.prec ? p.prec - 1 : decimalsOf(this.market.tick);
      this.applyPriceFormat();
    }
    this.lastBar.fs = p.fs || AXIS_FS;
    this.styleMain();
    this.main.setData(this.mainData());
    const lg = this.lg.title.parentElement!;
    lg.style.display = p.title ? '' : 'none';
    this.lg.ohlc.style.display = p.ohlc ? '' : 'none';
    this.lg.ind.style.display = p.indv ? '' : 'none';
    lg.parentElement!.style.background = p.lgBg ? `rgba(0,0,0,${p.lgBg / 40})` : '';
    this.applyMark();
    this.lastBar.refresh();
  }

  private styleMain(): void {
    const p = this.prefs;
    this.main.applyOptions({ lastValueVisible: p.lastLbl, priceLineVisible: p.lastLine });
    if (this.type !== 'candles' && this.type !== 'ha' && this.type !== 'hollow') return;
    this.main.applyOptions({ ...candleOpts(this.type, this.candle), ...(p.body ? {} : { upColor: 'rgba(0,0,0,0)', downColor: 'rgba(0,0,0,0)' }), borderVisible: p.border, wickVisible: p.wick });
  }

  /** Warnai per bar berdasarkan close sebelumnya. */
  private tint(bar: any, prevClose: number | undefined): any {
    const t = this.type;
    if (!this.prefs.prev || prevClose === undefined || !(t === 'candles' || t === 'ha' || t === 'bars')) return bar;
    const k = this.candle;
    const up = bar.close >= prevClose;
    if (t === 'bars') return { ...bar, color: up ? k.bUp : k.bDn };
    return { ...bar, color: !this.prefs.body ? 'rgba(0,0,0,0)' : up ? k.up : k.dn, borderColor: up ? k.bUp : k.bDn, wickColor: up ? k.wUp : k.wDn };
  }

  private applyMark(): void {
    this.mark?.detach();
    this.mark = this.prefs.mark && this.market
      ? createTextWatermark(this.chart.panes()[0], { lines: [{ text: `${nameOf(this.market)} ${this.tf?.id ?? ''}`, color: 'rgba(120,123,134,0.18)', fontSize: 34 }] })
      : null;
  }

  get element(): HTMLElement {
    return this.el;
  }

  /** Kunci rentang skala harga (kamera replay); null = kembali ke autoskala biasa. */
  holdPrice(lo: number | null, hi: number | null): void {
    this.main.applyOptions({
      autoscaleInfoProvider: lo === null || hi === null ? (orig: () => unknown) => orig() : () => ({ priceRange: { minValue: lo, maxValue: hi } }),
    });
    if (lo !== null) this.chart.priceScale('right').applyOptions({ autoScale: true });
  }

  /** Mode rekam: crosshair dan label pane indikator disembunyikan. */
  setRecording(on: boolean): void {
    this.chart.applyOptions({ crosshair: { mode: on ? CrosshairMode.Hidden : CrosshairMode.Normal } });
    this.ind.setLabels(!on);
  }

  /** Kanvas tiap pane: sel chart (tengah) dan sel sumbu harga kanan pada baris tabel LWC. */
  paneCanvases(): Array<{ pane: HTMLCanvasElement[]; axis: HTMLCanvasElement[] }> {
    return this.chart.panes().map(p => {
      const cells = p.getHTMLElement()?.children;
      const list = (i: number): HTMLCanvasElement[] => Array.from(cells?.[i]?.querySelectorAll('canvas') ?? []);
      return { pane: list(1), axis: list(2) };
    });
  }

  /** Judul legenda: simbol · TF · bursa. */
  get title(): string {
    return (this.lg.title.textContent ?? '').trim();
  }

  /** Foto chart (termasuk gambar di lapisan atas). */
  snapshot(): HTMLCanvasElement {
    return this.chart.takeScreenshot(true, false);
  }

  setType(t: ChartType): void {
    if (t === this.type) return;
    this.type = t;
    this.chart.removeSeries(this.main);
    this.main = this.addMain(t);
    this.ha = [];
    this.main.setData(this.mainData());
    this.ind.attach(this.main);
    this.main.attachPrimitive(this.drawLayer);
    this.main.attachPrimitive(this.lastBar);
    this.styleMain();
    this.updateBaseline();
    this.syncLast();
  }

  setIndicators(cfg: IndCfg): void {
    this.ind.build(cfg);
    this.ind.setData(this.data);
    this.showBar(this.data.length - 1);
    this.layout();
  }

  /** --sub = tinggi di bawah pane harga; dipakai CSS agar tombol skala tidak menutupi pane indikator. */
  private layout(): void {
    setTimeout(() => this.el.parentElement?.style.setProperty('--sub', `${this.el.clientHeight - this.chart.paneSize(0).height}px`), 80);
  }

  setScale(s: 'auto' | 'log' | 'pct'): void {
    const mode = s === 'log' ? PriceScaleMode.Logarithmic : s === 'pct' ? PriceScaleMode.Percentage : PriceScaleMode.Normal;
    this.chart.priceScale('right').applyOptions({ mode, autoScale: true });
  }

  setTheme(theme: ThemeName): void {
    this.theme = theme;
    const t = THEMES[theme];
    this.chart.applyOptions({
      layout: { background: background(t), textColor: t.mut, panes: { separatorColor: t.border } },
      grid: { vertLines: { color: t.grid }, horzLines: { color: t.grid } },
      rightPriceScale: { borderColor: t.border },
      timeScale: { borderColor: t.border },
    });
    this.setPrefs(this.prefs);
  }

  /** Lebar sumbu harga kanan (px CSS): dipakai tata letak header supaya tombol kanan berhenti di tepi pane. */
  axisW(): number {
    return this.chart.priceScale('right').width();
  }

  setGrid(on: boolean): void {
    const t = THEMES[this.theme];
    this.chart.applyOptions({ grid: { vertLines: { visible: on && this.prefs.gridV }, horzLines: { visible: on && this.prefs.gridH } } });
  }

  setVolume(on: boolean): void {
    this.vol.applyOptions({ visible: on });
    this.lg.vol.style.display = on ? '' : 'none';
  }

  setTz(tz: 'local' | 'utc'): void {
    this.tz = tz;
    this.chart.applyOptions({ localization: { timeFormatter: (time: Time) => this.crossFmt(time) } });
    // tickMarkFormatter ada di TimeScaleOptions (runtime menerima), tapi typing ITimeScaleApi.applyOptions hanya HorzScaleOptions
    (this.chart.timeScale() as unknown as { applyOptions(o: object): void }).applyOptions({
      tickMarkFormatter: (time: Time, type: TickMarkType) => this.tickFmt(time, type),
    });
  }

  /** false setelah sumbu harga digeser manual. */
  isAuto(): boolean {
    return this.chart.priceScale('right').options().autoScale;
  }

  scrollToEnd(): void {
    this.chart.timeScale().scrollToRealTime();
  }

  /** Reset tampilan waktu: zoom bawaan + gulir ke bar terakhir (menu klik kanan laptop). Sumbu harga diatur pemanggil. */
  resetView(): void {
    const ts = this.chart.timeScale();
    ts.applyOptions({ barSpacing: SPACING, rightOffset: this.prefs.right });
    ts.scrollToRealTime();
    this.holdOlder = false;
  }

  /** Pengguna mengambil alih pandangan: muat-lama otomatis (dekat ujung kiri) berlaku lagi. */
  releaseOlder(): void {
    this.holdOlder = false;
  }

  /**
   * Tampilkan bar dengan time >= fromMs sampai bar terakhir (+ RIGHT_OFFSET kosong di kanan); null = seluruh data (tombol rentang F7).
   * Paling sedikit MIN_VISIBLE bar. Sumbu harga kembali otomatis. Batas zoom-out diturunkan bila rentang lebih rapat dari MIN_SPACING
   * (dipulihkan saat simbol/TF berganti), jadi rentang tidak terpotong diam-diam. Mengembalikan jarak bar + offset kanan yang diharapkan.
   */
  showFrom(fromMs: number | null): { bs: number; ro: number } | null {
    const n = this.data.length;
    if (!n) return null;
    const i0 = fromMs == null ? 0 : Math.max(0, Math.min(lowerBound(this.data, fromMs), n - MIN_VISIBLE));
    const from = i0 - 0.5;
    const to = n - 1 + RIGHT_OFFSET;
    const ts = this.chart.timeScale();
    const w = ts.width();
    const bs = w > 0 ? w / (to - from + 1) : 0;
    if (bs > 0 && bs < MIN_SPACING) ts.applyOptions({ minBarSpacing: Math.max(0.005, bs * 0.9) });
    this.chart.priceScale('right').applyOptions({ autoScale: true });
    this.quietUntil = performance.now() + 250;
    this.holdOlder = from < NEAR_EDGE; // ujung kiri sengaja (batas bar / riwayat habis): tidak memuat halaman lama sendiri
    ts.setVisibleLogicalRange({ from, to });
    // getVisibleLogicalRange() tepat setelah ini masih mengembalikan rentang LAMA (LWC memperbarui di frame berikut): kembalikan nilai yang diharapkan
    return bs > 0 ? { bs, ro: RIGHT_OFFSET } : null;
  }

  /* ----------------------------- internal ----------------------------- */

  private addMain(type: ChartType): any {
    const [def, opts] = mainDef(type, this.candle);
    const s = this.chart.addSeries(def, opts);
    s.applyOptions({ priceFormat: this.priceFormat(), priceLineStyle: LineStyle.Dotted, priceLineWidth: 1 });
    return s;
  }

  /** en = format harga bawaan LWC; id = formatter sendiri (koma desimal). Pembaca this.dec langsung supaya ikut ganti pasar. */
  private priceFormat(): any {
    return getNumFmt() === 'id'
      ? { type: 'custom', minMove: this.tick, formatter: (p: number) => fmtPx(p, this.dec) }
      : { type: 'price', precision: this.dec, minMove: this.tick };
  }

  private applyPriceFormat(): void {
    this.main.applyOptions({ priceFormat: this.priceFormat() });
  }

  private mainData(): any[] {
    const t = this.type;
    if (t === 'line' || t === 'area' || t === 'baseline') return this.data.map(c => ({ time: toT(c.time), value: c.close }));
    if (t === 'ha') {
      this.ha = [];
      haFrom(this.data, this.ha, 0);
      return this.ha.map((c, i) => this.tint(ohlc(c), this.ha[i - 1]?.close));
    }
    return this.data.map((c, i) => this.tint(ohlc(c), this.data[i - 1]?.close));
  }

  private barAt(i: number): any {
    const t = this.type;
    const c = this.data[i];
    if (t === 'line' || t === 'area' || t === 'baseline') return { time: toT(c.time), value: c.close };
    if (t === 'ha') return this.tint(ohlc(this.ha[i]), this.ha[i - 1]?.close);
    return this.tint(ohlc(c), this.data[i - 1]?.close);
  }

  /** Harga yang bisa ditempeli magnet pada bar i, sesuai tipe chart yang tampil: garis/area/baseline = close, Heikin Ashi = OHLC HA, lainnya = OHLC asli. */
  private snapAt(i: number): number[] | null {
    const c = this.data[i];
    if (!c) return null;
    const t = this.type;
    if (t === 'line' || t === 'area' || t === 'baseline') return [c.close];
    const b = t === 'ha' ? this.ha[i] : c;
    return b ? [b.open, b.high, b.low, b.close] : null;
  }

  private updateBaseline(): void {
    if (this.type !== 'baseline' || !this.data.length) return;
    const tail = this.data.slice(-500);
    let lo = Infinity;
    let hi = -Infinity;
    for (const c of tail) {
      if (c.close < lo) lo = c.close;
      if (c.close > hi) hi = c.close;
    }
    this.baseVal = (lo + hi) / 2;
    this.main.applyOptions({ baseValue: { type: 'price', price: this.baseVal } });
  }

  /** Teks tanggal/jam bar (sama dengan label crosshair). */
  timeLabel(ms: number): string {
    return this.crossFmt(toT(ms));
  }

  indexOfTime(ms: number): number {
    const d = this.data;
    let lo = 0;
    let hi = d.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const t = d[mid].time;
      // LWC memakai detik: bandingkan pada resolusi detik
      const a = Math.floor(t / 1000);
      const b = Math.floor(ms / 1000);
      if (a === b) return mid;
      if (a < b) lo = mid + 1;
      else hi = mid - 1;
    }
    return -1;
  }

  private showBar(i: number): void {
    const c = this.data[i];
    const { ohlc: o, vol } = this.lg;
    this.lg.ind.innerHTML = c ? this.ind.legend(i, this.dec) : '';
    if (!c) {
      o.textContent = '';
      vol.textContent = '';
      return;
    }
    const p = i > 0 ? this.data[i - 1] : null;
    const col = c.close >= c.open ? this.candle.bUp : this.candle.bDn;
    const d = (v: number) => fmtNum(v, this.dec);
    const base = p ? p.close : c.open;
    const chg = c.close - base;
    const pct = base ? (chg / base) * 100 : 0;
    const b = (v: string) => `<b style="color:${col}">${v}</b>`;
    const pair = (k: string, v: string) => `<span class="p"><i>${k}</i>${b(v)}</span>`;
    o.innerHTML =
      pair('O', d(c.open)) + pair('H', d(c.high)) + pair('L', d(c.low)) + pair('C', d(c.close)) +
      `<span class="p">${b(`${chg >= 0 ? '+' : ''}${d(chg)} (${fmtPct(pct)})`)}</span>`;
    vol.innerHTML = `<i>Vol</i>${b(fmtCompact(c.volume))}`;
  }

  private fmt(o: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
    const loc = getNumFmt() === 'id' ? 'id-ID' : 'en-GB';
    const key = JSON.stringify(o) + this.tz + loc;
    let f = this.fmts.get(key);
    if (!f) {
      f = new Intl.DateTimeFormat(loc, { ...o, timeZone: this.tz === 'utc' ? 'UTC' : undefined });
      this.fmts.set(key, f);
    }
    return f;
  }

  /** Jam:menit (24 jam) dengan titik dua di semua locale (id-ID bawaan memakai titik). */
  private hm(d: Date): string {
    const parts = this.fmt({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d);
    const g = (t: string) => parts.find(x => x.type === t)?.value ?? '';
    return `${g('hour')}:${g('minute')}`;
  }

  private tickFmt(time: Time, type: TickMarkType): string {
    const d = new Date((time as number) * 1000);
    switch (type) {
      case TickMarkType.Year:
        return this.fmt({ year: 'numeric' }).format(d);
      case TickMarkType.Month:
        return this.fmt({ month: 'short' }).format(d);
      case TickMarkType.DayOfMonth:
        return this.fmt({ day: 'numeric' }).format(d);
      default:
        return this.hm(d);
    }
  }

  private crossFmt(time: Time): string {
    const d = new Date((time as number) * 1000);
    const parts = this.fmt({ weekday: 'short', day: '2-digit', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d);
    const g = (t: string) => parts.find(x => x.type === t)?.value ?? '';
    const date = `${g('weekday')} ${g('day')} ${g('month')} '${g('year')}`;
    return this.tf && this.tf.ms >= 864e5 ? date : `${date}  ${g('hour')}:${g('minute')}`;
  }
}
