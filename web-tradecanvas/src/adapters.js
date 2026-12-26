// Adapter publik 4 bursa (Binance, Bybit, Bitget, OKX) spot & perp via
// interface DataAdapter TradeCanvas. Tanpa API key, tanpa order.
// Simbol internal: "BINANCE:BTCUSDT.P" (perp), "BINANCE:BTCUSDT" (spot), dst.
const TF_OKX = {'1m':'1m','3m':'3m','5m':'5m','15m':'15m','30m':'30m','1h':'1H','2h':'2H','4h':'4H','6h':'6H','12h':'12H','1d':'1D','1w':'1W','1M':'1M'};
const TF_BG_MIX = {'1m':'1m','3m':'3m','5m':'5m','15m':'15m','30m':'30m','1h':'1H','4h':'4H','6h':'6H','12h':'12H','1d':'1D','1w':'1W','1M':'1M'};
const TF_BG_SPOT = {'1m':'1min','5m':'5min','15m':'15min','30m':'30min','1h':'1h','4h':'4h','6h':'6h','12h':'12h','1d':'1day','1w':'1week'};
const TF_BYBIT = {'1m':'1','3m':'3','5m':'5','15m':'15','30m':'30','1h':'60','2h':'120','4h':'240','6h':'360','12h':'720','1d':'D','1w':'W','1M':'M'};
const TF_BINANCE = {'1m':'1m','3m':'3m','5m':'5m','15m':'15m','30m':'30m','1h':'1h','2h':'2h','4h':'4h','6h':'6h','12h':'12h','1d':'1d','1w':'1w','1M':'1M'};

export const EXCHANGES = ['BINANCE','BYBIT','BITGET','OKX'];
export const EX_LABEL = {BINANCE:'Binance', BYBIT:'Bybit', BITGET:'Bitget', OKX:'OKX'};

export function parseSym(s){
  const m = /^(BINANCE|BYBIT|BITGET|OKX):([A-Z0-9]+?)(USDT|USDC)(\.P)?$/i.exec(s||'');
  if(!m) return null;
  return {ex:m[1].toUpperCase(), base:m[2].toUpperCase(), quote:m[3].toUpperCase(), perp:!!m[4]};
}
export function symKey(s){ const p=parseSym(s); return p?`${p.ex}:${p.base}${p.quote}${p.perp?'.P':''}`:null; }

const RELAY = typeof location!=='undefined' && new URLSearchParams(location.search).get('relay')==='1';
// Di APK WebView origin-nya https://apotheosis.local/ dan host lain diblok
// Gateway native; REST wajib lewat proxy /x/<alias>/ (allowlist Gateway:
// okx /api/v5/, bitget /api/v2/, binance /api/v3/, binancef /fapi/v1/,
// bybit /v5/ — persis path adapter ini, status HTTP geo-block diteruskan).
// WebSocket tetap langsung wss ke bursa. Di browser biasa: endpoint publik.
const APK = typeof location!=='undefined' && location.hostname==='apotheosis.local';
const HTTP = APK ? {
  OKX: '/x/okx', BITGET: '/x/bitget', BINANCE_SPOT: '/x/binance',
  BINANCE_PERP: '/x/binancef', BYBIT: '/x/bybit',
} : {
  OKX: RELAY ? '/relay/okx' : 'https://www.okx.com',
  BITGET: RELAY ? '/relay/bitget' : 'https://api.bitget.com',
  BINANCE_SPOT: RELAY ? '/relay/binance-spot' : 'https://api.binance.com',
  BINANCE_PERP: RELAY ? '/relay/binance-perp' : 'https://fapi.binance.com',
  BYBIT: RELAY ? '/relay/bybit' : 'https://api.bybit.com',
};
const WS = {
  OKX: RELAY ? `ws://${location.host}/relay-ws/okx` : 'wss://ws.okx.com/ws/v5/public',
  BITGET: RELAY ? `ws://${location.host}/relay-ws/bitget` : 'wss://ws.bitget.com/v2/ws/public',
  BINANCE_SPOT: RELAY ? `ws://${location.host}/relay-ws/binance-spot` : 'wss://stream.binance.com:9443/ws',
  BINANCE_PERP: RELAY ? `ws://${location.host}/relay-ws/binance-perp` : 'wss://fstream.binance.com/ws',
  BYBIT_SPOT: RELAY ? `ws://${location.host}/relay-ws/bybit-spot` : 'wss://stream.bybit.com/v5/public/spot',
  BYBIT_PERP: RELAY ? `ws://${location.host}/relay-ws/bybit-perp` : 'wss://stream.bybit.com/v5/public/linear',
};
const bar = a => ({time:+a[0], open:+a[1], high:+a[2], low:+a[3], close:+a[4], volume:+a[5]||0});

