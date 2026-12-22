/**
 * Kamera Bar Replay: mengikuti harga naik/turun (skala harga) dan bar baru (geser waktu) dengan halus.
 * Lebar pandangan dibaca tiap frame, jadi zoom pengguna tetap dihormati.
 */
import type { ChartView } from './chart';

/* CONFIG (detik: makin kecil makin cepat menyusul) */
const TAU_X = 0.12;
const TAU_OUT = 0.09; // rentang harga melebar
const TAU_IN = 0.35; // rentang harga menyempit
const GAP_MIN = 4; // bar kosong di kanan
const GAP_PART = 0.12; // atau 12% lebar pandangan

export class Camera {
  private x: number | null = null;
  private lo = 0;
  private hi = 0;
  private held = false;

  constructor(private readonly view: ChartView) {}

  reset(): void {
    this.x = null;
  }

  /** progress = 0..1 pembentukan bar terakhir; dt = detik sejak frame sebelumnya. */
  frame(dt: number, progress: number): void {
    const data = this.view.data;
    const ts = this.view.chart.timeScale();
    const r = ts.getVisibleLogicalRange();
    if (!r || !data.length) return;
    const n = data.length;
    const span = r.to - r.from;
    const first = this.x === null;
    const target = n - 2 + progress + Math.max(GAP_MIN, span * GAP_PART);
    const ease = (tau: number): number => (first ? 0 : Math.exp(-dt / tau));
    const x = target + ((this.x ?? r.to) - target) * (first ? Math.exp(-dt / TAU_X) : ease(TAU_X));

    let lo = Infinity;
    let hi = -Infinity;
    for (let i = Math.max(0, Math.ceil(x - span)); i < n; i++) {
      if (data[i].low < lo) lo = data[i].low;
      if (data[i].high > hi) hi = data[i].high;
    }
    if (!(hi >= lo)) return;
    const pad = (hi - lo) * 0.04 || this.view.tick * 5;
    lo -= pad;
    hi += pad;
    const last = data[n - 1];
    let nlo = first ? lo : lo + (this.lo - lo) * ease(lo < this.lo ? TAU_OUT : TAU_IN);
    let nhi = first ? hi : hi + (this.hi - hi) * ease(hi > this.hi ? TAU_OUT : TAU_IN);
    nlo = Math.min(nlo, last.low); // candle yang sedang berjalan tidak boleh keluar layar
    nhi = Math.max(nhi, last.high);

    const eps = (nhi - nlo) * 2e-4;
    const still = this.held && this.x !== null && Math.abs(x - this.x) < 0.002 && Math.abs(r.to - x) < 0.01 && Math.abs(nlo - this.lo) < eps && Math.abs(nhi - this.hi) < eps;
    if (still && this.view.isAuto()) return;
    this.x = x;
    this.lo = nlo;
    this.hi = nhi;
    this.held = true;
    this.view.holdPrice(nlo, nhi);
    ts.setVisibleLogicalRange({ from: x - span, to: x });
  }

  /** Kembalikan skala harga ke autoskala biasa. */
  release(): void {
    this.x = null;
    if (!this.held) return;
    this.held = false;
    this.view.holdPrice(null, null);
  }
}
