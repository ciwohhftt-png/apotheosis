import { HistogramSeries, LineSeries, LineStyle, createTextWatermark } from 'lightweight-charts';
import type { IChartApi, ISeriesApi, ISeriesPrimitive, Logical, Time, UTCTimestamp } from 'lightweight-charts';
import { atr, bbVals, bollinger, ema, maVals, macd, rsi, sma, srcVals, stoch, vwap } from './indicators';
import type { IndCfg, IndKey, Vals } from './indicators';
import { IND_META, computeInd, evalScript, metaOf, paramsOf } from './ind2';
import type { Candle } from './types';
import { fmtNum, fmtPx } from './util';

const EMA_COL = ['#FF9800', '#2962FF', '#E91E63', '#9C27B0', '#00BCD4'];
const SMA_COL = ['#42A5F5', '#AB47BC', '#26A69A', '#FFCA28', '#EF5350'];
const BB_COL = '#2962FF';
const BB_MID = '#FF6D00';
const VWAP_COL = '#B388FF';
const RSI_COL = '#7E57C2';
const K_COL = '#2962FF';
const D_COL = '#FF6D00';
const MACD_COL = '#2962FF';
const MACD_SIG = '#FF6D00';
const ATR_COL = '#26A69A';
const HIST_UP = 'rgba(8,153,129,.55)';
const HIST_DN = 'rgba(242,54,69,.55)';
const GEN_COL = ['#2962FF', '#FF6D00', '#089981', '#F23645', '#9C27B0', '#00BCD4', '#FFCA28'];
const SERIES_N: Partial<Record<IndKey, number>> = { adx: 3, ichimoku: 5, donchian: 3, keltner: 3, envelopes: 3, pivot: 7, fractals: 2, stochrsi: 2, aroon: 2, vortex: 2, linreg: 3, alligator: 3, gator: 2, kst: 2, fisher: 2, macross: 2, maribbon: 5, ppo: 3, rvi: 2 };

interface OLine {
  vals: Vals;
  color: string;
  width?: number;
  /** Indeks bar yang TIDAK boleh disambung ke bar sebelumnya (mis. VWAP reset hari UTC). */
  breaks?: Set<number>;
  points?: boolean;
  sparse?: boolean;
}

/**
 * Garis overlay (EMA/SMA/Bollinger/VWAP) digambar sebagai primitive pada seri harga, bukan seri
 * terpisah: mode % LWC memakai basis per seri, jadi seri terpisah akan bergeser dari candle.
 * Tidak ikut autoskala (seperti TradingView).
 */
class OverlayLines implements ISeriesPrimitive<Time> {
  private lines: OLine[] = [];
  private bands: Array<{ up: Vals; lo: Vals; color?: string }> = [];
  private p: any = null;
  private view = { renderer: () => ({ draw: (t: any) => t.useBitmapCoordinateSpace((s: any) => this.draw(s)) }) };

