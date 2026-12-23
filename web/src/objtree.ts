/** Object Tree (F10): daftar gambar simbol aktif (terbaru di atas) + indikator yang menyala. Dipakai panel kanan laptop dan sheet di HP. */
import type { Drawing } from './draw';
import type { DrawController } from './drawui';
import { TOOLS } from './drawui';
import type { IndCfg, IndKey } from './indicators';
import { IND_META, paramsOf } from './ind2';
import { ico } from './ui';
import { fmtNum, h } from './util';

export interface TreeCtx {
  draw: DrawController;
  dec(): number;
  ind(): IndCfg;
  removeInd(key: IndKey | 'script'): void;
  editInd(): void;
  /** Gambar dipilih dari daftar (HP: tutup sheet + buka toolbar gambar). */
  picked?(id: string): void;
}

export class ObjTree {
  readonly el = h('div', { class: 'otree hide' });

  constructor(private c: TreeCtx) {}

  render(): void {
    const { draw } = this.c;
    const items = [...draw.store.items].reverse();
    const ind = this.c.ind();
    const inds: Array<[IndKey | 'script', string]> = [];
    if (ind.ema) inds.push(['ema', `EMA ${ind.emaLens.join(', ')}`]);
    if (ind.sma) inds.push(['sma', `SMA ${ind.smaLens.join(', ')}`]);
    if (ind.bb) inds.push(['bb', `BB ${ind.bbLen} ${ind.bbMult}`]);
    if (ind.vwap) inds.push(['vwap', 'VWAP']);
    if (ind.rsi) inds.push(['rsi', `RSI ${ind.rsiLen}`]);
    if (ind.stoch) inds.push(['stoch', `Stoch ${ind.k} ${ind.smooth} ${ind.d}`]);
    if (ind.macd) inds.push(['macd', `MACD ${ind.macdFast} ${ind.macdSlow} ${ind.macdSignal}`]);
    if (ind.atr) inds.push(['atr', `ATR ${ind.atrLen}`]);
    for (const m of IND_META) if (ind[m.key]) inds.push([m.key, `${m.name} ${paramsOf(m, ind.p?.[m.key]).join(' ')}`.trim()]);
    if (ind.scriptOn && ind.script) inds.push(['script', `Script: ${ind.script}`]);
    const btn = (label: string, icon: string, fn: () => void, on = false) => h('button', { class: 'ot-b' + (on ? ' on' : ''), 'aria-label': label, title: label, onClick: () => (fn(), this.render()) }, ico(icon, 18));
    const row = (d: Drawing) => {
      const t = TOOLS.find(x => x.kind === d.kind)!;
      const name = d.kind === 'text' || d.kind === 'note' ? d.txt || t.label
        : d.kind === 'sticker' ? `${d.txt || ''} ${t.label}`.trim()
        : d.kind === 'long' || d.kind === 'short' ? `${t.label} position` : t.label;
      const price = d.kind === 'vline' || d.kind === 'sticker' || d.kind === 'note' ? '' : fmtNum(d.pts[0].p, this.c.dec());
      return h(
        'div',
        { class: 'ot-row' + (draw.layer.sel === d.id ? ' sel' : '') + (d.hide ? ' dim' : '') },
        h('button', { class: 'ot-name', onClick: () => { draw.select(d.id); this.render(); this.c.picked?.(d.id); } }, ico(t.icon, 18), h('span', null, name), h('small', null, price)),
        btn('Drawing settings', 'gear', () => { draw.select(d.id); draw.openSettings(d.id); }),
        btn(d.hide ? 'Show' : 'Hide', d.hide ? 'eyeoff' : 'eye', () => draw.toggle(d.id, 'hide'), !!d.hide),
        btn(d.lock ? 'Unlock' : 'Lock', d.lock ? 'lock' : 'unlock', () => draw.toggle(d.id, 'lock'), !!d.lock),
        btn('Delete', 'trash', () => draw.removeById(d.id)),
      );
    };
    this.el.replaceChildren(
      h('div', { class: 'ot-h' }, 'Drawings'),
      ...(items.length ? items.map(row) : [h('div', { class: 'ot-empty' }, 'No drawings on this symbol')]),
      h('div', { class: 'ot-h' }, 'Indicators'),
      ...(inds.length
        ? inds.map(([k, name]) => h('div', { class: 'ot-row' }, h('button', { class: 'ot-name', onClick: () => this.c.editInd() }, ico('tvind', 18), h('span', null, name)), btn(`Remove ${name}`, 'trash', () => this.c.removeInd(k))))
        : [h('div', { class: 'ot-empty' }, 'No indicators')]),
    );
  }
}
