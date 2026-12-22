/**
 * Perekam grafik: hanya kanvas pane chart (candle, indikator, gambar) yang disusun lalu dikodekan ke MP4.
 * Tombol, legenda, dan sumbu tidak ikut karena tidak pernah disalin.
 * Waktu video = nomor frame / REC_FPS (bukan jam asli), jadi hasilnya selalu 120 fps rata walau HP lambat.
 */
import { ArrayBufferTarget, Muxer } from 'mp4-muxer';

export const REC_FPS = 120;
export const REC_MAX_S = 180;
const SIZES = [1, 0.75, 0.5];
const CODECS: Array<['avc' | 'vp9', string]> = [
  ['avc', 'avc1.640034'],
  ['avc', 'avc1.640033'],
  ['avc', 'avc1.4d0034'],
  ['avc', 'avc1.42003e'],
  ['vp9', 'vp09.00.51.08'],
  ['vp9', 'vp09.00.41.08'],
];

export interface RecSource {
  /** Per pane (atas ke bawah): kanvas yang ditumpuk. */
  panes(): HTMLCanvasElement[][];
  bg(): string;
  line(): string;
}

const even = (v: number): number => Math.max(2, Math.floor(v / 2) * 2);

export class Recorder {
  frames = 0;
  private failed = false;

  private constructor(
    private readonly src: RecSource,
    private readonly canvas: HTMLCanvasElement,
    private readonly muxer: Muxer<ArrayBufferTarget>,
    private readonly enc: VideoEncoder,
  ) {}

  /** null = perangkat tidak bisa mengodekan video. */
  static async create(src: RecSource): Promise<Recorder | null> {
    if (typeof VideoEncoder === 'undefined') return null;
    const [w0, h0] = Recorder.size(src.panes());
    if (!w0 || !h0) return null;
    for (const k of SIZES) {
      const width = even(w0 * k);
      const height = even(h0 * k);
      const bitrate = Math.round(Math.min(60e6, Math.max(20e6, width * height * REC_FPS * 0.12)));
      for (const [kind, codec] of CODECS) {
        const cfg: VideoEncoderConfig = { codec, width, height, bitrate, framerate: REC_FPS, latencyMode: 'quality' };
        if (kind === 'avc') cfg.avc = { format: 'avc' };
        try {
          if (!(await VideoEncoder.isConfigSupported(cfg)).supported) continue;
        } catch {
          continue;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const muxer = new Muxer({ target: new ArrayBufferTarget(), video: { codec: kind, width, height, frameRate: REC_FPS }, fastStart: 'in-memory' });
        let rec: Recorder | null = null;
        const enc = new VideoEncoder({
          output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
          error: () => {
            if (rec) rec.failed = true;
          },
        });
        enc.configure(cfg);
        rec = new Recorder(src, canvas, muxer, enc);
        return rec;
      }
    }
    return null;
  }

  private static size(panes: HTMLCanvasElement[][]): [number, number] {
    let w = 0;
    let h = 0;
    for (const [base] of panes) {
      if (!base) continue;
      w = Math.max(w, base.width);
      h += base.height + (h ? Recorder.gap() : 0);
    }
    return [w, h];
  }

  private static gap(): number {
    return Math.max(1, Math.round(window.devicePixelRatio || 1));
  }

  get seconds(): number {
    return this.frames / REC_FPS;
  }

  get broken(): boolean {
    return this.failed || this.enc.state === 'closed';
  }

  /** Salin chart yang sedang tampil sebagai satu frame. */
  async frame(): Promise<void> {
    if (this.broken) return;
    const panes = this.src.panes();
    const [w, h] = Recorder.size(panes);
    const c = this.canvas;
    const x = c.getContext('2d', { alpha: false })!;
    x.imageSmoothingQuality = 'high';
    x.fillStyle = this.src.bg();
    x.fillRect(0, 0, c.width, c.height);
    // ukuran chart bisa berubah di tengah rekaman (putar layar): pas-kan ke ukuran video awal
    const k = Math.min(c.width / w, c.height / h);
    const k1 = k > 0.99 && k < 1.01 ? 1 : k;
    let y = 0;
    for (const layers of panes) {
      const base = layers[0];
      if (!base) continue;
      if (y) {
        x.fillStyle = this.src.line();
        x.fillRect(0, y * k1, c.width, Recorder.gap() * k1);
        y += Recorder.gap();
      }
      for (const l of layers) if (l.width && l.height) x.drawImage(l, 0, y * k1, l.width * k1, l.height * k1);
      y += base.height;
    }
    const us = 1e6 / REC_FPS;
    const vf = new VideoFrame(c, { timestamp: Math.round(this.frames * us), duration: Math.round(us) });
    this.enc.encode(vf, { keyFrame: this.frames % (REC_FPS * 2) === 0 });
    vf.close();
    this.frames++;
    while (this.enc.encodeQueueSize > 4 && !this.broken) await new Promise(r => setTimeout(r, 4));
  }

  async finish(): Promise<Blob | null> {
    if (this.broken || !this.frames) return null;
    try {
      await this.enc.flush();
      this.enc.close();
      this.muxer.finalize();
      return new Blob([this.muxer.target.buffer], { type: 'video/mp4' });
    } catch {
      return null;
    }
  }
}
