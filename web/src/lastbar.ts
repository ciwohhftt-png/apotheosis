import type { ISeriesPrimitive, ISeriesPrimitiveAxisView, Time } from 'lightweight-charts';
import { fmtCountdown } from './util';

export interface LastEnv {
  /** Harga penutupan bar terakhir yang tampil di seri harga (HA = nilai HA); null bila belum ada data. */
  price(): number | null;
  /** Warna label harga terakhir bawaan LWC (naik/turun/aksen). */
  color(): string;
  /** Sisa ms sampai bar terakhir tutup; null bila tidak diketahui. */
  remain(): number | null;
  /** Teks label harga terakhir (untuk menyamakan lebar pil hitung mundur). */
  priceText?(): string;
  on(): boolean;
}

/** Font sumbu bawaan bila pref fs kosong: 11px = sumbu harga BTC terukur 60px
 *  di HP 412px (acuan ±49px untuk simbol harga kecil; 49px memotong label BTC),
 *  tinggi sumbu waktu 28px (spec Pravex 27px). Pref pengguna tetap menang. */
export const AXIS_FS = 11;

/** Tinggi label sumbu LWC (px CSS) untuk fontSize AXIS_FS: rumus LWC (font + 2 x 2.5/12 x font) dibulatkan ke piksel bitmap genap/ganjil mengikuti tinggi tick. */
export function axisLabelH(fontSize = AXIS_FS): number {
  const r = window.devicePixelRatio || 1;
  let b = Math.round((fontSize + (2 * 2.5 * fontSize) / 12) * r);
  const tick = Math.max(1, Math.floor(r));
  if (b % 2 !== tick % 2) b++;
  return b / r;
}

/**
 * Hitung mundur tutup bar: label kedua di sumbu harga, menempel tepat di bawah label harga terakhir bawaan LWC
 * (warna sama, tanpa tick), seperti pil dua baris di TradingView. Repaint tiap 1 dtk lewat refresh() (ChartView mengatur timernya).
 */
export class LastBar implements ISeriesPrimitive<Time> {
  private p: any = null;
  private show = false;
  fs = AXIS_FS;
  private fy = 0;
  private txt = '';
  private col = '#787B86';
  text(): string {
    return this.show ? this.txt : '';
  }
  private readonly v: ISeriesPrimitiveAxisView = {
    // coordinate (bukan fixedCoordinate): label ikut algoritma anti-tabrakan
    // sumbu LWC, jadi tick harga di belakang pil tidak mengintip bertumpuk.
    // Posisi dasar tetap tepat di bawah label harga terakhir (fy).
    coordinate: () => this.fy,
    text: () => this.txt,
    textColor: () => (parseInt(this.col.slice(1, 3), 16) * 0.3 + parseInt(this.col.slice(3, 5), 16) * 0.59 + parseInt(this.col.slice(5, 7), 16) * 0.11 > 160 ? '#000000' : '#FFFFFF'),
    backColor: () => this.col,
    visible: () => this.show,
    tickVisible: () => false,
  };
  private readonly vs: readonly ISeriesPrimitiveAxisView[] = [this.v];

  constructor(private env: LastEnv) {}

  attached(p: any): void {
    this.p = p;
  }
  detached(): void {
    this.p = null;
  }
  priceAxisViews(): readonly ISeriesPrimitiveAxisView[] {
    return this.vs;
  }
  updateAllViews(): void {
    this.show = false;
    const p = this.p;
    const e = this.env;
    if (!p || !e.on()) return;
    const pr = e.price();
    const rem = e.remain();
    if (pr === null || rem === null || rem < 0) return;
    const y = p.series.priceToCoordinate(pr);
    if (y === null || y < 0 || y > p.chart.paneSize(0).height) return;
    this.fy = y + axisLabelH(this.fs);
    // Lebar pil disamakan label harga: pil sempit membuat tick sumbu di
    // belakangnya mengintip di kanan ("0" sisa 86000,0). Spasi ikut diukur
    // LWC sebagai lebar label.
    const cd = fmtCountdown(rem);
    const w = e.priceText?.().length ?? 0;
    const pad = Math.max(0, w - cd.length);
    this.txt = ' '.repeat(Math.floor(pad / 2)) + cd + ' '.repeat(Math.ceil(pad / 2));
    this.col = e.color();
    this.show = true;
  }
  refresh(): void {
    this.p?.requestUpdate();
  }
}
