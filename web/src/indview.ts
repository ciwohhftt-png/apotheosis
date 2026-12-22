import { LineSeries, LineStyle, createTextWatermark } from 'lightweight-charts';
import type { IChartApi, ISeriesApi, ISeriesPrimitive, Logical, Time, UTCTimestamp } from 'lightweight-charts';
import { ema, rsi, stoch } from './indicators';
import type { IndCfg, Vals } from './indicators';
import type { Candle } from './types';
import { fmtNum } from './util';

const EMA_COL = ['#FF9800', '#2962FF', '#E91E63', '#9C27B0', '#00BCD4'];
const RSI_COL = '#7E57C2';
const K_COL = '#2962FF';
const D_COL = '#FF6D00';

/**
 * Garis EMA digambar sebagai primitive pada seri harga, bukan seri terpisah: mode % LWC memakai basis
 * per seri, jadi seri EMA terpisah akan bergeser dari candle. Tidak ikut autoskala (seperti TradingView).
 */
class EmaLines implements ISeriesPrimitive<Time> {
  private lines: Vals[] = [];
  private p: any = null;
  private view = { renderer: () => ({ draw: (t: any) => t.useBitmapCoordinateSpace((s: any) => this.draw(s)) }) };

  attached(p: any): void {
    this.p = p;
  }
  set(lines: Vals[]): void {
    this.lines = lines;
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
    ctx.save();
    ctx.lineWidth = 1.25 * s.horizontalPixelRatio;
    ctx.lineJoin = 'round';
    this.lines.forEach((v, n) => {
      const to = Math.min(v.length - 1, Math.ceil(r.to) + 1);
      ctx.strokeStyle = EMA_COL[n % EMA_COL.length];
      ctx.beginPath();
      for (let i = Math.max(0, Math.floor(r.from) - 1); i <= to; i++) {
        const val = v[i];
        if (val === undefined) continue;
        const x = ts.logicalToCoordinate(i as Logical);
        const y = this.p.series.priceToCoordinate(val);
        if (x !== null && y !== null) ctx.lineTo(x * s.horizontalPixelRatio, y * s.verticalPixelRatio);
      }
      ctx.stroke();
    });
    ctx.restore();
  }
}

const point = (c: Candle, v: number | undefined) => {
  const time = Math.floor(c.time / 1000) as UTCTimestamp;
  return v === undefined ? { time } : { time, value: v };
};

export class Indicators {
  private lines = new EmaLines();
  private emaV: Vals[] = [];
  private rsiV: Vals = [];
  private kd: [Vals, Vals] = [[], []];
  private rsiS: ISeriesApi<'Line'> | null = null;
  private stS: ISeriesApi<'Line'>[] = [];
  private labels: Array<{ applyOptions(o: { visible: boolean }): void }> = [];

  constructor(private chart: IChartApi, private cfg: IndCfg, private mut: string) {}

  /** Pasang garis EMA ke seri harga (ulang setiap seri harga diganti). */
  attach(main: any): void {
    main.attachPrimitive(this.lines);
  }

  /** Bangun ulang pane RSI/Stochastic sesuai konfigurasi. */
  build(cfg: IndCfg): void {
    this.cfg = cfg;
    for (const s of [...this.stS, this.rsiS]) if (s) this.chart.removeSeries(s);
    this.rsiS = null;
    this.stS = [];
    this.labels = [];
    let pane = 1;
    if (cfg.rsi) {
      this.rsiS = this.osc(RSI_COL, pane, 30, 70);
      this.decor(this.rsiS, pane++, `RSI ${cfg.rsiLen}`, [30, 70]);
    }
    if (cfg.stoch) {
      this.stS = [this.osc(K_COL, pane, 20, 80), this.osc(D_COL, pane, 20, 80)];
      this.decor(this.stS[0], pane, `Stoch ${cfg.k} ${cfg.smooth} ${cfg.d}`, [20, 80]);
    }
    this.chart.panes().forEach((p, i) => p.setStretchFactor(i ? 1 : 4));
  }

  private osc(color: string, pane: number, lo: number, hi: number): ISeriesApi<'Line'> {
    return this.chart.addSeries(
      LineSeries,
      {
        color,
        lineWidth: 1,
        priceLineVisible: false,
        priceFormat: { type: 'price', precision: 2, minMove: 0.01 },
        autoscaleInfoProvider: (orig: () => any) => {
          const r = orig()?.priceRange;
          return { priceRange: { minValue: Math.min(r?.minValue ?? lo, lo), maxValue: Math.max(r?.maxValue ?? hi, hi) } };
        },
      },
      pane,
    );
  }

  private decor(s: ISeriesApi<'Line'>, pane: number, text: string, bands: number[]): void {
    s.priceScale().applyOptions({ scaleMargins: { top: 0.15, bottom: 0.08 } });
    for (const price of bands) s.createPriceLine({ price, color: this.mut, lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: false });
    this.labels.push(createTextWatermark(this.chart.panes()[pane], { horzAlign: 'left', vertAlign: 'top', lines: [{ text, color: this.mut, fontSize: 11 }] }));
  }

  setLabels(on: boolean): void {
    for (const l of this.labels) l.applyOptions({ visible: on });
  }

  private compute(cs: Candle[]): void {
    const g = this.cfg;
    const c = cs.map(x => x.close);
    this.emaV = g.ema ? g.emaLens.map(n => ema(c, n)) : [];
    this.rsiV = g.rsi ? rsi(c, g.rsiLen) : [];
    this.kd = g.stoch ? stoch(cs, g.k, g.smooth, g.d) : [[], []];
    this.lines.set(this.emaV);
  }

  setData(cs: Candle[]): void {
    this.compute(cs);
    this.rsiS?.setData(cs.map((c, i) => point(c, this.rsiV[i])));
    this.stS.forEach((s, j) => s.setData(cs.map((c, i) => point(c, this.kd[j][i]))));
  }

  /** i = bar terakhir / bar baru, sama dengan yang dikirim ke seri harga. */
  update(cs: Candle[], i: number): void {
    this.compute(cs);
    this.rsiS?.update(point(cs[i], this.rsiV[i]));
    this.stS.forEach((s, j) => s.update(point(cs[i], this.kd[j][i])));
  }

  legend(i: number, dec: number): string {
    const val = (v: number | undefined, color: string, d: number) => `<b style="color:${color}">${v === undefined ? '–' : fmtNum(v, d)}</b>`;
    const row = (body: string) => (body ? `<div>${body}</div>` : '');
    return (
      row(this.emaV.map((v, n) => `<span><i>EMA ${this.cfg.emaLens[n]}</i>${val(v[i], EMA_COL[n % EMA_COL.length], dec)}</span>`).join('')) +
      row(this.cfg.rsi ? `<span><i>RSI ${this.cfg.rsiLen}</i>${val(this.rsiV[i], RSI_COL, 2)}</span>` : '') +
      row(this.cfg.stoch ? `<span><i>Stoch</i>${val(this.kd[0][i], K_COL, 2)}${val(this.kd[1][i], D_COL, 2)}</span>` : '')
    );
  }
}
