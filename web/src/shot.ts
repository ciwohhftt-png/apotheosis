/** Screenshot chart: foto 4K + bingkai ala snapshot TradingView, lalu diunduh. */

const SIZE = 3840; // sisi terpanjang foto chart (px)

/** Perbesar chart sesaat (CSS zoom) supaya canvas digambar ulang di 4K, foto, lalu pulihkan. */
export async function snap4k(el: HTMLElement, take: () => HTMLCanvasElement): Promise<HTMLCanvasElement> {
  const w = el.clientWidth;
  const h = el.clientHeight;
  const k = Math.max(1, SIZE / (Math.max(w, h) * (window.devicePixelRatio || 1)));
  const old = el.style.cssText;
  el.style.cssText += `;flex:none;width:${w}px;height:${h}px;zoom:${k}`;
  try {
    // tunggu ResizeObserver + gambar ulang
    for (let i = 0; i < 4; i++) await new Promise(r => requestAnimationFrame(r));
    return take();
  } finally {
    el.style.cssText = old;
  }
}

export interface Frame { date: string; title: string; bg: string; fg: string; border: string }

/** Baris tanggal di atas, lalu kotak bergaris berisi judul (simbol, interval, bursa) + chart. */
export function composeShot(chart: HTMLCanvasElement, f: Frame): HTMLCanvasElement {
  const u = Math.max(chart.width, chart.height) / 160; // satuan ukuran bingkai
  const pad = Math.round(u);
  const top = Math.round(u * 3);
  const head = Math.round(u * 3.2);
  const line = Math.max(2, Math.round(u / 8));
  const c = document.createElement('canvas');
  c.width = chart.width + 2 * (pad + line);
  c.height = top + head + chart.height + pad + 2 * line;
  const x = c.getContext('2d')!;
  x.fillStyle = f.bg;
  x.fillRect(0, 0, c.width, c.height);
  x.textBaseline = 'middle';
  x.fillStyle = f.fg;
  const font = (px: number): string => `${Math.round(px)}px system-ui, Roboto, sans-serif`;
  x.font = font(u * 1.4);
  x.fillText(f.date, pad, top / 2, c.width - 2 * pad);
  x.strokeStyle = f.border;
  x.lineWidth = line;
  x.strokeRect(pad + line / 2, top + line / 2, c.width - 2 * pad - line, head + chart.height + line);
  x.font = '600 ' + font(u * 1.5);
  x.fillText(f.title, pad + line + u, top + line + head / 2, chart.width - 2 * u);
  x.drawImage(chart, pad + line, top + line + head);
  return c;
}

/** Simpan sebagai file. Android: Galeri (Pictures/Apotheosis); Android < 10 memakai lembar bagikan. */
export async function saveShot(c: HTMLCanvasElement, name: string): Promise<'saved' | 'shared' | 'fail'> {
  const droid = (window as any).ApoAndroid;
  if (droid) {
    const b64 = c.toDataURL('image/png').split(',')[1];
    if (droid.saveImage?.(b64, name)) return 'saved';
    return droid.shareImage?.(b64, name, '') ? 'shared' : 'fail';
  }
  const blob = await new Promise<Blob | null>(ok => c.toBlob(ok, 'image/png'));
  if (!blob) return 'fail';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  return 'saved';
}

const CHUNK = 768 * 1024;

const b64 = (b: Blob): Promise<string> =>
  new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(',')[1]);
    r.onerror = () => no(r.error);
    r.readAsDataURL(b);
  });

/** Simpan video. Android: Movies/Apotheosis, dikirim bertahap lewat jembatan supaya memori tidak meledak. */
export async function saveVideo(v: Blob, name: string): Promise<boolean> {
  const droid = (window as any).ApoAndroid;
  if (droid) {
    if (!droid.beginVideo?.(name)) return false;
    let ok = false;
    try {
      let i = 0;
      while (i < v.size && droid.appendVideo(await b64(v.slice(i, i + CHUNK)))) i += CHUNK;
      ok = i >= v.size;
    } finally {
      ok = droid.endVideo(ok) && ok;
    }
    return ok;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(v);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return true;
}
