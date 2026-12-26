/**
 * Pengendali tombol rentang bar bawah (F7): klik = muat data lama sampai rentang menutup (feed.loadUntil, berbatas), lalu atur pandangan
 * (view.showFrom). Sorotan tombol (`active`) hanya menyala selama pandangan masih persis hasil rentang itu; digeser/di-zoom pengguna,
 * simbol/TF berganti, atau tombol lain ditekan = padam. Tidak ada DOM di sini: tampilan tombol ada di laptop.ts.
 */
import type { ChartView } from './chart';
import type { Feed, UntilResult } from './feed';
import { EDGE_BARS, RANGE_MAX_BARS, rangeStart } from './ranges';
import type { RangeId } from './ranges';
import { nextStart } from './tf';
import { fmtNum } from './util';

export interface RangeEnv {
  feed: Feed;
  view: ChartView;
  tz: () => 'local' | 'utc';
  /** Status (active/busy) berubah: perbarui tombol. */
  changed: () => void;
  notify: (msg: string) => void;
  /** Setelah rentang diterapkan (mis. sinkronkan tombol Auto sumbu harga). */
  applied: () => void;
}

export class RangeCtl {
  /** Tombol yang menyala = rentang yang sedang tampil. */
  active: RangeId | null = null;
  /** Tombol yang sedang memuat data. */
  busy: RangeId | null = null;
  private run = 0;
  private at: { bs: number; ro: number } | null = null;

  constructor(private e: RangeEnv) {
    e.view.onVisible = (bs, ro) => this.onVisible(bs, ro);
  }

  /** Batalkan muat/penerapan yang berjalan dan padamkan sorotan (simbol/TF berganti). onlyBusy: hanya bila sedang memuat (chart disentuh). */
  cancel(onlyBusy = false): void {
    if (onlyBusy && this.busy === null) return;
    this.run++;
    this.at = null;
    if (this.active === null && this.busy === null) return;
    this.active = null;
    this.busy = null;
    this.e.changed();
  }

  async go(id: RangeId): Promise<void> {
    const { feed, view } = this.e;
    const tf = feed.tf;
    const n = feed.candles.length;
    if (!tf || !n || !view.data.length) return; // belum ada data
    const my = ++this.run;
    this.at = null;
    this.active = null;
    this.busy = null; // muat sebelumnya (tombol lain) dibatalkan oleh ++run di atas
    const end = nextStart(feed.candles[n - 1].time, tf);
    const start = rangeStart(id, end, this.e.tz());
    const want = start == null ? -Infinity : start - EDGE_BARS * tf.ms;
    let res: UntilResult = 'ok';
    if (feed.candles[0].time > want) {
      this.busy = id;
      this.e.changed();
      res = await feed.loadUntil(want, RANGE_MAX_BARS, () => my !== this.run);
      if (my !== this.run) return; // tombol lain / chart disentuh / pasar berganti
      this.busy = null;
      if (res === 'stale') {
        this.e.changed();
        return;
      }
    }
    if (res === 'cap') this.e.notify(`Loaded ${fmtNum(feed.candles.length, 0)} bars (limit). Use a larger timeframe for ${id}.`);
    else if (res === 'fail') this.e.notify("Couldn't load all older data. Showing what's loaded.");
    this.at = view.showFrom(start);
    this.active = id;
    this.e.applied();
    this.e.changed();
  }

  /** Pandangan berubah: bila bukan lagi hasil rentang yang diterapkan (digeser = offset kanan, di-zoom = jarak bar), padamkan sorotan.
   *  Lebar chart / sumbu harga berubah tidak mengubah keduanya, jadi sorotan bertahan. */
  private onVisible(bs: number, ro: number): void {
    const a = this.at;
    if (!a || this.active === null) return;
    if (Math.abs(ro - a.ro) > 0.6 || Math.abs(bs / a.bs - 1) > 0.02) {
      this.at = null;
      this.active = null;
      this.e.changed();
    }
  }
}
