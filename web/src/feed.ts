import { EXCHANGES } from './exchanges';
import { barStartFor, nextStart } from './tf';
import type { Candle, Market, TF, Tick } from './types';
import { WS } from './ws';

export type FeedStatus = 'loading' | 'live' | 'poll' | 'error';
/** Hasil loadUntil: ok = tercapai; done = riwayat habis; cap = batas bar; fail = gagal berulang; stale = pasar/TF berganti; cancel = dibatalkan. */
export type UntilResult = 'ok' | 'done' | 'cap' | 'fail' | 'stale' | 'cancel';

/**
 * Sumber candle: halaman awal + halaman lama (geser ke kiri) + live.
 * Live = tick dari WebSocket (trade) memperbarui bar berjalan, ditambah polling REST 3 bar terakhir
 * sebagai sumber otoritatif (dan satu-satunya sumber kalau WebSocket mati).
 */
export class Feed {
  candles: Candle[] = [];
  market: Market | null = null;
  tf: TF | null = null;
  status: FeedStatus = 'loading';

  onReset: (c: Candle[]) => void = () => {};
  onRefresh: (c: Candle[]) => void = () => {};
  onUpdate: (c: Candle, isNew: boolean) => void = () => {};
  onPrepend: (c: Candle[], added: number) => void = () => {};
  onStatus: (s: FeedStatus, msg?: string) => void = () => {};

  private gen = 0;
  private ws: WS | null = null;
  private wsOpen = false;
  private pollT = 0;
  private openT = 0;
  private older: 'idle' | 'busy' | 'done' = 'idle';
  private olderAfter = 0;
  private lastTickAt = 0;
  /** REST awal gagal, chart hidup dari tick WS saja (D-02) sampai REST pulih. */
  private wsOnly = false;
  private statusT = 0;
  private lastFullTry = 0;
  private failing = false;
  /** open() terakhir gagal (bukan poll): pulih lewat retry/online, bukan poll. */
  private openFailed = false;
  /** Candle lama (TF sebelumnya, simbol sama) masih tampil menunggu muatan baru: jangan muat-lama/live ke data itu. */
  private staleData = false;
  private notified = 0;
  private needRefresh = false;
  private flushQueued = false;
  private hiddenAt = 0;