  attached(p: any): void {
    this.p = p;
  }
  detached(): void {
    // Seri harga diganti (ganti tipe chart): jangan pegang referensi lama.
    this.p = null;
  }
  set(lines: OLine[], bands: Array<{ up: Vals; lo: Vals; color?: string }>): void {
    this.lines = lines;
    this.bands = bands;
    this.p?.requestUpdate();
  }
  paneViews() {
    return [this.view];
  }
  private draw(s: any): void {
    const ts = this.p.chart.timeScale();
    const r = ts.getVisibleLogicalRange();
    if (!r) return;
    const ctx: CanvasRenderingContext2D = s.context;
    const hx = s.horizontalPixelRatio;
    const vy = s.verticalPixelRatio;
    const xy = (i: number, v: number | undefined): [number, number] | null => {
      if (v === undefined) return null;
      const x = ts.logicalToCoordinate(i as Logical);
      const y = this.p.series.priceToCoordinate(v);
      return x === null || y === null ? null : [x * hx, y * vy];
    };
    ctx.save();
    ctx.lineJoin = 'round';
    // Isi pita (Bollinger/Donchian/Keltner/Ichimoku/dll, di bawah garisnya)
    for (const band of this.bands) {
      const { up, lo } = band;
      const from = Math.max(0, Math.floor(r.from) - 1);
      const to = Math.min(up.length - 1, Math.ceil(r.to) + 1);
      ctx.fillStyle = band.color || 'rgba(41,98,255,.09)';
      let run: Array<[number, number, number]> = []; // [x, yAtas, yBawah]
      const flush = (): void => {
        if (run.length > 1) {
          ctx.beginPath();
          run.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
          for (let j = run.length - 1; j >= 0; j--) ctx.lineTo(run[j][0], run[j][2]);
          ctx.closePath();
          ctx.fill();
        }
        run = [];
      };
      for (let i = from; i <= to; i++) {
        const a = xy(i, up[i]);
        const b = xy(i, lo[i]);
        if (a && b) run.push([a[0], a[1], b[1]]);
        else flush();
      }
      flush();
    }
    for (const ln of this.lines) {
      const v = ln.vals;
      const to = Math.min(v.length - 1, Math.ceil(r.to) + 1);
      ctx.strokeStyle = ln.color;
      ctx.fillStyle = ln.color;
      ctx.lineWidth = (ln.width ?? 1.25) * hx;
      ctx.beginPath();
      let pen = false;
      for (let i = Math.max(0, Math.floor(r.from) - 1); i <= to; i++) {
        const pt = xy(i, v[i]);
        if (!pt || ln.breaks?.has(i)) pen = ln.sparse ? pen : false;
        if (!pt) continue;
        if (ln.points) {
          ctx.moveTo(pt[0] + 2.2 * hx, pt[1]);
          ctx.arc(pt[0], pt[1], 2.2 * hx, 0, Math.PI * 2);
          continue;
        }
        if (pen) ctx.lineTo(pt[0], pt[1]);
        else ctx.moveTo(pt[0], pt[1]);
        pen = true;
      }
      if (ln.points) ctx.fill();
      else ctx.stroke();
    }
    ctx.restore();
  }
}

/** Isi pita BB RSI (antara band atas/bawah) sebagai primitive seri RSI. */
class BandFill implements ISeriesPrimitive<Time> {
  private up: Vals = [];
  private lo: Vals = [];
  private p: any = null;
  private view = { renderer: () => ({ draw: (t: any) => t.useBitmapCoordinateSpace((s: any) => this.draw(s)) }) };
  attached(p: any): void { this.p = p; }
  detached(): void { this.p = null; }
  set(up: Vals, lo: Vals): void { this.up = up; this.lo = lo; this.p?.requestUpdate(); }
  paneViews() { return [this.view]; }
  private draw(s: any): void {
    if (!this.p) return;
    const ts = this.p.chart.timeScale();
    const r = ts.getVisibleLogicalRange();
    if (!r) return;
    const ctx: CanvasRenderingContext2D = s.context;
    const hx = s.horizontalPixelRatio;
    const vy = s.verticalPixelRatio;
    const from = Math.max(0, Math.floor(r.from) - 1);
    const to = Math.min(this.up.length - 1, Math.ceil(r.to) + 1);
    ctx.save();
    ctx.fillStyle = 'rgba(126,87,194,.14)';
    let run: Array<[number, number, number]> = [];
    const flush = (): void => {
      if (run.length > 1) {
        ctx.beginPath();
        run.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        for (let j = run.length - 1; j >= 0; j--) ctx.lineTo(run[j][0], run[j][2]);
        ctx.closePath();
        ctx.fill();
      }
      run = [];
    };
    for (let i = from; i <= to; i++) {
      const x = ts.logicalToCoordinate(i as Logical);
      const yu = this.up[i] === undefined ? null : this.p.series.priceToCoordinate(this.up[i]);
      const yl = this.lo[i] === undefined ? null : this.p.series.priceToCoordinate(this.lo[i]);
      if (x === null || yu === null || yl === null) flush();
      else run.push([x * hx, yu * vy, yl * vy]);
    }
    flush();
    ctx.restore();
  }
}

const point = (c: Candle, v: number | undefined) => {
  const time = Math.floor(c.time / 1000) as UTCTimestamp;
  return v === undefined ? { time } : { time, value: v };
};

