/** Screenshot chart (F11): foto LWC + judul; dibagikan lewat jembatan Android, Web Share, atau diunduh. */

/** Tempel baris judul di atas foto chart. */
export function composeShot(chart: HTMLCanvasElement, title: string, bg: string, fg: string): HTMLCanvasElement {
  const bar = Math.max(28, Math.round(chart.width * 0.05));
  const c = document.createElement('canvas');
  c.width = chart.width;
  c.height = chart.height + bar;
  const x = c.getContext('2d')!;
  x.fillStyle = bg;
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = fg;
  x.font = `600 ${Math.round(bar * 0.45)}px system-ui, Roboto, sans-serif`;
  x.textBaseline = 'middle';
  x.fillText(title, Math.round(bar * 0.35), bar / 2, c.width - bar * 0.7);
  x.drawImage(chart, 0, bar);
  return c;
}

/** 'shared' = sheet bagikan terbuka (atau dibatalkan pengguna); 'saved' = diunduh sebagai file. */
export async function sendShot(c: HTMLCanvasElement, name: string, text: string): Promise<'shared' | 'saved' | 'fail'> {
  const droid = (window as any).ApoAndroid;
  if (droid?.shareImage) return droid.shareImage(c.toDataURL('image/png').split(',')[1], name, text) ? 'shared' : 'fail';
  const blob = await new Promise<Blob | null>(ok => c.toBlob(ok, 'image/png'));
  if (!blob) return 'fail';
  const file = new File([blob], name, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Apotheosis', text });
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'shared';
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  return 'saved';
}
