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
  createSeriesMarkers,
  createTextWatermark,
} from 'lightweight-charts';
import type { IChartApi, ISeriesApi, ISeriesPrimitive, Logical, Time, UTCTimestamp } from 'lightweight-charts';
import type { IndCfg, IndKey } from './indicators';
import { DrawStore } from './draw';
import { DrawLayer } from './drawview';
import { Indicators } from './indview';
import { PREF_DEF } from './chartset';
import type { Prefs } from './chartset';
import { AXIS_FS, LastBar } from './lastbar';
import { MIN_VISIBLE, NEAR_EDGE, lowerBound } from './ranges';
import { nextStart } from './tf';
import type { Candle, ChartType, Market, ScaleMode, TF } from './types';
import { EX_NAME, keyOf, nameOf } from './types';
import { dateLocale, decimalsOf, fmtCompact, fmtNum, fmtPct, fmtPx, getNumFmt } from './util';

export type ThemeName = 'dark' | 'light';

export const THEMES = {
  // Grid gelap bawaan sangat tipis (acuan HP Leo: grid tak terlihat/sangat
  // tipis, docs/ui-spec-hp-acuan.md): #161616 lama terukur 8.783 piksel
  // nilai 22 di pane HP dan jelas terlihat. Warna grid custom pengguna
  // (prefs.gridC/gridHC) dan sakelar grid tetap menang atas bawaan ini.
  dark: { bg: '#000000', top: '#000000', mut: '#8A8A8A', grid: '#0A0A0A', border: '#262626' },
  light: { bg: '#FFFFFF', top: '#FFFFFF', mut: '#787B86', grid: '#F0F3FA', border: '#E0E3EB' },
} as const;

export const UP = '#089981';
export const DN = '#F23645';
const ACC = '#2962FF';
/* Spacing bawaan rapat ala acuan HP (docs/ui-spec-hp-acuan.md, keputusan Leo
   2026-12-26): 6px/bar + 3 bar kosong kanan (sebelumnya 8 + pref right10 =
   ±82px kosong). Hanya zoom AWAL/reset: barSpacing tidak tersimpan, pan/zoom
   pengguna selama sesi tidak direset kecuali ganti simbol/TF seperti sebelumnya. */
const SPACING = 6;
const RIGHT_OFFSET = 3;
/** Batas zoom-out biasa (px/bar); showFrom() menurunkannya sementara bila rentang yang diminta lebih rapat. */
const MIN_SPACING = 0.3;

export interface ChartOpts {
  theme: ThemeName;
  tz: 'local' | 'utc';
  type: ChartType;
  vol: boolean;
  grid: boolean;
  scale: ScaleMode;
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
    case 'step':
      return [LineSeries, { color: ACC, lineWidth: 2, lineType: 1 }];
    case 'markers':
      return [LineSeries, { color: ACC, lineWidth: 2, pointMarkersVisible: true, pointMarkersRadius: 3 }];
    case 'volcandles':
      return [CandlestickSeries, { ...candleOpts(type, k), borderVisible: true }];
    case 'hlcarea':
      return [LineSeries, { color: ACC, lineWidth: 2 }];
    case 'highlow':
      // Seri utama tak terlihat (close): label/garis harga terakhir tetap di close; batang high-low digambar seri pendamping.
      return [LineSeries, { color: ACC, lineWidth: 2, lineVisible: false, pointMarkersVisible: false, crosshairMarkerVisible: false }];
    case 'columns':
      return [HistogramSeries, { priceLineVisible: false }];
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

/** Pita high-low untuk tipe HLC area: poligon antara high dan low tiap bar (di bawah garis close). */
class HlcBand implements ISeriesPrimitive<Time> {
  private p: any = null;
  private view = { zOrder: () => 'bottom' as const, renderer: () => ({ draw: (t: any) => t.useBitmapCoordinateSpace((sc: any) => this.draw(sc)) }) };
  constructor(private bars: () => Candle[]) {}
  attached(p: any): void { this.p = p; }
  detached(): void { this.p = null; }
  paneViews() { return [this.view]; }
  private draw(sc: any): void {
    if (!this.p) return;
    const data = this.bars();
    const ts = this.p.chart.timeScale();
    const r = ts.getVisibleLogicalRange();
    if (!r || !data.length) return;
    const ctx: CanvasRenderingContext2D = sc.context;
    const from = Math.max(0, Math.floor(r.from) - 1);
    const to = Math.min(data.length - 1, Math.ceil(r.to) + 1);
    const pt = (i: number, v: number): [number, number] | null => {
      const x = ts.logicalToCoordinate(i as Logical);
      const y = this.p.series.priceToCoordinate(v);
      return x === null || y === null ? null : [x * sc.horizontalPixelRatio, y * sc.verticalPixelRatio];
    };
    ctx.save();
    ctx.beginPath();
    let started = false;
    for (let i = from; i <= to; i++) { const q = pt(i, data[i].high); if (!q) continue; if (!started) { ctx.moveTo(q[0], q[1]); started = true; } else ctx.lineTo(q[0], q[1]); }
    for (let i = to; i >= from; i--) { const q = pt(i, data[i].low); if (q) ctx.lineTo(q[0], q[1]); }
    ctx.closePath();
    ctx.fillStyle = 'rgba(41,98,255,0.16)';
    ctx.fill();
    ctx.restore();
  }
}

export class ChartView {
  readonly chart: IChartApi;
  main: any;
  /** Seri pendamping tipe hlcarea (high/low untuk autoskala) & highlow (batang high-low). */
  private extra: any[] = [];
  private band = new HlcBand(() => this.data);
  private markers: { setMarkers(m: any[]): void } | null = null;
  private prevLine: any = null;
  private prevKey = '';
  private scaleMode: ScaleMode = 'auto';
  private volOn = true;
  private recording = false;
  private holdRange: [number, number] | null = null;
  private lockPerBar: number | null = null;
  private navEl: HTMLElement | null = null;
  private paneEl: HTMLElement | null = null;
  private panesFolded = false;
  readonly vol: ISeriesApi<'Histogram'>;
  data: Candle[] = [];
  private readonly ind: Indicators;
  private lastInd: IndCfg | null = null;
  /** Tombol mata/pengaturan/hapus/more di legend indikator. */
  onIndAction: ((key: IndKey, act: 'eye' | 'gear' | 'trash' | 'more') => void) | null = null;
  private readonly el: HTMLElement;
  readonly drawStore = new DrawStore();
  /** TF + simbol milik `data` yang sedang tampil: gambar memakai ini supaya tidak meleset saat data baru belum tiba. */
  private dataTf: TF | null = null;
  private dataKey = '';
  readonly drawLayer = new DrawLayer(this.drawStore, { bars: () => this.data, tf: () => this.dataTf, key: () => this.dataKey, dec: () => this.dec, tick: () => this.tick, snapVals: i => this.snapAt(i), theme: () => this.theme });
  /** Hitung mundur tutup bar (label sumbu kedua di bawah harga terakhir). */
  readonly lastBar = new LastBar({
    price: () => this.lastPrice(),
    color: () => ACC,
    remain: () => {
      if (!this.data.length || !this.dataTf) return null;
      const t = this.data[this.data.length - 1].time;
      const end = nextStart(t, this.dataTf);
      // replay: hitung mundur mengikuti candle yang sedang terbentuk
      if (this.replaying) return this.replayLeft === null ? null : (end - t) * this.replayLeft;
      return end - Date.now();
    },
    on: () => this.cdOn,
    priceText: () => { const pr = this.lastPrice(); return pr === null ? '' : fmtPx(pr, this.dec); },
  });
  private cdOn: boolean;
  /** Bar Replay aktif: hitung mundur jam asli tidak berlaku. */
  replaying = false;
  /** Replay: bagian bar yang belum terbentuk (1..0); null = tidak ada bar berjalan. */
  replayLeft: number | null = null;
  private baseVal = 0;
  private paperLine: any = null;
  /** Garis harga masuk posisi paper (tab Trading); null = sembunyikan. */
  setPaperLine(price: number | null): void {
    try {
      if (this.paperLine) { this.main.removePriceLine(this.paperLine); this.paperLine = null; }
      if (price && price > 0) this.paperLine = this.main.createPriceLine({ price, color: '#2962FF', lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: 'Paper' });
    } catch { this.paperLine = null; }
  }
  type: ChartType;
  private candle: CandleColors;
  /** Lebar minimum sumbu harga (px): laptop 70 (spec Pravex 68-72), HP 0 =
   *  otomatis mengikuti label (BTC fs11 terukur 60). Diatur main.ts per layout. */
  private axisMin = 0;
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
  /** true selama crosshair inspeksi sentuh aktif (crossAt..crossClear). */
  private inspecting = false;
  private atEnd = true;
  private tzName = '';
  private fmts = new Map<string, Intl.DateTimeFormat>();
  private lg: { dot: HTMLElement; logo: HTMLElement; title: HTMLElement; ohlc: HTMLElement; vol: HTMLElement; ind: HTMLElement };