/** Desimal sumbu pane MACD/ATR mengikuti besar nilai (koin murah butuh desimal lebih banyak). */
export const paneDec = (v: number | undefined): number => {
  if (v === undefined || !isFinite(v)) return 2;
  const a = Math.abs(v);
  return a >= 10 ? 2 : a >= 1 ? 3 : a >= 0.01 ? 5 : a > 0 ? 8 : 2;
};
/* Format label sumbu pane: custom formatter supaya koma desimal locale app
   dipakai (type 'price' LWC selalu titik: RSI "60.00" vs harga "86.363,5"). */
const paneFmt = (dec: number) => ({
  type: 'custom' as const,
  minMove: Math.pow(10, -dec),
  formatter: (v: number) => fmtPx(v, dec),
});

export class Indicators {
  private lines = new OverlayLines();
  private emaV: Vals[] = [];
  private smaV: Vals[] = [];
  private bbV: [Vals, Vals, Vals] = [[], [], []];
  private vwapV: Vals = [];
  private rsiV: Vals = [];
  private rsiMaV: Vals = [];
  private rsiBbV: [Vals, Vals] = [[], []];
  private rsiFillP = new BandFill();
  private kd: [Vals, Vals] = [[], []];
  private macdV: [Vals, Vals, Vals] = [[], [], []];
  private atrV: Vals = [];
  private rsiS: ISeriesApi<'Line'> | null = null;
  private rsiExtraS: ISeriesApi<'Line'>[] = [];
  private stS: ISeriesApi<'Line'>[] = [];
  private macdS: Array<ISeriesApi<'Line'> | ISeriesApi<'Histogram'>> = [];
  private atrS: ISeriesApi<'Line'> | null = null;
  private fmtDec = -1;
  private labels: Array<{ applyOptions(o: { visible: boolean }): void }> = [];
  private genV = new Map<IndKey, Vals[]>();
  private genS = new Map<IndKey, Array<ISeriesApi<'Line'> | ISeriesApi<'Histogram'>>>();

  private tfId = '';
  constructor(private chart: IChartApi, private cfg: IndCfg, private mut: string) {}

  /** Menyala + tidak disembunyikan mata + TF aktif termasuk visibilitas. */
  /** Terpasang + TF aktif termasuk visibilitas (legend tetap tampil walau mata mati). */
  private shown(k: IndKey): boolean {
    const v = this.cfg.vis?.[k];
    return !!this.cfg[k] && (!v?.length || v.includes(this.tfId));
  }
  private eff(k: IndKey): boolean {
    return this.shown(k) && !this.cfg.hide?.[k];
  }
  private col(k: IndKey, def: string): string {
    return this.cfg.col?.[k] || def;
  }
  private wid(k: IndKey, def = 1.25): number {
    return this.cfg.wid?.[k] ?? def;
  }

  /** Pasang garis overlay ke seri harga (ulang setiap seri harga diganti). */
  attach(main: any): void {
    main.attachPrimitive(this.lines);
  }