async function getJson(url, label){
  let r;
  try{ r = await fetch(url); }
  catch(e){ throw new Error(`${label} tidak terjangkau (${e.message||e})`); }
  if(!r.ok) throw new Error(`${label} HTTP ${r.status}`);
  return r.json();
}

// Cache geo-block: sesudah HTTP 451/403, bursa itu tidak dihantam berulang
// (polling/watchlist) selama 5 menit; error jujur yang sama tetap dilempar.
// Tombol Coba lagi membersihkan cache (clearGeoBlockCache) untuk cek ulang nyata.
const GEO_BLOCK_MS = 5*60*1000;
const geoBlocked = {}; // ex -> {until, message}
function geoCheck(p){
  const g = geoBlocked[p.ex];
  if(g && Date.now() < g.until) throw new Error(g.message);
}
function geoRecord(p, e){
  if(/HTTP (451|403)/.test(String(e.message||e)))
    geoBlocked[p.ex] = {until:Date.now()+GEO_BLOCK_MS, message:String(e.message||e)};
}
export function clearGeoBlockCache(){ for(const k of Object.keys(geoBlocked)) delete geoBlocked[k]; }

async function history(p, tf, limit, before){
  geoCheck(p);
  try{ return await historyRaw(p, tf, limit, before); }
  catch(e){ geoRecord(p,e); throw e; }
}
async function historyRaw(p, tf, limit, before){
  const lim = Math.min(limit||300, 1000);
  if(p.ex==='OKX'){
    const inst = `${p.base}-${p.quote}${p.perp?'-SWAP':''}`, b = TF_OKX[tf]||'15m';
    let url = `${HTTP.OKX}/api/v5/market/candles?instId=${inst}&bar=${b}&limit=${Math.min(lim,300)}`;
    if(before) url = `${HTTP.OKX}/api/v5/market/history-candles?instId=${inst}&bar=${b}&limit=300&after=${before}`;
    const j = await getJson(url,'OKX'); if(j.code!=='0') throw new Error('OKX '+j.code+' '+j.msg);
    return j.data.map(bar).sort((x,y)=>x.time-y.time);
  }
  if(p.ex==='BITGET'){
    const sym = p.base+p.quote; let url;
    if(p.perp){ url = `${HTTP.BITGET}/api/v2/mix/market/candles?symbol=${sym}&productType=USDT-FUTURES&granularity=${TF_BG_MIX[tf]||'15m'}&limit=${lim}`;
      if(before) url += `&endTime=${before}`; }
    else { url = `${HTTP.BITGET}/api/v2/spot/market/candles?symbol=${sym}&granularity=${TF_BG_SPOT[tf]||'15min'}&limit=${lim}`;
      if(before) url += `&endTime=${before}`; }
    const j = await getJson(url,'Bitget'); if(j.code!=='00000') throw new Error('Bitget '+j.code+' '+j.msg);
    return j.data.map(bar).sort((x,y)=>x.time-y.time);
  }
  if(p.ex==='BINANCE'){
    const base = p.perp?HTTP.BINANCE_PERP:HTTP.BINANCE_SPOT;
    const path = p.perp?'/fapi/v1/klines':'/api/v3/klines';
    let url = `${base}${path}?symbol=${p.base}${p.quote}&interval=${TF_BINANCE[tf]||'15m'}&limit=${lim}`;
    if(before) url += `&endTime=${before-1}`;
    const j = await getJson(url,'Binance');
    if(!Array.isArray(j)) throw new Error('Binance '+(j.msg||'respons tak dikenal'));
    return j.map(bar).sort((x,y)=>x.time-y.time);
  }
  // BYBIT
  const cat = p.perp?'linear':'spot';
  let url = `${HTTP.BYBIT}/v5/market/kline?category=${cat}&symbol=${p.base}${p.quote}&interval=${TF_BYBIT[tf]||'15'}&limit=${Math.min(lim,1000)}`;
  if(before) url += `&end=${before-1}`;
  const j = await getJson(url,'Bybit');
  if(j.retCode!==0) throw new Error('Bybit '+j.retCode+' '+j.retMsg);
  return (j.result?.list||[]).map(bar).sort((x,y)=>x.time-y.time);
}