  constructor() {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.hiddenAt = Date.now();
      else this.onVisible();
    });
    // Koneksi kembali: coba muat lagi sekarang juga, jangan tunggu timer retry.
    window.addEventListener('online', () => {
      if (this.openFailed && this.market && this.tf) void this.open(this.market, this.tf, true);
    });
  }

  async open(m: Market, tf: TF, retry = false): Promise<void> {
    // Simbol sama (ganti TF / muat ulang): pertahankan candle lama sampai data baru
    // benar-benar datang, supaya offline tidak mengosongkan chart. Simbol beda: kosongkan,
    // jangan tampilkan candle simbol lama di bawah nama simbol baru.
    const keep = !!(this.market && this.candles.length && this.market.ex === m.ex && this.market.id === m.id && this.market.type === m.type);
    this.stop();
    const gen = ++this.gen;
    this.market = m;
    this.tf = tf;
    if (!keep) {
      this.candles = [];
      this.notified = 0;
    }
    this.staleData = keep;
    this.wsOnly = false;
    this.lastTickAt = 0;
    this.needRefresh = false;
    this.older = 'idle';
    this.olderAfter = 0;
    if (!retry) {
      this.failing = false;
      this.openFailed = false;
    }
    if (!keep) this.onReset([]);
    // Retry: pesan error/offline yang sedang tampil jangan ditimpa "Loading…" tiap percobaan.
    // Offline diketahui di muka: tampilkan pesan offline nyata segera, fetch tetap dicoba.
    if (retry && this.status === 'error') {
      if (!navigator.onLine) this.setStatus('error', offlineMsg(keep));
    } else if (!navigator.onLine) {
      this.setStatus('error', offlineMsg(keep));
    } else {
      this.setStatus('loading');
    }
    try {
      const cs = clean(await EXCHANGES[m.ex].candles(m, tf, {}));
      if (gen !== this.gen) return;
      if (!cs.length) throw new Error('Tidak ada data candle');
      this.candles = cs;
      this.notified = cs.length;
      this.staleData = false;
      this.failing = false;
      this.openFailed = false;
      this.onReset(cs);
      this.startLive(gen);
    } catch (e: any) {
      if (gen !== this.gen) return;
      this.failing = true;
      this.openFailed = true;
      this.setStatus('error', navigator.onLine ? `${String(e?.message || e)}${keep ? ' — showing previous data,' : ' —'} retrying automatically` : offlineMsg(keep));
      // D-02: REST gagal (mis. geo-block) tapi WS bursa yang sama sering
      // tetap mengalir. Tanpa candle sama sekali, nyalakan WS sekarang:
      // tick pertama menanam bar berjalan (onTicks) dan chart hidup,
      // polling REST tetap mencoba memulihkan riwayat. Dengan data lama
      // (keep/ganti TF) jangan campur tick TF baru ke candle lama.
      if (!this.candles.length && navigator.onLine) {
        this.wsOnly = true;
        this.lastFullTry = Date.now();
        this.startLive(gen);
      }
      this.openT = window.setTimeout(() => {
        // WS sudah memberi data: jangan bunuh soket tiap 4 dtk; pemulihan
        // riwayat penuh dicoba dari doPoll saat REST menjawab lagi.
        if (gen === this.gen && !(this.wsOnly && this.candles.length && !this.staleData)) void this.open(m, tf, true);
      }, 4000);
    }
  }

  stop(): void {
    clearTimeout(this.pollT);
    clearTimeout(this.openT);
    clearInterval(this.statusT);
    if (this.ws) this.ws.stop();
    this.ws = null;
    this.wsOpen = false;
  }

  /** Muat halaman candle yang lebih lama (dipanggil saat pengguna menggeser mendekati ujung kiri). */
  async loadOlder(): Promise<void> {
    const m = this.market;
    const tf = this.tf;
    if (!m || !tf || !this.candles.length || this.staleData) return; // candle TF lama: jangan sambung halaman TF baru ke situ
    if (this.older !== 'idle' || Date.now() < this.olderAfter) return;
    const gen = this.gen;
    this.older = 'busy';
    try {
      const before = this.candles[0].time;
      const cs = await EXCHANGES[m.ex].candles(m, tf, { before });
      if (gen !== this.gen) return;
      const fresh = clean(cs).filter(c => c.time < before);
      if (!fresh.length) {
        this.older = 'done';
        return;
      }
      this.candles = fresh.concat(this.candles);
      this.notified = this.candles.length;
      this.older = 'idle';
      this.onPrepend(this.candles, fresh.length);
    } catch {
      if (gen === this.gen) {
        this.older = 'idle';
        this.olderAfter = Date.now() + 2000;
      }
    }
  }

  /**
   * Muat halaman lama berulang sampai bar tertua <= untilMs (tombol rentang F7). Berhenti lebih awal bila: riwayat habis ('done'),
   * jumlah bar >= maxBars ('cap'), 3x gagal beruntun ('fail'), pasar/TF berganti ('stale') atau cancelled() true ('cancel').
   * Tiap halaman tetap lewat onPrepend (pandangan chart dipertahankan), jadi hasil sebagian tidak hilang bila berhenti di tengah.
   */
  async loadUntil(untilMs: number, maxBars: number, cancelled: () => boolean): Promise<UntilResult> {
    const gen = this.gen;
    let fails = 0;
    for (;;) {
      if (gen !== this.gen || !this.candles.length) return 'stale';
      if (cancelled()) return 'cancel';
      if (this.candles[0].time <= untilMs) return 'ok';
      if (this.exhausted()) return 'done';
      if (this.candles.length >= maxBars) return 'cap';
      // loadOlder lain (dipicu geser chart) sedang jalan, atau masa tunggu setelah gagal: tunggu, lalu cek ulang semuanya
      const wait = this.older === 'busy' ? 40 : this.olderAfter - Date.now();
      if (wait > 0) {
        await new Promise(r => setTimeout(r, Math.min(wait, 500)));
        continue;
      }
      const n0 = this.candles.length;
      await this.loadOlder();
      if (gen !== this.gen) return 'stale';
      if (this.candles.length > n0 || this.exhausted()) fails = 0;
      else if (++fails >= 3) return 'fail';
    }
  }

  /** Riwayat lama habis (halaman terakhir kosong). Lewat metode supaya TS tidak menyempitkan this.older melewati await. */
  private exhausted(): boolean {
    return this.older === 'done';
  }

  /* --------------------------- live --------------------------- */

  private startLive(gen: number): void {
    const m = this.market!;
    const spec = EXCHANGES[m.ex].ws(m);
    this.ws = new WS(
      spec,
      t => this.onTicks(t, gen),
      s => {
        if (gen !== this.gen) return;
        this.wsOpen = s === 'open';
        this.refreshStatus();
      },
    );
    this.ws.start();
    this.schedulePoll(gen, 1500);
    // D-08 watchdog: label live gugur sendiri bila tick berhenti mengalir,
    // walau soket masih terbuka dan polling masih jalan.
    clearInterval(this.statusT);
    this.statusT = window.setInterval(() => { if (gen === this.gen) this.refreshStatus(); }, 5000);
  }

  private schedulePoll(gen: number, ms: number): void {
    clearTimeout(this.pollT);
    this.pollT = window.setTimeout(() => void this.doPoll(gen), ms);
  }

  private async doPoll(gen: number): Promise<void> {
    const m = this.market;
    const tf = this.tf;
    if (gen !== this.gen || !m || !tf) return;
    if (document.hidden) {
      this.schedulePoll(gen, 3000);
      return;
    }
    const t0 = Date.now();
    try {
      const cs = await EXCHANGES[m.ex].candles(m, tf, { limit: 3 });
      if (gen !== this.gen) return;
      this.failing = false;
      this.merge(cs, t0);
      this.refreshStatus();
      // REST menjawab lagi sesudah mode WS-saja: muat riwayat penuh sekali
      // (cooldown 30 dtk supaya tidak berputar bila muatan penuh gagal).
      if (this.wsOnly && this.candles.length < 50 && Date.now() - this.lastFullTry > 30000) {
        this.lastFullTry = Date.now();
        void this.open(m, tf, true);
        return;
      }
    } catch (e: any) {
      if (gen !== this.gen) return;
      this.failing = true;
      // Tick WS yang masih mengalir = data hidup; kegagalan polling saja
      // tidak boleh menimpa label live jadi error (D-02/D-08).
      if (this.tickFlowing()) this.refreshStatus();
      else this.setStatus('error', String(e?.message || e));
    }
    this.schedulePoll(gen, this.failing ? 5000 : this.wsOpen ? 4000 : 1800);
  }

  private onTicks(ticks: Tick[], gen: number): void {
    if (gen !== this.gen || !this.tf || this.staleData) return;
    const tf = this.tf;
    const cs = this.candles;
    // D-02: belum ada candle (REST gagal) -- tick sah pertama menanam bar
    // berjalan supaya chart tidak kosong selama WS mengalir.
    if (!cs.length) {
      const t = ticks.find(x => x.price > 0 && isFinite(x.size) && x.size >= 0 && x.time <= Date.now() + Math.max(120000, tf.ms || 0));
      if (!t) return;
      cs.push({ time: barStartFor(t.time, t.time, tf), open: t.price, high: t.price, low: t.price, close: t.price, volume: t.size });
      this.notified = 1;
      this.lastTickAt = Date.now();
      this.openFailed = false;
      clearTimeout(this.openT);
      this.onReset(cs);
      this.refreshStatus();
      return;
    }
    let touched = false;
    for (const t of ticks) {
      if (!(t.price > 0) || !isFinite(t.size) || t.size < 0 || t.time > Date.now() + Math.max(120000, tf.ms || 0)) continue; // tick rusak/masa depan jangan meracuni feed
      const last = cs[cs.length - 1];
      if (t.time < last.time) continue; // trade lama
      touched = true;
      this.lastTickAt = Date.now();
      if (t.time >= nextStart(last.time, tf)) {
        cs.push({ time: barStartFor(t.time, last.time, tf), open: t.price, high: t.price, low: t.price, close: t.price, volume: t.size });
      } else {
        last.close = t.price;
        if (t.price > last.high) last.high = t.price;
        if (t.price < last.low) last.low = t.price;
        last.volume += t.size;
      }
    }
    if (touched) { this.queueFlush(); this.refreshStatus(); }
  }

  /** Gabungkan candle dari REST (otoritatif) ke data lokal. */
  private merge(remote: Candle[], t0: number): void {
    const cs = this.candles;
    if (!cs.length) return;
    let changed = false;
    for (const r of remote) {
      const lastIdx = cs.length - 1;
      if (r.time > cs[lastIdx].time) {
        cs.push({ ...r });
        changed = true;
        continue;
      }
      let i = lastIdx;
      while (i >= 0 && cs[i].time > r.time) i--;
      if (i < 0) continue;
      if (cs[i].time !== r.time) {
        // bar yang hilang di tengah (lompatan tick melewati batas grup): sisipkan, chart gambar ulang
        cs.splice(i + 1, 0, { ...r });
        changed = true;
        this.needRefresh = true;
        continue;
      }
      const l = cs[i];
      if (i === lastIdx && this.lastTickAt > t0) {
        // ada tick yang lebih baru dari permintaan ini: pertahankan close lokal, lebarkan high/low
        const hi = Math.max(r.high, l.high);
        const lo = Math.min(r.low, l.low);
        const vol = Math.max(r.volume, l.volume);
        if (l.open !== r.open || l.high !== hi || l.low !== lo || l.volume !== vol) changed = true;
        l.open = r.open;
        l.high = hi;
        l.low = lo;
        l.volume = vol;
      } else if (l.open !== r.open || l.high !== r.high || l.low !== r.low || l.close !== r.close || l.volume !== r.volume) {
        Object.assign(l, r);
        changed = true;
        if (i < lastIdx) this.needRefresh = true; // bar lama berubah: chart perlu setData ulang
      }
    }
    if (changed) this.queueFlush();
  }

  private queueFlush(): void {
    if (this.flushQueued) return;
    this.flushQueued = true;
    const run = () => {
      this.flushQueued = false;
      this.flush();
    };
    if (document.hidden) setTimeout(run, 250);
    else requestAnimationFrame(run);
  }

  private flush(): void {
    const cs = this.candles;
    const n = cs.length;
    if (!n) return;
    if (this.needRefresh) {
      this.needRefresh = false;
      this.notified = n;
      this.onRefresh(cs);
      return;
    }
    if (n > this.notified) {
      if (this.notified > 0) this.onUpdate(cs[this.notified - 1], false);
      for (let i = this.notified; i < n; i++) this.onUpdate(cs[i], true);
    } else {
      this.onUpdate(cs[n - 1], false);
    }
    this.notified = n;
  }

  private onVisible(): void {
    const tf = this.tf;
    const m = this.market;
    if (!tf || !m) return;
    const away = Date.now() - this.hiddenAt;
    if (this.hiddenAt && away > Math.max(60000, tf.ms * 2)) {
      void this.open(m, tf); // terlalu lama di latar belakang: muat ulang supaya tidak bolong
      return;
    }
    clearTimeout(this.pollT);
    void this.doPoll(this.gen);
    if (this.ws) this.ws.nudge();
  }

  /** Tick WS benar-benar mengalir baru-baru ini (bukan sekadar soket terbuka). */
  private tickFlowing(): boolean {
    return this.wsOpen && this.lastTickAt > 0 && Date.now() - this.lastTickAt < 15000;
  }

  private refreshStatus(): void {
    // D-08: 'live' hanya bila pesan WS mengalir <15 dtk terakhir. Soket
    // terbuka tanpa tick (mis. Binance perp 0 pesan) = 'poll' selama
    // polling sehat; polling gagal + tick basi = 'error'.
    if (this.tickFlowing()) this.setStatus('live');
    else if (this.failing && this.openFailed && !this.candles.length) this.setStatus('error');
    else if (this.failing) this.setStatus('error'); // termasuk wsOnly: WS+REST sama-sama mati = error jujur
    else if (this.candles.length) this.setStatus('poll');
  }

  private setStatus(s: FeedStatus, msg?: string): void {
    if (this.status === s && !msg) return;
    this.status = s;
    this.onStatus(s, msg);
  }
}

function offlineMsg(keep: boolean): string {
  return `offline — no internet connection.${keep ? ' Showing previous data.' : ''} Retrying automatically.`;
}

/** Urut naik + tanpa duplikat waktu (hasil agregasi/paging tidak boleh menggeser bar yang sudah ada). */
function clean(cs: Candle[]): Candle[] {
  const out: Candle[] = [];
  for (const c of [...cs].sort((a, b) => a.time - b.time)) {
    if (out.length && out[out.length - 1].time === c.time) out[out.length - 1] = c;
    else out.push(c);
  }
  return out;
}