  /** Bangun ulang pane RSI/Stochastic/MACD/ATR sesuai konfigurasi. */
  build(cfg: IndCfg, tfId = this.tfId): void {
    this.cfg = cfg;
    this.tfId = tfId;
    for (const s of [...this.stS, ...this.macdS, this.rsiS, ...this.rsiExtraS, this.atrS, ...[...this.genS.values()].flat()]) if (s) this.chart.removeSeries(s);
    this.genS.clear();
    this.rsiS = null;
    this.rsiExtraS = [];
    this.stS = [];
    this.macdS = [];
    this.atrS = null;
    this.fmtDec = -1;
    this.labels = [];
    let pane = 1;
    /* Mata mati (hide) = pane tetap ada tapi kosong + legend abu (spec);
       hapus (cfg mati) = pane hilang. Karena itu pane dibangun dari shown(),
       data hanya diisi bila eff() (setData/update). */
    if (this.shown('rsi')) {
      const hid = !!cfg.hide?.rsi;
      this.rsiS = this.osc(this.col('rsi', RSI_COL), pane, 30, 70, this.wid('rsi', 1));
      this.rsiS.applyOptions({ lastValueVisible: !!cfg.pin?.rsi });
      if (cfg.rsiShowBb !== false) {
        const bbCol = 'rgba(126,87,194,.55)';
        this.rsiExtraS.push(this.osc(bbCol, pane, 30, 70, 1), this.osc(bbCol, pane, 30, 70, 1));
        this.rsiExtraS.forEach(s => s.applyOptions({ lastValueVisible: false }));
      }
      if (cfg.rsiShowMa !== false) {
        const ma = this.osc(cfg.rsiMaCol || '#FFCA28', pane, 30, 70, 1);
        ma.applyOptions({ lastValueVisible: false });
        this.rsiExtraS.push(ma);
      }
      this.rsiS.attachPrimitive(this.rsiFillP);
      this.decor(this.rsiS, pane++, `RSI ${cfg.rsiLen}`, hid || cfg.rsiBands === false ? [] : [30, 50, 70]);
    }
    if (this.shown('stoch')) {
      this.stS = [this.osc(this.col('stoch', K_COL), pane, 20, 80, this.wid('stoch', 1)), this.osc(D_COL, pane, 20, 80, this.wid('stoch', 1))];
      this.decor(this.stS[0], pane++, `Stoch ${cfg.k} ${cfg.smooth} ${cfg.d}`, cfg.hide?.stoch ? [] : [20, 80]);
    }
    if (this.shown('macd')) {
      // Histogram dulu supaya garis MACD/sinyal tergambar di atasnya.
      const hist = this.chart.addSeries(
        HistogramSeries,
        { priceLineVisible: false, lastValueVisible: false, priceFormat: paneFmt(2) },
        pane,
      );
      this.macdS = [hist, this.paneLine(this.col('macd', MACD_COL), pane, this.wid('macd', 1)), this.paneLine(MACD_SIG, pane, this.wid('macd', 1))];
      this.decor(this.macdS[1] as ISeriesApi<'Line'>, pane++, `MACD ${cfg.macdFast} ${cfg.macdSlow} ${cfg.macdSignal}`, cfg.hide?.macd ? [] : [0]);
    }
    if (this.shown('atr')) {
      this.atrS = this.paneLine(this.col('atr', ATR_COL), pane, this.wid('atr', 1));
      this.decor(this.atrS, pane++, `ATR ${cfg.atrLen}`, []);
    }
    const paneKeys = IND_META.filter(m => m.pane && this.shown(m.key)).map(m => m.key)
      .sort((a, b) => (cfg.order?.indexOf(a) ?? 99) - (cfg.order?.indexOf(b) ?? 99));
    for (const k of paneKeys) {
      const meta = metaOf(k)!;
      const series: Array<ISeriesApi<'Line'> | ISeriesApi<'Histogram'>> = [];
      const nSeries = SERIES_N[k] || 1;
      for (let j = 0; j < nSeries; j++) {
        if (meta.hist === j) {
          series.push(this.chart.addSeries(HistogramSeries, { priceLineVisible: false, lastValueVisible: !!cfg.pin?.[k], priceFormat: paneFmt(2) }, pane));
        } else {
          const line = meta.bands && meta.bands.length === 2
            ? this.osc(GEN_COL[j % GEN_COL.length], pane, Math.min(...meta.bands), Math.max(...meta.bands), this.wid(k, 1))
            : this.paneLine(j === 0 ? this.col(k, GEN_COL[0]) : GEN_COL[j % GEN_COL.length], pane, this.wid(k, 1));
          line.applyOptions({ lastValueVisible: !!cfg.pin?.[k] });
          series.push(line);
        }
      }
      for (const s of series) s.applyOptions({ priceFormat: paneFmt(meta.dec ?? 2) });
      this.genS.set(k, series);
      const first = series.find(x => x !== series[meta.hist ?? -1]) as ISeriesApi<'Line'> | undefined;
      if (first) this.decor(first, pane, `${meta.name.split(' (')[0]} ${paramsOf(meta, cfg.p?.[k]).join(' ')}`.trim(), cfg.hide?.[k] ? [] : meta.bands || []);
      pane++;
    }
    this.chart.panes().forEach((p, i) => p.setStretchFactor(i ? 1 : 4));
  }