// Quote satu simbol. volumeUsdt = volume 24j ternormalisasi USDT-equivalent:
// quote-volume bursa bila ada; bila hanya base-volume, dikali harga terakhir.
async function quoteOne(s){
  const p = parseSym(s); if(!p) return null;
  geoCheck(p);
  try{ return await quoteOneRaw(s, p); }
  catch(e){ geoRecord(p,e); throw e; }
}
async function quoteOneRaw(s, p){
  let last, chg=0, ref=0, volUsdt=null, volBase=null;
  if(p.ex==='OKX'){
    const inst=`${p.base}-${p.quote}${p.perp?'-SWAP':''}`;
    const j=await getJson(`${HTTP.OKX}/api/v5/market/ticker?instId=${inst}`,'OKX');
    const d=j.data&&j.data[0]; if(!d) throw new Error('OKX tanpa data '+s);
    last=+d.last; ref=+d.open24h; chg=ref?(last/ref-1)*100:0;
    volBase=+d.vol24h||null;
    // OKX: spot volCcy24h = volume quote (USDT); swap volCcy24h = volume base (BTC)
    // sehingga perp wajib dikali harga agar setara USDT (terbukti ticker live).
    volUsdt = p.perp ? (+d.volCcy24h?+d.volCcy24h*last:null)
                     : (+d.volCcy24h||(volBase?volBase*last:null));
  } else if(p.ex==='BITGET'){
    const url=p.perp?`${HTTP.BITGET}/api/v2/mix/market/ticker?symbol=${p.base}${p.quote}&productType=USDT-FUTURES`
                     :`${HTTP.BITGET}/api/v2/spot/market/tickers?symbol=${p.base}${p.quote}`;
    const j=await getJson(url,'Bitget'); const d=Array.isArray(j.data)?j.data[0]:j.data;
    if(!d) throw new Error('Bitget tanpa data '+s);
    last=+d.lastPr; chg=(+d.change24h||0)*100; ref=chg?last/(1+chg/100):last;
    volBase=+d.baseVolume||null;
    volUsdt=+d.usdtVolume||+d.quoteVolume||(volBase?volBase*last:null);
  } else if(p.ex==='BINANCE'){
    const base=p.perp?HTTP.BINANCE_PERP:HTTP.BINANCE_SPOT;
    const path=p.perp?'/fapi/v1/ticker/24hr':'/api/v3/ticker/24hr';
    const d=await getJson(`${base}${path}?symbol=${p.base}${p.quote}`,'Binance');
    last=+d.lastPrice; chg=+d.priceChangePercent||0; ref=+d.prevClosePrice||+d.openPrice||last;
    volBase=+d.volume||null; volUsdt=+d.quoteVolume||(volBase?volBase*last:null);
  } else { // BYBIT
    const cat=p.perp?'linear':'spot';
    const j=await getJson(`${HTTP.BYBIT}/v5/market/tickers?category=${cat}&symbol=${p.base}${p.quote}`,'Bybit');
    if(j.retCode!==0) throw new Error('Bybit '+j.retCode+' '+j.retMsg);
    const d=j.result?.list?.[0]; if(!d) throw new Error('Bybit tanpa data '+s);
    last=+d.lastPrice; chg=(+d.price24hPcnt||0)*100; ref=chg?last/(1+chg/100):last;
    volBase=+d.volume24h||null; volUsdt=+d.turnover24h||(volBase?volBase*last:null);
  }
  if(!last) throw new Error(EX_LABEL[p.ex]+' tanpa harga '+s);
  return {symbol:symKey(s), last, changePercent:chg, change:ref?last-ref:0,
    prevClose:ref||undefined, volume:volBase||undefined, volumeUsdt:volUsdt,
    time:Date.now(), stale:false};
}

