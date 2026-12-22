/**
 * Zoom seluruh tampilan seperti di browser (10%-300%) lewat <meta viewport> (lihat layout.ts; CSS zoom membuat sentuh chart meleset).
 * Nilai ekstrem harus dikonfirmasi, kalau tidak kembali sendiri: tombol bisa jadi terlalu kecil/besar untuk dipakai.
 */
import { setViewportZoom } from './layout';
import { h } from './util';

/* CONFIG */
const STEPS = [10, 25, 33, 50, 67, 75, 80, 90, 100, 110, 125, 150, 175, 200, 250, 300];
const SAFE_MIN = 50; // di luar rentang aman ini perlu konfirmasi
const SAFE_MAX = 200;
const REVERT_S = 10;

export const clampZoom = (z: unknown): number => (typeof z === 'number' && STEPS.includes(z) ? z : 100);

export class Zoom {
  private cur: number;
  private timer = 0;
  private box: HTMLElement | null = null;

  /** `keep` menyimpan nilai yang sudah pasti; nilai yang belum dikonfirmasi tidak pernah disimpan. */
  constructor(private saved: number, private readonly keep: (z: number) => void, private readonly changed: () => void) {
    this.cur = saved;
    setViewportZoom(saved);
  }

  get value(): number {
    return this.cur;
  }

  get pending(): boolean {
    return this.box !== null;
  }

  step(dir: 1 | -1): void {
    const next = STEPS[STEPS.indexOf(this.cur) + dir];
    if (next !== undefined) this.set(next);
  }

  set(z: number): void {
    this.close();
    this.cur = z;
    setViewportZoom(z);
    if (z >= SAFE_MIN && z <= SAFE_MAX) this.commit();
    else this.ask();
    this.changed();
  }

  revert(): void {
    this.set(this.saved);
  }

  private commit(): void {
    this.saved = this.cur;
    this.keep(this.cur);
  }

  private close(): void {
    clearInterval(this.timer);
    this.box?.remove();
    this.box = null;
  }

  private ask(): void {
    let left = REVERT_S;
    const count = h('b', null, String(left));
    this.box = h(
      'div',
      { class: 'zoom-ask', role: 'alertdialog' },
      h('span', null, `Zoom ${this.cur}% · `, count),
      h('button', { class: 'zoom-keep', onClick: () => (this.close(), this.commit()) }, 'Keep'),
      h('button', { onClick: () => this.revert() }, 'Revert'),
    );
    document.body.append(this.box);
    this.timer = window.setInterval(() => {
      count.textContent = String(--left);
      if (left <= 0) this.revert();
    }, 1000);
  }
}