  private osc(color: string, pane: number, lo: number, hi: number, width = 1): ISeriesApi<'Line'> {
    return this.chart.addSeries(
      LineSeries,
      {
        color,
        lineWidth: width as 1 | 2 | 3 | 4,
        priceLineVisible: false,
        priceFormat: paneFmt(2),
        autoscaleInfoProvider: (orig: () => any) => {
          const r = orig()?.priceRange;
          return { priceRange: { minValue: Math.min(r?.minValue ?? lo, lo), maxValue: Math.max(r?.maxValue ?? hi, hi) } };
        },
      },
      pane,
    );
  }

  /** Garis pane tanpa rentang paksa (MACD/ATR: autoskala bebas). */
  private paneLine(color: string, pane: number, width = 1): ISeriesApi<'Line'> {
    return this.chart.addSeries(
      LineSeries,
      { color, lineWidth: width as 1 | 2 | 3 | 4, priceLineVisible: false, priceFormat: paneFmt(2) },
      pane,
    );
  }

  private decor(s: ISeriesApi<'Line'>, pane: number, text: string, bands: number[]): void {
    s.priceScale().applyOptions({ scaleMargins: { top: 0.15, bottom: 0.08 } });
    for (const price of bands) s.createPriceLine({ price, color: this.mut, lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: false });
    this.labels.push(createTextWatermark(this.chart.panes()[pane], { horzAlign: 'left', vertAlign: 'top', lines: [{ text, color: this.mut, fontSize: 11 }] }));
  }

  /** Nilai indikator overlay (skala harga) pada bar i, untuk magnet 'snap to indicators'. */
  overlayValsAt(i: number): number[] {
    const out: number[] = [];
    const push = (v: number | undefined) => { if (v !== undefined && isFinite(v) && v > 0) out.push(v); };
    if (this.eff('ema')) this.emaV.forEach(v => push(v[i]));
    if (this.eff('sma')) this.smaV.forEach(v => push(v[i]));
    if (this.eff('bb')) this.bbV.forEach(v => push(v[i]));
    if (this.eff('vwap')) push(this.vwapV[i]);
    for (const [k, vals] of this.genV) {
      const meta = metaOf(k);
      if (!meta || meta.pane || !this.eff(k)) continue;
      vals.forEach(v => push(v[i]));
    }
    return out;
  }

  setLabels(on: boolean): void {
    for (const l of this.labels) l.applyOptions({ visible: on });
  }