export class ExchangeAdapter {
  constructor(){ this.name='apotheosis-4bursa'; this.listeners={}; this.ws=null;
    this.state='disconnected'; this.cfg=null; this.poll=null; this.ping=null;
    this.lastBar=null; this.ticks=0; this.lastError=null; this.lastTickAt=0;
    this.supportedTimeframes=['1m','3m','5m','15m','30m','1h','2h','4h','6h','12h','1d','1w','1M']; }
  on(e,fn){ (this.listeners[e] ||= []).push(fn); }
  off(e,fn){ this.listeners[e]=(this.listeners[e]||[]).filter(f=>f!==fn); }
  emit(e,data){ (this.listeners[e]||[]).forEach(f=>{try{f({type:e,data,timestamp:Date.now()})}catch(_){}}); }
  getConnectionState(){ return this.state; }
  async fetchHistory(symbol, tf, limit){ const p=parseSym(symbol);
    if(!p) throw new Error('simbol tak dikenal '+symbol);
    try{ const bars=await history(p,tf,limit);
      this.lastBar=bars[bars.length-1]||null; this.lastError=null; return bars; }
    catch(e){ this.lastError=e; this.emit('error',e); throw e; } }
  async fetchHistoryBefore(symbol, tf, before, limit){ const p=parseSym(symbol); if(!p) return [];
    const bars=await history(p,tf,limit,before); return bars.filter(b=>b.time<before); }
  async searchSymbols(q){
    const bases=['BTC','ETH','SOL','XRP','DOGE','BNB','ADA','LINK','AVAX','SUI','PEPE','WIF'];
    const out=[];
    for(const ex of EXCHANGES) for(const b of bases){
      out.push({symbol:`${ex}:${b}USDT.P`,name:`${b}/USDT Perp · ${EX_LABEL[ex]}`,exchange:ex,type:'crypto'});
      out.push({symbol:`${ex}:${b}USDT`,name:`${b}/USDT Spot · ${EX_LABEL[ex]}`,exchange:ex,type:'crypto'}); }
    const s=(q||'').toUpperCase();
    return out.filter(x=>!s||x.symbol.includes(s)||x.name.toUpperCase().includes(s)); }
  async resolveSymbol(symbol){ const p=parseSym(symbol); if(!p) return null;
    return {symbol:symKey(symbol), name:`${p.base}/${p.quote}${p.perp?' Perp':''}`,
      exchange:p.ex, type:'crypto', pricePrecision:2, volumePrecision:4}; }
  // Quote banyak simbol; yang gagal dikembalikan sebagai {symbol, stale:true, error}
  // supaya UI bisa menandai basi jujur, bukan menghilangkan baris diam-diam.
  clearGeoBlockCache(){ clearGeoBlockCache(); }
  async fetchQuotes(symbols){
    const keys=symbols.map(symKey).filter(Boolean);
    const out=new Array(keys.length);
    let i=0;
    const worker=async()=>{ while(i<keys.length){ const idx=i++, k=keys[idx];
      try{ out[idx]=await quoteOne(k); }
      catch(e){ out[idx]={symbol:k, stale:true, error:String(e.message||e), time:Date.now()}; } } };
    await Promise.all(Array.from({length:Math.min(6,keys.length)},worker));
    return out;
  }
  subscribeQuotes(symbols, onQuotes){
    let stop=false;
    const run=async()=>{ if(stop) return;
      const out=(await this.fetchQuotes(symbols)).filter(q=>!q.stale);
      if(!stop&&out.length) onQuotes(out); };
    run(); const iv=setInterval(run,8000);
    return ()=>{ stop=true; clearInterval(iv); };
  }
  connect(config){ this.disconnect(); this.cfg=config; const p=parseSym(config.symbol);
    if(!p){ const e=new Error('simbol tak dikenal '+config.symbol);
      this.lastError=e; this.emit('error',e); return; }
    this.state='connecting'; this.emit('connectionChange','connecting');
    const tf=config.timeframe;
    const fail=(e)=>{ this.lastError=e; this.state='error';
      this.emit('connectionChange','error'); this.emit('error',e); };
    try{
      let url, sub=null, parse=null, pingMsg='ping';
      if(p.ex==='OKX'){
        url=WS.OKX;
        sub={op:'subscribe',args:[{channel:'candle'+(TF_OKX[tf]||'15m'),
          instId:`${p.base}-${p.quote}${p.perp?'-SWAP':''}`}]};
        parse=j=>j.data&&j.data[0]?bar(j.data[0]):null;
      } else if(p.ex==='BITGET'){
        url=WS.BITGET;
        const gran=p.perp?(TF_BG_MIX[tf]||'15m'):(TF_BG_SPOT[tf]||'15min');
        sub={op:'subscribe',args:[{instType:p.perp?'USDT-FUTURES':'SPOT',
          channel:'candle'+gran,instId:p.base+p.quote}]};
        parse=j=>j.data&&j.data[0]?bar(j.data[0]):null;
      } else if(p.ex==='BINANCE'){
        const stream=`${(p.base+p.quote).toLowerCase()}@kline_${TF_BINANCE[tf]||'15m'}`;
        url=(p.perp?WS.BINANCE_PERP:WS.BINANCE_SPOT)+'/'+stream;
        pingMsg=null;
        parse=j=>j.k?{time:j.k.t,open:+j.k.o,high:+j.k.h,low:+j.k.l,close:+j.k.c,volume:+j.k.v||0}:null;
      } else { // BYBIT
        url=p.perp?WS.BYBIT_PERP:WS.BYBIT_SPOT;
        sub={op:'subscribe',args:[`kline.${TF_BYBIT[tf]||'15'}.${p.base}${p.quote}`]};
        parse=j=>j.data&&j.data[0]?{time:+j.data[0].start,open:+j.data[0].open,
          high:+j.data[0].high,low:+j.data[0].low,close:+j.data[0].close,
          volume:+j.data[0].volume||0}:null;
      }
      this.ws=new WebSocket(url);
      this.ws.onopen=()=>{ this.state='connected'; this.emit('connectionChange','connected');
        if(sub) this.ws.send(JSON.stringify(sub)); };
      this.ws.onmessage=ev=>{ if(ev.data==='pong')return;
        let j; try{j=JSON.parse(ev.data)}catch(_){return}
        const b=parse(j); if(b) this.pushBar(b); };
      this.ws.onerror=()=>fail(new Error(`WebSocket ${EX_LABEL[p.ex]} gagal`));
      this.ws.onclose=()=>{ if(this.state==='connected'||this.state==='connecting'){
        this.state='disconnected'; this.emit('connectionChange','disconnected'); } };
      if(pingMsg) this.ping=setInterval(()=>{ try{
        this.ws&&this.ws.readyState===1&&this.ws.send(pingMsg)}catch(_){} },20000);
    }catch(e){ fail(e); }
    // Polling REST 4 dtk: penjamin bar segar + pendeteksi geo-block/offline jujur.
    let pollFails=0;
    this.poll=setInterval(async()=>{
      try{ const bars=await history(p,tf,2); pollFails=0; this.lastError=null;
        const b=bars[bars.length-1]; if(b) this.pushBar(b); }
      catch(e){ pollFails++; this.lastError=e;
        if(pollFails>=2 && this.state!=='error') fail(e); } },4000);
  }
  pushBar(b){ this.ticks++; this.lastBar=b; this.lastTickAt=Date.now();
    this.emit('bar',b); this.emit('tick',{time:Date.now(),price:b.close,volume:0});
    if(typeof window!=='undefined'){ window.__liveTicks=this.ticks;
      window.__lastPrice=b.close; window.__lastBarTime=b.time; } }
  disconnect(){ if(this.ws){ try{this.ws.close()}catch(_){} this.ws=null; }
    if(this.poll){clearInterval(this.poll);this.poll=null;}
    if(this.ping){clearInterval(this.ping);this.ping=null;}
    this.state='disconnected'; }
  dispose(){ this.disconnect(); this.listeners={}; }
}
// Nama lama dipertahankan supaya impor lama tidak pecah.
export { ExchangeAdapter as OkxBitgetAdapter };