  constructor(el: HTMLElement, legendEl: HTMLElement, o: ChartOpts) {
    this.type = o.type;
    this.candle = o.candle;
    this.cdOn = o.cd;
    this.volOn = o.vol;
    this.theme = o.theme;
    this.tz = o.tz;
    const t = THEMES[o.theme];
    const cross = { color: '#758696', width: 1 as const, style: LineStyle.LargeDashed, labelBackgroundColor: '#363A45' };

    this.chart = createChart(el, {
      autoSize: true,
      layout: { background: background(t), textColor: t.mut, fontSize: AXIS_FS, attributionLogo: false /* atribusi lisensi Lightweight Charts tetap di Tentang (main.ts) */, panes: { separatorColor: t.border } },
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
    this.lastInd = o.ind;
    this.ind.build(o.ind);
    this.ind.attach(this.main);
    this.main.attachPrimitive(this.drawLayer);
    this.main.attachPrimitive(this.lastBar);
    if (o.type === 'hlcarea') this.main.attachPrimitive(this.band);
    new ResizeObserver(() => this.layout()).observe(el);

    // Legenda (kiri atas, seperti TradingView)
    const mkEl = (cls: string) => {
      const d = document.createElement('div');
      d.className = cls;
      legendEl.append(d);
      return d;
    };
    const title = mkEl('lg-title');
    const logo = document.createElement('span');
    logo.className = 'lg-logo';
    logo.textContent = 'A';
    title.append(logo);
    const dot = document.createElement('span');
    dot.className = 'dot loading';
    title.append(dot);
    const tt = document.createElement('span');
    title.append(tt);
    this.lg = { dot, logo, title: tt, ohlc: mkEl('lg-ohlc'), vol: mkEl('lg-vol'), ind: mkEl('lg-ind') };
    this.lg.vol.style.display = o.vol ? '' : 'none';
    this.lg.ind.addEventListener('click', e => {
      const b = (e.target as HTMLElement).closest?.('button[data-ind-act]') as HTMLElement | null;
      if (b && this.onIndAction) this.onIndAction(b.dataset.indKey as IndKey, b.dataset.indAct as 'eye' | 'gear' | 'trash' | 'more');
    });

    this.buildOverlays(el);
    el.addEventListener('pointerleave', e => {
      if (e.pointerType === 'mouse' && !this.inspecting) {
        this.chart.clearCrosshairPosition();
        this.showBar(this.data.length - 1);
      }
    });
    this.chart.subscribeCrosshairMove(p => {
      // Event programatik LWC (data/resize, crosshair di tepi kiri) tidak
      // punya sourceEvent: jangan timpa legend bar terakhir dengan bar
      // pertama yang terlihat. Hover/ sentuh asli selalu punya sourceEvent;
      // crosshair inspeksi sentuh lewat crossAt() yang memanggil showBar.
      if (!p.sourceEvent) return;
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
      if (this.prefs.lockRatio) this.applyAutoscale();
      const w = this.chart.timeScale().width();
      if (w > 0) this.onVisible(w / (r.to - r.from + 1), r.to - (this.data.length - 1));
    });

    // Hitung mundur: repaint label sekali per detik (hanya bila nyala dan halaman terlihat)
    window.setInterval(() => {
      if (this.cdOn && !document.hidden) this.lastBar.refresh();
    }, 1000);
  }

  /** Tombol navigasi + lipat pane (pref Kanvas); DOM di atas chart, bukan bagian kanvas. */
  private buildOverlays(el: HTMLElement): void {
    const host = el.parentElement ?? el;
    const mk = (cls: string, label: string, title: string, fn: () => void) => {
      const b = document.createElement('button');
      b.className = cls;
      b.textContent = label;
      b.title = title;
      b.setAttribute('aria-label', title);
      b.onclick = fn;
      return b;
    };
    const zoom = (f: number) => {
      const ts = this.chart.timeScale();
      const cur = ts.options().barSpacing;
      ts.applyOptions({ barSpacing: Math.min(50, Math.max(0.3, cur * f)) });
    };
    this.navEl = document.createElement('div');
    this.navEl.className = 'apo-navbtns';
    this.navEl.append(
      mk('', '|◀', 'Ke bar paling awal', () => { const n = this.data.length; if (n) this.chart.timeScale().setVisibleLogicalRange({ from: -0.5, to: Math.min(n - 1, 60) }); }),
      mk('', '−', 'Perkecil', () => zoom(1 / 1.3)),
      mk('', '+', 'Perbesar', () => zoom(1.3)),
      mk('', '▶|', 'Ke bar terakhir', () => this.scrollToEnd()),
    );
    this.paneEl = document.createElement('div');
    this.paneEl.className = 'apo-panebtns';
    this.paneEl.append(mk('', 'Pane', 'Lipat/buka pane indikator', () => {
      this.panesFolded = !this.panesFolded;
      this.chart.panes().forEach((pn, i) => pn.setStretchFactor(i === 0 ? 4 : this.panesFolded ? 0.01 : 1));
      this.layout();
    }));
    host.append(this.navEl, this.paneEl);
    this.syncOverlays();
  }

  private syncOverlays(): void {
    if (this.navEl) this.navEl.style.display = this.prefs.navBtns ? '' : 'none';
    if (this.paneEl) this.paneEl.style.display = this.prefs.paneBtns && this.chart.panes().length > 1 ? '' : 'none';
  }

  /** Id skala harga aktif menurut pref penempatan. */
  private psId(): 'left' | 'right' {
    return this.prefs.scaleSide === 1 ? 'left' : 'right';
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

  /* Pil harga terakhir + hitung mundur biru aktif seperti acuan HP
     (docs/ui-spec-hp-acuan.md: "pill biru aktif, putih/abu level"; keputusan
     Leo 2026-12-26) untuk semua tipe chart/tema. Pil lain tidak berubah:
     tag gambar putih/abu, prev-close abu, indikator warna serinya sendiri.
     Arah naik/turun tetap terbaca dari candle-nya, bukan dari pil. */
  private syncLast(): void {
    this.main.applyOptions({ priceLineColor: ACC });
    if (this.type === 'highlow') this.main.applyOptions({ color: this.dirColor() });
  }

  /** Harga label terakhir yang dipakai LWC: close bar terakhir (Heikin Ashi = close HA). */
  private lastPrice(): number | null {
    const i = this.data.length - 1;
    if (i < 0) return null;
    return this.type === 'ha' ? (this.ha[i] ? this.ha[i].close : null) : this.data[i].close;
  }

  /** Warna arah bar terakhir (seri highlow saja; pil harga selalu biru, lihat syncLast). */
  private dirColor(): string {
    const i = this.data.length - 1;
    const k = this.candle;
    if (i < 0) return k.bUp;
    const t = this.type;
    if (t === 'line' || t === 'area' || t === 'step' || t === 'markers' || t === 'hlcarea') return ACC;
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
    this.chart.priceScale(this.psId()).applyOptions({ autoScale: true });
    this.tf = tf;
    this.tick = m.tick;
    this.dec = this.prefs.prec ? this.prefs.prec - 1 : decimalsOf(m.tick);
    this.applyPriceFormat();
    this.chart.timeScale().applyOptions({ timeVisible: tf.ms < 864e5 });
    this.applyTitle();
    this.applyMark();
    // visibilitas indikator per TF: bangun ulang pane sesuai TF baru
    if (this.lastInd) {
      this.ind.build(this.lastInd, tf.id);
      if (this.data.length) this.ind.setData(this.data);
    }
  }

  /** Judul baris status menurut pref judul/interval/bursa. */
  private applyTitle(): void {
    if (!this.market || !this.tf) return;
    const m = this.market;
    const desc = m.type === 'perp' ? `${m.base} / ${m.quote === 'USDT' ? 'TetherUS' : m.quote} PERPETUAL CONTRACT` : `${m.base} / ${m.quote}`;
    const parts = [nameOf(m), desc];
    if (this.prefs.stInterval) parts.push(this.tf.id);
    if (this.prefs.stEx) parts.push(EX_NAME[m.ex]);
    this.lg.title.textContent = ' ' + parts.join(' · ');
    this.main.applyOptions({ title: this.prefs.scaleName ? nameOf(this.market) : '' });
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
    this.syncMainData();
    this.vol.setData(cs.map(x => volBar(x, this.candle)));
    this.ind.setData(cs);
    this.updateBaseline();
    this.syncLast();
    // Label crosshair basi: LWC menyisakan pil tanggal/harga dari posisi
    // crosshair lama sesudah setData (terlihat sejak boot di kiri bawah,
    // menimpa label sumbu). Bersihkan kecuali inspeksi sentuh sedang aktif.
    if (!this.inspecting) this.chart.clearCrosshairPosition();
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
    this.extra.forEach((x, j) => x.update(this.extraBarAt(j, i)));
    if (i === this.data.length - 1) {
      this.updatePrevDay();
      const prev = this.data[i - 1];
      if ((this.prefs.dayMark || this.prefs.weekMark) && prev && Math.floor(prev.time / 864e5) !== Math.floor(c.time / 864e5)) this.updateDayMarks();
    }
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
    this.syncMainData();
    this.vol.setData(this.data.map(c => volBar(c, k)));
    this.syncLast();
    this.lastBar.refresh();
    this.showBar(this.data.length - 1);
  }

  setPrefs(p: Prefs): void {
    const sideChanged = p.scaleSide !== this.prefs.scaleSide;
    const lockWas = this.prefs.lockRatio;
    this.prefs = p;
    const t = THEMES[this.theme];
    // warna gelap bawaan (applyLook) jangan menimpa tema terang; setelan tersimpan tidak diubah
    if (this.theme === 'light') p = { ...p, bg: p.bg === '#0F0F0F' ? '' : p.bg, text: p.text === '#B8B8B8' ? '' : p.text };
    const bg = !p.grad ? { type: ColorType.Solid as const, color: p.bg || t.bg } : p.bg ? { type: ColorType.VerticalGradient as const, topColor: t.top, bottomColor: p.bg } : background(t);
    const line = { color: p.cross || '#758696', style: p.crossStyle as LineStyle, labelVisible: p.crossLbl };
    const scaleOpts = (side: 0 | 1) => ({
      scaleMargins: { top: p.top / 100, bottom: p.bottom / 100 },
      alignLabels: p.align,
      borderColor: p.line || t.border,
      invertScale: p.invert,
      visible: p.priceLbl && p.scaleSide === side,
      // minimumWidth hanya lantai: label/fs pengguna yang lebih lebar tetap menang.
      minimumWidth: this.axisMin,
    });
    this.chart.applyOptions({
      layout: { background: bg, textColor: p.text || t.mut, fontSize: p.fs || AXIS_FS, panes: { separatorColor: p.sep || t.border } },
      grid: { vertLines: { color: p.gridC || t.grid }, horzLines: { color: p.gridHC || t.grid } },
      crosshair: { mode: this.recording ? CrosshairMode.Hidden : p.crossSnap ? CrosshairMode.Magnet : CrosshairMode.Normal, vertLine: line, horzLine: line },
      rightPriceScale: scaleOpts(0),
      leftPriceScale: scaleOpts(1),
      timeScale: { rightOffset: p.right, borderColor: p.line || t.border, visible: p.timeLbl, secondsVisible: p.timeFmt === 1 },
    });
    if (sideChanged) this.rebuildMain();
    this.applyScaleMode();
    if (this.market) {
      this.dec = p.prec ? p.prec - 1 : decimalsOf(this.market.tick);
      this.applyPriceFormat();
    }
    this.lastBar.fs = p.fs || AXIS_FS;
    if (p.lockRatio && !lockWas) this.captureLock();
    if (!p.lockRatio) this.lockPerBar = null;
    this.applyAutoscale();
    this.styleMain();
    this.syncMainData();
    this.applyTitle();
    const lg = this.lg.title.parentElement!;
    lg.style.display = p.title || p.stLogo ? '' : 'none';
    this.lg.logo.style.display = p.stLogo ? '' : 'none';
    this.lg.title.style.display = p.title ? '' : 'none';
    this.lg.ohlc.style.display = p.ohlc || p.stChg ? '' : 'none';
    this.lg.ohlc.parentElement!.classList.toggle('lg-ohlc-on', !!(p.ohlc || p.stChg));
    // Vol legend berdiri sendiri: pref lgVol saja yang mengatur, bukan pane
    // volume (volOn) -- dulu pane mati = angka Vol legend ikut hilang.
    this.lg.vol.style.display = p.lgVol ? '' : 'none';
    this.lg.vol.parentElement!.classList.toggle('lg-vol-on', !!p.lgVol);
    this.lg.ind.style.display = p.indv ? '' : 'none';
    this.lg.dot.style.display = p.stDot ? '' : 'none';
    // Warna teks baris status: var untuk strata HP (!important), inline untuk laptop.
    lg.parentElement!.style.setProperty('--lg-text', p.lgText || '');
    this.lg.ind.style.color = p.lgText || '';
    lg.parentElement!.style.background = p.lgBg ? `rgba(0,0,0,${p.lgBg / 40})` : '';
    this.applyMark();
    this.syncOverlays();
    this.showBar(this.data.length - 1);
    this.lastBar.refresh();
  }

  /** Tangkap rasio harga-per-bar saat kunci rasio dinyalakan. */
  private captureLock(): void {
    const r = this.chart.timeScale().getVisibleLogicalRange();
    const h = this.chart.paneSize(0).height;
    const top = this.main.coordinateToPrice(0);
    const bot = this.main.coordinateToPrice(h);
    if (r && top !== null && bot !== null && r.to > r.from) this.lockPerBar = Math.abs(top - bot) / (r.to - r.from);
  }

  /** Provider autoskala: kamera replay (holdPrice) menang atas kunci rasio. */
  private applyAutoscale(): void {
    const hold = this.holdRange;
    const lock = this.prefs.lockRatio ? this.lockPerBar : null;
    const provider = hold
      ? () => ({ priceRange: { minValue: hold[0], maxValue: hold[1] } })
      : lock
        ? (orig: () => any) => {
            const r = this.chart.timeScale().getVisibleLogicalRange();
            const mid = this.main.coordinateToPrice(this.chart.paneSize(0).height / 2);
            if (!r || mid === null) return orig();
            const half = (lock * Math.max(1, r.to - r.from)) / 2;
            return { priceRange: { minValue: mid - half, maxValue: mid + half } };
          }
        : (orig: () => unknown) => orig();
    this.main.applyOptions({ autoscaleInfoProvider: provider });
    for (const x of this.extra) x.applyOptions({ autoscaleInfoProvider: provider });
  }

  private effCandle(): CandleColors {
    const k = this.candle;
    if (this.theme !== 'dark') return k;
    const fix = (c: string) => (c === '#131722' || c === '#000000' ? '#FFFFFF' : c);
    return { ...k, bUp: fix(k.bUp), wUp: fix(k.wUp) };
  }
  private styleMain(): void {
    const p = this.prefs;
    this.main.applyOptions({ lastValueVisible: p.lastLbl, priceLineVisible: p.lastLine, priceLineStyle: LineStyle.Dashed, priceLineWidth: 1 });
    if (this.type === 'highlow' && this.extra[0]) {
      this.extra[0].applyOptions({ ...candleOpts('candles', this.effCandle()), upColor: 'rgba(0,0,0,0)', downColor: 'rgba(0,0,0,0)', borderVisible: false, wickVisible: p.wick });
    }
    if (this.type !== 'candles' && this.type !== 'ha' && this.type !== 'hollow' && this.type !== 'volcandles') return;
    this.main.applyOptions({ ...candleOpts(this.type, this.effCandle()), ...(p.body ? {} : { upColor: 'rgba(0,0,0,0)', downColor: 'rgba(0,0,0,0)' }), borderVisible: p.border, wickVisible: p.wick });
  }

  /** Warnai per bar: close sebelumnya (pref prev) dan/atau ketebalan visual volume (volcandles). */
  private tint(bar: any, prevClose: number | undefined, i = -1): any {
    const t = this.type;
    const k = this.effCandle();
    if (t === 'volcandles') {
      const c = this.data[i];
      if (!c) return bar;
      const up = c.close >= (this.prefs.prev && prevClose !== undefined ? prevClose : c.open);
      // volume relatif terhadap median 50 bar terakhir: makin besar, makin pekat badan/sumbu
      const vols = this.data.slice(Math.max(0, i - 49), i + 1).map(x => x.volume).sort((a, b) => a - b);
      const med = vols[Math.floor(vols.length / 2)] || 1;
      const rel = med > 0 ? c.volume / med : 1;
      const a = 0.15 + 0.85 * Math.min(1, Math.sqrt(rel / 2.5));
      return {
        ...bar,
        color: !this.prefs.body ? 'rgba(0,0,0,0)' : alpha(up ? k.up : k.dn, a),
        borderColor: alpha(up ? k.bUp : k.bDn, Math.min(1, a + 0.15)),
        wickColor: alpha(up ? k.wUp : k.wDn, Math.min(1, a + 0.15)),
      };
    }
    if (!this.prefs.prev || prevClose === undefined || !(t === 'candles' || t === 'ha' || t === 'bars')) return bar;
    const up = bar.close >= prevClose;
    if (t === 'bars') return { ...bar, color: up ? k.bUp : k.bDn };
    return { ...bar, color: !this.prefs.body ? 'rgba(0,0,0,0)' : up ? k.up : k.dn, borderColor: up ? k.bUp : k.bDn, wickColor: up ? k.wUp : k.wDn };
  }

  private applyMark(): void {
    this.mark?.detach();
    this.mark = this.prefs.mark && this.market
      ? createTextWatermark(this.chart.panes()[0], { lines: [{ text: nameOf(this.market) + (this.prefs.markTf && this.tf ? ' ' + this.tf.id : ''), color: 'rgba(120,123,134,0.18)', fontSize: 34 }] })
      : null;
  }

  get element(): HTMLElement {
    return this.el;
  }

  /** Kunci rentang skala harga (kamera replay); null = kembali ke autoskala biasa. */
  holdPrice(lo: number | null, hi: number | null): void {
    this.holdRange = lo === null || hi === null ? null : [lo, hi];
    this.applyAutoscale();
    if (lo !== null) this.chart.priceScale(this.psId()).applyOptions({ autoScale: true });
  }

  /** Mode rekam: crosshair dan label pane indikator disembunyikan. */
  setRecording(on: boolean): void {
    this.recording = on;
    this.chart.applyOptions({ crosshair: { mode: on ? CrosshairMode.Hidden : this.prefs.crossSnap ? CrosshairMode.Magnet : CrosshairMode.Normal } });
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
    this.rebuildMain();
  }

  /** Buat ulang seri utama + pendamping (ganti tipe / pindah sisi skala), pasang lagi primitif & data. */
  private rebuildMain(): void {
    this.chart.removeSeries(this.main);
    for (const x of this.extra) this.chart.removeSeries(x);
    this.extra = [];
    this.prevLine = null;
    this.prevKey = '';
    this.main = this.addMain(this.type);
    this.ha = [];
    this.syncMainData();
    this.ind.attach(this.main);
    this.main.attachPrimitive(this.drawLayer);
    this.main.attachPrimitive(this.lastBar);
    if (this.type === 'hlcarea') this.main.attachPrimitive(this.band);
    this.styleMain();
    this.applyAutoscale();
    this.applyTitle();
    this.updateBaseline();
    this.syncLast();
  }

  setIndicators(cfg: IndCfg): void {
    this.lastInd = cfg;
    this.ind.build(cfg, this.tf?.id ?? '');
    this.ind.setData(this.data);
    this.showBar(this.data.length - 1);
    this.syncOverlays();
    this.layout();
  }

  /** --sub = tinggi di bawah pane harga; dipakai CSS agar tombol skala tidak menutupi pane indikator. */
  private layout(): void {
    setTimeout(() => this.el.parentElement?.style.setProperty('--sub', `${this.el.clientHeight - this.chart.paneSize(0).height}px`), 80);
  }

  setScale(s: ScaleMode): void {
    this.scaleMode = s;
    this.applyScaleMode();
    this.chart.priceScale(this.psId()).applyOptions({ autoScale: true });
  }

  private applyScaleMode(): void {
    const s = this.scaleMode;
    const mode = s === 'log' ? PriceScaleMode.Logarithmic : s === 'pct' ? PriceScaleMode.Percentage : s === 'idx' ? PriceScaleMode.IndexedTo100 : PriceScaleMode.Normal;
    this.chart.priceScale(this.psId()).applyOptions({ mode });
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
    return this.chart.priceScale(this.psId()).width();
  }

  /** Lantai lebar sumbu per layout (laptop 70 spec Pravex 68-72; HP 0 otomatis
   *  = 60 terukur label BTC fs11). Bukan pref pengguna: fs/label lebih lebar
   *  tetap melebarkan sumbu di atas lantai ini. */
  setAxisMin(px: number): void {
    this.axisMin = px;
    this.chart.priceScale('right').applyOptions({ minimumWidth: px });
    this.chart.priceScale('left').applyOptions({ minimumWidth: px });
  }

  setGrid(on: boolean): void {
    const t = THEMES[this.theme];
    this.chart.applyOptions({ grid: { vertLines: { visible: on && this.prefs.gridV }, horzLines: { visible: on && this.prefs.gridH } } });
  }

  setVolume(on: boolean): void {
    this.volOn = on;
    this.vol.applyOptions({ visible: on });
    this.lg.vol.style.display = on && this.prefs.lgVol ? '' : 'none';
  }

  setTzName(name: string): void {
    this.tzName = name || '';
    this.fmts.clear();
    this.setTz(this.tz);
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
    return this.chart.priceScale(this.psId()).options().autoScale;
  }

  scrollToEnd(): void {
    this.chart.timeScale().scrollToRealTime();
  }

  /** Crosshair inspeksi sentuh (tekan-tahan HP): garis vertikal menempel ke bar terdekat
   *  dari tSec, garis horizontal + pil harga persis di harga jari; legend OHLC ikut bar itu
   *  seketika (tanpa jeda). Di luar data dijepit ke bar pertama/terakhir. */
  crossAt(tSec: number, price: number): void {
    const n = this.data.length;
    if (!n || !isFinite(price)) return;
    let i = this.indexOfTime(tSec * 1000);
    if (i < 0) {
      // waktu kontinu di antara bar: ambil bar terdekat (bukan loncat ke bar terakhir)
      i = tSec * 1000 <= this.data[0].time ? 0 : n - 1;
      if (i === n - 1 && tSec * 1000 < this.data[n - 1].time) {
        let lo = 0, hi = n - 1;
        while (lo < hi) { const mid = (lo + hi) >> 1; if (this.data[mid].time < tSec * 1000) lo = mid + 1; else hi = mid; }
        i = lo > 0 && Math.abs(this.data[lo - 1].time - tSec * 1000) < Math.abs(this.data[lo].time - tSec * 1000) ? lo - 1 : lo;
      }
    }
    this.inspecting = true;
    this.chart.setCrosshairPosition(price, toT(this.data[i].time), this.main);
    this.showBar(i);
  }

  /** Lepas crosshair inspeksi: legend kembali ke bar terakhir. */
  crossClear(): void {
    this.inspecting = false;
    this.chart.clearCrosshairPosition();
    this.showBar(this.data.length - 1);
  }

  /** Pan vertikal sentuh: geser rentang harga mengikuti jari (konten ikut jari 1:1),
   *  autoskala mati seperti seret sumbu harga. Mengembalikan penggeser dari titik awal:
   *  move(dyPx) dengan dy total dari awal gestur. Mode log = geser multiplikatif. */
  beginPricePan(): ((dyPx: number) => void) | null {
    const ps = this.chart.priceScale(this.psId());
    const r = ps.getVisibleRange();
    const p0 = this.main.coordinateToPrice(0);
    const p1 = this.main.coordinateToPrice(100);
    if (!r || p0 === null || p1 === null || !(r.to > r.from)) return null;
    const log = this.scaleMode === 'log' && p0 > 0 && p1 > 0;
    const perPx = (p0 - p1) / 100; // harga per px (turun = harga mengecil)
    const ratioPerPx = log ? Math.pow(p0 / p1, 1 / 100) : 1;
    let started = false;
    return (dyPx: number) => {
      if (!started) { started = true; ps.applyOptions({ autoScale: false }); }
      if (log) {
        const f = Math.pow(ratioPerPx, dyPx);
        ps.setVisibleRange({ from: r.from * f, to: r.to * f });
      } else {
        const d = dyPx * perPx;
        ps.setVisibleRange({ from: r.from + d, to: r.to + d });
      }
    };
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
    this.chart.priceScale(this.psId()).applyOptions({ autoScale: true });
    this.quietUntil = performance.now() + 250;
    this.holdOlder = from < NEAR_EDGE; // ujung kiri sengaja (batas bar / riwayat habis): tidak memuat halaman lama sendiri
    ts.setVisibleLogicalRange({ from, to });
    // getVisibleLogicalRange() tepat setelah ini masih mengembalikan rentang LAMA (LWC memperbarui di frame berikut): kembalikan nilai yang diharapkan
    return bs > 0 ? { bs, ro: RIGHT_OFFSET } : null;
  }

  /* ----------------------------- internal ----------------------------- */

  private addMain(type: ChartType): any {
    const ps = this.psId();
    const quiet = { priceScaleId: ps, lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false };
    // Seri pendamping dibuat sebelum seri utama supaya garis close tetap di atas.
    if (type === 'hlcarea') {
      // Garis high/low transparan: hanya supaya autoskala mencakup pita high-low.
      this.extra = [0, 1].map(() => this.chart.addSeries(LineSeries, { ...quiet, color: 'rgba(0,0,0,0)', lineWidth: 1 }));
    } else if (type === 'highlow') {
      // Batang high-low = sumbu candle saja (badan/batas transparan, open=high close=low).
      this.extra = [this.chart.addSeries(CandlestickSeries, { ...quiet, ...candleOpts('candles', this.effCandle()), upColor: 'rgba(0,0,0,0)', downColor: 'rgba(0,0,0,0)', borderVisible: false, wickVisible: this.prefs.wick })];
    }
    const [def, opts] = mainDef(type, this.candle);
    const s = this.chart.addSeries(def, { ...opts, priceScaleId: ps });
    s.applyOptions({ priceFormat: this.priceFormat(), priceLineStyle: LineStyle.Dotted, priceLineWidth: 1 });
    this.markers = createSeriesMarkers(s, []);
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

  /** Pasang data seri utama + pendamping + garis penutupan hari sebelumnya + penanda hari/minggu. */
  private syncMainData(): void {
    this.main.setData(this.mainData());
    this.extra.forEach((x, j) => x.setData(this.data.map((_, i) => this.extraBarAt(j, i))));
    this.updatePrevDay();
    this.updateDayMarks();
  }

  private extraBarAt(j: number, i: number): any {
    const c = this.data[i];
    if (this.type === 'hlcarea') return { time: toT(c.time), value: j === 0 ? c.high : c.low };
    // highlow
    const up = c.close >= (this.prefs.prev && this.data[i - 1] ? this.data[i - 1].close : c.open);
    const k = this.candle;
    return { time: toT(c.time), open: c.high, high: c.high, low: c.low, close: c.low, color: 'rgba(0,0,0,0)', borderColor: 'rgba(0,0,0,0)', wickColor: up ? k.wUp : k.wDn };
  }

  /** Garis/label penutupan hari UTC sebelumnya (pref Skala). */
  private updatePrevDay(): void {
    const p = this.prefs;
    // tick tiap detik: jangan buat ulang garis kalau harga/pref tidak berubah
    const lastT = this.data.length ? this.data[this.data.length - 1].time : 0;
    const key = `${p.prevDayLine}|${p.prevDayLbl}|${Math.floor(lastT / 864e5)}|${this.data.length}`;
    if (key === this.prevKey && (this.prevLine || (!p.prevDayLine && !p.prevDayLbl))) return;
    this.prevKey = key;
    if (this.prevLine) {
      this.main.removePriceLine(this.prevLine);
      this.prevLine = null;
    }
    if ((!p.prevDayLine && !p.prevDayLbl) || !this.data.length) return;
    const last = this.data[this.data.length - 1];
    const dayStart = Math.floor(last.time / 864e5) * 864e5;
    let price: number | null = null;
    for (let i = this.data.length - 1; i >= 0; i--) {
      if (this.data[i].time < dayStart) { price = this.data[i].close; break; }
    }
    if (price === null && this.data.length > 1) price = this.data[this.data.length - 2].close; // TF >= 1D
    if (price === null) return;
    this.prevLine = this.main.createPriceLine({
      price,
      color: '#787B86',
      lineWidth: 1,
      lineStyle: LineStyle.Dashed,
      lineVisible: p.prevDayLine,
      axisLabelVisible: p.prevDayLbl,
      title: p.prevDayLbl ? 'Prev close' : '',
    });
  }

  /** Penanda pergantian hari / awal minggu UTC (tab Peristiwa). */
  private updateDayMarks(): void {
    if (!this.markers) return;
    const p = this.prefs;
    if ((!p.dayMark && !p.weekMark) || !this.dataTf || this.dataTf.ms >= 864e5) {
      this.markers.setMarkers([]);
      return;
    }
    const out: any[] = [];
    let prevDay = -1;
    for (const c of this.data) {
      const day = Math.floor(c.time / 864e5);
      if (day !== prevDay) {
        const dow = new Date(c.time).getUTCDay();
        if (p.dayMark) out.push({ time: toT(c.time), position: 'belowBar', shape: 'circle', color: '#787B86', size: 0.6 });
        if (p.weekMark && dow === 1) out.push({ time: toT(c.time), position: 'belowBar', shape: 'square', color: ACC, size: 0.8, text: 'Sen' });
        prevDay = day;
      }
    }
    this.markers.setMarkers(out.slice(-300));
  }

  private mainData(): any[] {
    const t = this.type;
    if (t === 'columns') return this.data.map(c => ({ time: toT(c.time), value: c.close, color: c.close >= c.open ? UP : DN }));
    if (t === 'line' || t === 'area' || t === 'baseline' || t === 'step' || t === 'markers' || t === 'hlcarea' || t === 'highlow') return this.data.map(c => ({ time: toT(c.time), value: c.close }));
    if (t === 'ha') {
      this.ha = [];
      haFrom(this.data, this.ha, 0);
      return this.ha.map((c, i) => this.tint(ohlc(c), this.ha[i - 1]?.close, i));
    }
    return this.data.map((c, i) => this.tint(ohlc(c), this.data[i - 1]?.close, i));
  }

  private barAt(i: number): any {
    const t = this.type;
    const c = this.data[i];
    if (t === 'columns') return { time: toT(c.time), value: c.close, color: c.close >= c.open ? UP : DN };
    if (t === 'line' || t === 'area' || t === 'baseline' || t === 'step' || t === 'markers' || t === 'hlcarea' || t === 'highlow') return { time: toT(c.time), value: c.close };
    if (t === 'ha') return this.tint(ohlc(this.ha[i]), this.ha[i - 1]?.close, i);
    return this.tint(ohlc(c), this.data[i - 1]?.close, i);
  }

  /** Harga yang bisa ditempeli magnet pada bar i, sesuai tipe chart yang tampil. */
  private snapAt(i: number): number[] | null {
    const c = this.data[i];
    if (!c) return null;
    const t = this.type;
    if (t === 'hlcarea') return [c.high, c.low, c.close];
    if (t === 'highlow') return [c.high, c.low];
    if (t === 'line' || t === 'area' || t === 'baseline' || t === 'step' || t === 'markers' || t === 'columns') return [c.close];
    const b = t === 'ha' ? this.ha[i] : c;
    // Magnet menempel ke O/H/L/C + nilai indikator overlay (mode 'indicators' memakai ambang weak).
    return b ? [b.open, b.high, b.low, b.close, ...this.ind.overlayValsAt(i)] : null;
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
    this.trimIndLegend();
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
      (this.prefs.ohlc ? pair('O', d(c.open)) + pair('H', d(c.high)) + pair('L', d(c.low)) + pair('C', d(c.close)) : '') +
      (this.prefs.stChg ? `<span class="p">${b(`${chg >= 0 ? '+' : ''}${d(chg)} (${fmtPct(pct)})`)}</span>` : '');
    vol.innerHTML = `<i>Vol</i>${b(fmtCompact(c.volume))}`;
  }

  /** Pref baris status indikator: judul / argumen / nilai bisa disembunyikan sendiri-sendiri.
   *  Legend indikator berbentuk <i>EMA 20</i><b>nilai</b>: kata pertama = judul, sisanya argumen. */
  private trimIndLegend(): void {
    const p = this.prefs;
    if (p.indTitle && p.indArgs && p.indVal) return;
    // Per baris: <i> pertama = judul + argumen; <i> berikutnya (EMA 50/200) murni argumen.
    this.lg.ind.querySelectorAll('.lg-row').forEach(row => {
      row.querySelectorAll('i').forEach((el, n) => {
        if (n > 0) {
          if (!p.indArgs) el.remove();
          return;
        }
        const txt = el.textContent ?? '';
        const sp = txt.indexOf(' ');
        const title = sp < 0 ? txt : txt.slice(0, sp);
        const args = sp < 0 ? '' : txt.slice(sp + 1);
        el.textContent = [p.indTitle ? title : '', p.indArgs ? args : ''].filter(Boolean).join(' ');
        if (!el.textContent) el.remove();
      });
    });
    if (!p.indVal) this.lg.ind.querySelectorAll('b').forEach(el => el.remove());
  }

  private fmt(o: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
    const loc = dateLocale();
    const key = JSON.stringify(o) + this.tz + this.tzName + loc;
    let f = this.fmts.get(key);
    if (!f) {
      f = new Intl.DateTimeFormat(loc, { ...o, timeZone: this.tzName || (this.tz === 'utc' ? 'UTC' : undefined) });
      this.fmts.set(key, f);
    }
    return f;
  }

  private part(d: Date, o: Intl.DateTimeFormatOptions, t: string): string {
    return this.fmt(o).formatToParts(d).find(x => x.type === t)?.value ?? '';
  }

  /** Jam menurut pref format jam (24 jam / detik / 12 jam), titik dua di semua locale. */
  private hm(d: Date): string {
    const f = this.prefs.timeFmt;
    if (f === 2) {
      const parts = this.fmt({ hour: 'numeric', minute: '2-digit', hourCycle: 'h12' }).formatToParts(d);
      const g = (t: string) => parts.find(x => x.type === t)?.value ?? '';
      return `${g('hour')}:${g('minute')} ${g('dayPeriod')}`;
    }
    const o: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', ...(f === 1 ? { second: '2-digit' as const } : {}) };
    const parts = this.fmt(o).formatToParts(d);
    const g = (t: string) => parts.find(x => x.type === t)?.value ?? '';
    return f === 1 ? `${g('hour')}:${g('minute')}:${g('second')}` : `${g('hour')}:${g('minute')}`;
  }

  /** Tanggal menurut pref format tanggal; `short` untuk label sumbu hari. */
  private dateStr(d: Date, short = false): string {
    const day = this.part(d, { day: '2-digit' }, 'day');
    const mon = this.part(d, { month: 'short' }, 'month');
    const monN = this.part(d, { month: '2-digit' }, 'month');
    const y2 = this.part(d, { year: '2-digit' }, 'year');
    const y4 = this.part(d, { year: 'numeric' }, 'year');
    switch (this.prefs.dateFmt) {
      case 1: return short ? `${day} ${mon}` : `${day} ${mon} ${y4}`;
      case 2: return short ? `${monN}-${day}` : `${y4}-${monN}-${day}`;
      case 3: return short ? `${day}/${monN}` : `${day}/${monN}/${y4}`;
      // Label sumbu hari "26 Des" (acuan HP: label bulan/tanggal), bukan angka
      // hari saja "26" yang ambigu antarbulan; label lebih lebar membuat LWC
      // otomatis menaruh tick lebih jarang. Format penuh crosshair tidak berubah.
      default: return short ? `${day} ${mon}` : `${day} ${mon} '${y2}`;
    }
  }

  private tickFmt(time: Time, type: TickMarkType): string {
    const d = new Date((time as number) * 1000);
    switch (type) {
      case TickMarkType.Year:
        return this.fmt({ year: 'numeric' }).format(d);
      case TickMarkType.Month:
        return this.fmt({ month: 'short' }).format(d);
      case TickMarkType.DayOfMonth:
        return this.dateStr(d, true);
      default:
        return this.hm(d);
    }
  }

  private crossFmt(time: Time): string {
    const d = new Date((time as number) * 1000);
    const dow = this.prefs.dow ? this.part(d, { weekday: 'short' }, 'weekday') + ' ' : '';
    const date = dow + this.dateStr(d);
    return this.tf && this.tf.ms >= 864e5 ? date : `${date}  ${this.hm(d)}`;
  }
}