  private compute(cs: Candle[]): void {
    const g = this.cfg;
    const c = cs.map(x => x.close);
    this.emaV = this.shown('ema') ? g.emaLens.map(n => ema(c, n)) : [];
    this.smaV = this.shown('sma') ? g.smaLens.map(n => sma(c, n)) : [];
    this.bbV = this.shown('bb') ? bollinger(c, g.bbLen, g.bbMult) : [[], [], []];
    this.vwapV = this.shown('vwap') ? vwap(cs) : [];
    this.rsiV = this.shown('rsi') ? rsi(srcVals(cs, g.rsiSrc), g.rsiLen) : [];
    this.rsiMaV = this.shown('rsi') ? maVals(this.rsiV, g.rsiMaLen ?? 14, g.rsiMaType || 'SMA') : [];
    this.rsiBbV = this.shown('rsi') ? bbVals(this.rsiV, this.rsiMaV, g.rsiMaLen ?? 14, g.rsiBbMult ?? 2) : [[], []];
    this.rsiFillP.set(this.eff('rsi') && g.rsiFill !== false && g.rsiShowBb !== false ? this.rsiBbV[0] : [], this.eff('rsi') && g.rsiFill !== false && g.rsiShowBb !== false ? this.rsiBbV[1] : []);
    this.kd = this.shown('stoch') ? stoch(cs, g.k, g.smooth, g.d) : [[], []];
    this.macdV = this.shown('macd') ? macd(c, g.macdFast, g.macdSlow, g.macdSignal) : [[], [], []];
    this.atrV = this.shown('atr') ? atr(cs, g.atrLen) : [];
    const out: OLine[] = [
      ...(this.eff('ema') ? this.emaV.map((vals, n) => ({ vals, color: this.col('ema', EMA_COL[n % EMA_COL.length]), width: this.wid('ema') })) : []),
      ...(this.eff('sma') ? this.smaV.map((vals, n) => ({ vals, color: this.col('sma', SMA_COL[n % SMA_COL.length]), width: this.wid('sma') })) : []),
    ];
    if (this.eff('bb')) {
      out.push({ vals: this.bbV[0], color: this.col('bb', BB_COL), width: this.wid('bb', 1) });
      out.push({ vals: this.bbV[1], color: BB_MID, width: this.wid('bb', 1) });
      out.push({ vals: this.bbV[2], color: this.col('bb', BB_COL), width: this.wid('bb', 1) });
    }
    if (this.eff('vwap')) {
      const breaks = new Set<number>();
      for (let i = 1; i < cs.length; i++) if (Math.floor(cs[i].time / 86400000) !== Math.floor(cs[i - 1].time / 86400000)) breaks.add(i);
      out.push({ vals: this.vwapV, color: this.col('vwap', VWAP_COL), width: this.wid('vwap', 1.5), breaks });
    }
    const bands: Array<{ up: Vals; lo: Vals; color?: string }> = this.eff('bb') ? [{ up: this.bbV[0], lo: this.bbV[2] }] : [];
    this.genV.clear();
    for (const meta of IND_META) {
      if (!this.shown(meta.key)) continue;
      const vals = computeInd(meta.key, cs, g.p?.[meta.key]);
      this.genV.set(meta.key, vals);
      if (!meta.pane && this.eff(meta.key)) {
        vals.forEach((v, j) => out.push({
          vals: v,
          color: j === 0 ? this.col(meta.key, GEN_COL[0]) : GEN_COL[j % GEN_COL.length],
          width: this.wid(meta.key, 1),
          points: meta.points,
          sparse: meta.sparse,
        }));
        if (meta.fill && vals[meta.fill[0]] && vals[meta.fill[1]]) bands.push({ up: vals[meta.fill[0]], lo: vals[meta.fill[1]] });
      }
    }
    if (g.scriptOn && g.script) {
      try { out.push({ vals: evalScript(g.script, cs), color: '#FFCA28', width: 1.5 }); } catch { /* ekspresi rusak: tidak digambar */ }
    }
    this.lines.set(out, bands);
  }

  /** Samakan desimal sumbu MACD/ATR dengan besar nilai terakhir (sekali per perubahan orde). */
  private syncFmt(i: number): void {
    if (!this.macdS.length && !this.atrS) return;
    // Orde besaran dari rentang nilai yang tampil, bukan nilai terakhir:
    // MACD terakhir dekat 0 dengan sumbu ±400 dulu memberi 8 desimal
    // ("400.00000000"). ATR mati tidak ikut menentukan (paneDec undefined=2).
    let mag = 0;
    const scan = (vals: Vals) => {
      for (let j = Math.max(0, i - 299); j <= i; j++) {
        const v = vals[j];
        if (v !== undefined && isFinite(v)) mag = Math.max(mag, Math.abs(v));
      }
    };
    if (this.macdS.length) { scan(this.macdV[0]); scan(this.macdV[1]); scan(this.macdV[2]); }
    if (this.atrS) scan(this.atrV);
    const dec = paneDec(mag);
    if (dec === this.fmtDec) return;
    this.fmtDec = dec;
    const priceFormat = paneFmt(dec);
    for (const s of this.macdS) s.applyOptions({ priceFormat });
    this.atrS?.applyOptions({ priceFormat });
  }

  private histPoint(c: Candle, v: number | undefined) {
    const time = Math.floor(c.time / 1000) as UTCTimestamp;
    return v === undefined ? { time } : { time, value: v, color: v >= 0 ? HIST_UP : HIST_DN };
  }

