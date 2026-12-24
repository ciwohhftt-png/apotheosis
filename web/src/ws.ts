import type { Tick } from './types';

export interface WsSpec {
  url: string;
  /** null = stream sudah dipilih lewat URL (Binance), tidak ada pesan subscribe. */
  sub: unknown;
  /** '' = tanpa ping klien (server yang ping, browser balas pong sendiri). */
  ping: string;
  pingMs: number;
  parse(msg: any): Tick[] | null;
}

export type WsState = 'connecting' | 'open' | 'closed';

/** WebSocket publik dengan sambung ulang otomatis dan heartbeat. */
export class WS {
  private sock: WebSocket | null = null;
  private retryT = 0;
  private pingT = 0;
  private backoff = 1000;
  private stopped = true;

  constructor(
    private spec: WsSpec,
    private onTicks: (t: Tick[]) => void,
    private onState: (s: WsState) => void,
  ) {}

  start(): void {
    this.stopped = false;
    this.connect();
  }

  /** Dipanggil saat app kembali ke depan: coba sambung sekarang juga kalau belum terbuka. */
  nudge(): void {
    if (this.stopped) return;
    if (this.sock && this.sock.readyState === WebSocket.OPEN) return;
    clearTimeout(this.retryT);
    this.backoff = 1000;
    this.connect();
  }

  stop(): void {
    this.stopped = true;
    clearTimeout(this.retryT);
    clearInterval(this.pingT);
    const s = this.sock;
    this.sock = null;
    if (s) {
      s.onopen = s.onmessage = s.onclose = s.onerror = null;
      try {
        s.close();
      } catch {
        /* abaikan */
      }
    }
  }

  private connect(): void {
    if (this.stopped) return;
    const old = this.sock;
    if (old) {
      old.onopen = old.onmessage = old.onclose = old.onerror = null;
      try {
        old.close();
      } catch {
        /* abaikan */
      }
    }
    clearInterval(this.pingT);
    this.onState('connecting');
    let s: WebSocket;
    try {
      s = new WebSocket(this.spec.url);
    } catch {
      this.onState('closed');
      this.scheduleRetry();
      return;
    }
    this.sock = s;
    s.onopen = () => {
      this.backoff = 1000;
      this.onState('open');
      try {
        if (this.spec.sub != null) s.send(JSON.stringify(this.spec.sub));
      } catch {
        /* abaikan */
      }
      this.pingT = window.setInterval(() => {
        if (s.readyState === WebSocket.OPEN && this.spec.ping) {
          try {
            s.send(this.spec.ping);
          } catch {
            /* abaikan */
          }
        }
      }, this.spec.pingMs);
    };
    s.onmessage = ev => {
      if (typeof ev.data !== 'string' || ev.data === 'pong') return;
      let j: any;
      try {
        j = JSON.parse(ev.data);
      } catch {
        return;
      }
      const t = this.spec.parse(j);
      if (t && t.length) this.onTicks(t);
    };
    s.onclose = () => {
      clearInterval(this.pingT);
      if (this.sock !== s) return;
      this.onState('closed');
      this.scheduleRetry();
    };
    s.onerror = () => {
      try {
        s.close();
      } catch {
        /* abaikan */
      }
    };
  }

  private scheduleRetry(): void {
    if (this.stopped) return;
    clearTimeout(this.retryT);
    this.retryT = window.setTimeout(() => this.connect(), this.backoff);
    this.backoff = Math.min(this.backoff * 2, 15000);
  }
}