  setData(cs: Candle[]): void {
    this.compute(cs);
    /* Hide = pane kosong: seri pane tidak diisi data sama sekali. */
    const pts = (k: IndKey, vals: Vals) => (this.eff(k) ? cs.map((c, i) => point(c, vals[i])) : []);
    this.rsiS?.setData(pts('rsi', this.rsiV));
    const rsiExtraVals = [
      ...(this.cfg.rsiShowBb !== false ? [this.rsiBbV[0], this.rsiBbV[1]] : []),
      ...(this.cfg.rsiShowMa !== false ? [this.rsiMaV] : []),
    ];
    this.rsiExtraS.forEach((s, j) => s.setData(pts('rsi', rsiExtraVals[j] || [])));
    this.stS.forEach((s, j) => s.setData(pts('stoch', this.kd[j])));
    if (this.macdS.length) {
      (this.macdS[0] as ISeriesApi<'Histogram'>).setData(this.eff('macd') ? cs.map((c, i) => this.histPoint(c, this.macdV[2][i])) : []);
      (this.macdS[1] as ISeriesApi<'Line'>).setData(pts('macd', this.macdV[0]));
      (this.macdS[2] as ISeriesApi<'Line'>).setData(pts('macd', this.macdV[1]));
    }
    this.atrS?.setData(pts('atr', this.atrV));
    for (const [k, series] of this.genS) {
      const meta = metaOf(k)!;
      series.forEach((ser, j) => {
        const vals = this.genV.get(k)?.[j] || [];
        if (meta.hist === j) (ser as ISeriesApi<'Histogram'>).setData(this.eff(k) ? cs.map((c, i) => this.histPoint(c, vals[i])) : []);
        else (ser as ISeriesApi<'Line'>).setData(pts(k, vals));
      });
    }
    if (cs.length) this.syncFmt(cs.length - 1);
  }

  /** i = bar terakhir / bar baru, sama dengan yang dikirim ke seri harga. */
  update(cs: Candle[], i: number): void {
    this.compute(cs);
    if (this.eff('rsi')) {
      this.rsiS?.update(point(cs[i], this.rsiV[i]));
      const extra = [
        ...(this.cfg.rsiShowBb !== false ? [this.rsiBbV[0], this.rsiBbV[1]] : []),
        ...(this.cfg.rsiShowMa !== false ? [this.rsiMaV] : []),
      ];
      this.rsiExtraS.forEach((s, j) => s.update(point(cs[i], extra[j]?.[i])));
    }
    if (this.eff('stoch')) this.stS.forEach((s, j) => s.update(point(cs[i], this.kd[j][i])));
    if (this.macdS.length && this.eff('macd')) {
      (this.macdS[0] as ISeriesApi<'Histogram'>).update(this.histPoint(cs[i], this.macdV[2][i]));
      (this.macdS[1] as ISeriesApi<'Line'>).update(point(cs[i], this.macdV[0][i]));
      (this.macdS[2] as ISeriesApi<'Line'>).update(point(cs[i], this.macdV[1][i]));
    }
    if (this.eff('atr')) this.atrS?.update(point(cs[i], this.atrV[i]));
    for (const [k, series] of this.genS) {
      if (!this.eff(k)) continue;
      const meta = metaOf(k)!;
      series.forEach((ser, j) => {
        const v = this.genV.get(k)?.[j]?.[i];
        if (meta.hist === j) (ser as ISeriesApi<'Histogram'>).update(this.histPoint(cs[i], v));
        else (ser as ISeriesApi<'Line'>).update(point(cs[i], v));
      });
    }
    this.syncFmt(i);
  }

  legend(i: number, dec: number): string {
    const g = this.cfg;
    const val = (v: number | undefined, color: string, d: number) => `<b style="color:${color}">${v === undefined ? '–' : fmtNum(v, d)}</b>`;
    const ico = (path: string) => `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
    const EYE = '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>';
    const EYEOFF = '<path d="M3 3l18 18"/><path d="M10.6 5.1A9.8 9.8 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-2.9 3.9M6.6 6.9C3.6 8.7 2 12 2 12s3.5 7 10 7c1.5 0 2.9-.4 4.1-1"/>';
    const MORE = '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>';
    const NAMES = { ema: 'EMA', sma: 'SMA', bb: 'Bollinger Bands', vwap: 'VWAP', rsi: 'RSI', stoch: 'Stochastic', macd: 'MACD', atr: 'ATR' } as Record<IndKey, string>;
    for (const m of IND_META) NAMES[m.key] = m.name;
    /* Satu baris per indikator (acuan HP): nama, lalu mata+more tepat
       sesudah nama, baru nilai-nilai; nowrap + ellipsis di CSS.
       UI-11/19: gear+sampah 22px rapat rawan salah sentuh dicabut dari
       baris -- keduanya sudah ada di menu more (Pengaturan/Hapus) --
       sehingga mata+more bisa target 44px tanpa mendorong nilai wrap. */
    const row = (k: IndKey, name: string, vals: string): string => {
      if (!this.shown(k)) return '';
      const hidden = !!g.hide?.[k];
      const btn = (act: string, label: string, path: string) =>
        `<button class="lg-act${act === 'eye' && hidden ? ' off' : ''}" data-ind-act="${act}" data-ind-key="${k}" aria-label="${label} ${NAMES[k]}" title="${label} ${NAMES[k]}">${ico(path)}</button>`;
      return `<div class="lg-row${hidden ? ' dim' : ''}"><span class="lg-main"><i>${name}</i>${btn('eye', hidden ? 'Show' : 'Hide', hidden ? EYEOFF : EYE)}${btn('more', 'More', MORE)}${vals}</span></div>`;
    };
    const hist = this.macdV[2][i];
    const multi = (lens: number[], vs: Vals[], cols: string[], k: IndKey) =>
      vs.map((v, n) => `${n ? `<i>${lens[n]}</i>` : ''}${val(v[i], this.col(k, cols[n % cols.length]), dec)}`).join('');
    return (
      row('ema', `EMA ${g.emaLens[0] ?? ''}`.trim(), multi(g.emaLens, this.emaV, EMA_COL, 'ema')) +
      row('sma', `SMA ${g.smaLens[0] ?? ''}`.trim(), multi(g.smaLens, this.smaV, SMA_COL, 'sma')) +
      row('bb', `BB ${g.bbLen} ${g.bbMult}`, `${val(this.bbV[0][i], this.col('bb', BB_COL), dec)}${val(this.bbV[1][i], BB_MID, dec)}${val(this.bbV[2][i], this.col('bb', BB_COL), dec)}`) +
      row('vwap', 'VWAP', val(this.vwapV[i], this.col('vwap', VWAP_COL), dec)) +
      row('rsi', `RSI ${g.rsiLen}`, `${val(this.rsiV[i], this.col('rsi', RSI_COL), 2)}${g.rsiShowMa !== false ? val(this.rsiMaV[i], g.rsiMaCol || '#FFCA28', 2) : ''}`) +
      row('stoch', 'Stoch', `${val(this.kd[0][i], this.col('stoch', K_COL), 2)}${val(this.kd[1][i], D_COL, 2)}`) +
      row('macd', `MACD ${g.macdFast} ${g.macdSlow} ${g.macdSignal}`, `${val(this.macdV[0][i], this.col('macd', MACD_COL), paneDec(this.macdV[0][i]))}${val(this.macdV[1][i], MACD_SIG, paneDec(this.macdV[1][i]))}${val(hist, hist !== undefined && hist < 0 ? '#F23645' : '#089981', paneDec(hist))}`) +
      row('atr', `ATR ${g.atrLen}`, val(this.atrV[i], this.col('atr', ATR_COL), paneDec(this.atrV[i]))) +
      IND_META.map(meta => {
        const vals = this.genV.get(meta.key) || [];
        const label = `${meta.name.split(' (')[0]} ${paramsOf(meta, g.p?.[meta.key]).join(' ')}`.trim();
        return row(meta.key, label, vals.map((v, j) => val(v[i], j === 0 ? this.col(meta.key, GEN_COL[0]) : GEN_COL[j % GEN_COL.length], meta.pane ? (meta.dec ?? paneDec(v[i])) : dec)).join(''));
      }).join('')
    );
  }
}
