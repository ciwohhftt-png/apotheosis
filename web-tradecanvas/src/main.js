import { ChartWidget, registerWidgetLocale } from '@tradecanvas/chart/widget';
import { id as ID_MESSAGES } from '@tradecanvas/chart/widget/locales';
import { ExchangeAdapter, parseSym, symKey, EX_LABEL } from './adapters.js';

registerWidgetLocale('id', ID_MESSAGES);

// Satu adapter sendiri untuk 4 bursa spot+perp (adapters.js).
const SYMBOLS = [];
for(const ex of ['OKX','BITGET','BINANCE','BYBIT']) for(const b of ['BTC','ETH','SOL','XRP','DOGE','LINK','SUI','PEPE'])
  SYMBOLS.push(`${ex}:${b}USDT.P`);
SYMBOLS.push('OKX:BTCUSDT','BITGET:BTCUSDT','BINANCE:BTCUSDT','BYBIT:BTCUSDT');

// Tema kulit: hitam pekat, candle tidak neon, sumbu abu, pill harga biru.
// Warna candle fleksibel lewat sheet Lainnya > Pengaturan (applyOverrides).
const THEME = {
  name:'apotheosis-dark', background:'#000000', text:'#d1d4dc', textSecondary:'#8e8e93',
  grid:'rgba(255,255,255,0.04)', crosshair:'rgba(209,212,220,0.55)',
  candleUp:'#089981', candleDown:'#f23645', candleUpWick:'#089981', candleDownWick:'#f23645',
  lineColor:'#2962ff', areaTopColor:'rgba(41,98,255,0.28)', areaBottomColor:'rgba(41,98,255,0.02)',
  volumeUp:'rgba(8,153,129,0.5)', volumeDown:'rgba(242,54,69,0.5)',
  axisLine:'rgba(255,255,255,0.07)', axisLabel:'#b2b5be', axisLabelBackground:'#1c1c1e',
  font:{ family:'-apple-system,"SF Pro Text",Inter,system-ui,sans-serif',
         sizeSmall:11, sizeMedium:12, sizeLarge:13 },
  shape:{ tagRadius:6 },
};
const OVERRIDES = {
  'grid.horizontal.visible':true, 'grid.horizontal.color':'rgba(255,255,255,0.04)',
  'grid.horizontal.style':'dashed', 'grid.horizontal.width':1,
  'grid.vertical.visible':false,
  'crosshair.horizontal.color':'rgba(209,212,220,0.45)', 'crosshair.horizontal.style':'dashed',
  'crosshair.vertical.color':'rgba(209,212,220,0.45)', 'crosshair.vertical.style':'dashed',
  'crosshair.labelBackground':'#2c2c2e', 'crosshair.labelTextColor':'#f5f5f7',
  'axis.price.textColor':'#b2b5be', 'axis.price.lineColor':'rgba(255,255,255,0.07)',
  'axis.time.textColor':'#8e8e93', 'axis.time.lineColor':'rgba(255,255,255,0.07)',
  'lastPrice.visible':true, 'lastPrice.style':'dashed', 'lastPrice.width':1,
  'lastPrice.upColor':'rgba(255,255,255,0.5)', 'lastPrice.downColor':'rgba(255,255,255,0.5)',
  'lastPrice.labelBackground':'#2962ff', 'lastPrice.labelTextColor':'#ffffff',
  'series.candlestick.upColor':'#089981', 'series.candlestick.downColor':'#f23645',
  'series.candlestick.wickUpColor':'#089981', 'series.candlestick.wickDownColor':'#f23645',
};

export const APP_VERSION = '1.9.0';

// Pengaturan + state tersimpan lokal (localStorage WebView/browser).
// Tanpa secrets: tidak ada API key/order/webhook di aplikasi ini.
const LS_SET='apo.settings.v1', LS_STATE='apo.state.v1', LS_WL='apo.watchlist.v1';
function lsGet(k){ try{ const v=localStorage.getItem(k); return v?JSON.parse(v):null; }catch(_){ return null; } }
function lsSet(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(_){} }
const savedSettings = lsGet(LS_SET)||{};
const savedState = lsGet(LS_STATE)||{};

const adapter = new ExchangeAdapter();
let curSymbol = parseSym(savedSettings.symbol)?savedSettings.symbol:'OKX:BTCUSDT.P';
let curTf = savedSettings.timeframe||'15m';

const widget = new ChartWidget(document.getElementById('chart'), {
  symbol: curSymbol, timeframe: curTf, theme: THEME, ui: 'modern', locale: 'id',
  adapter, symbols: SYMBOLS, watchlist: false, indicatorLegend: false,
  trading: false, accountPanel: false, depthLadder: false, tape: false, toolbar: false, statusBar: false,
  drawingFavorites: ['trendLine','horizontalLine','fibRetracement','rectangle','text','riskReward','measure'],
  features: { toolbar:false, statusBar:false, accountPanel:false, orderTicket:false,
    tradeButtons:false, bracketOrders:false, depthLadder:false, tape:false,
    'toolbar.trade':false, 'menu.chart.order':false, 'menu.chart.orderTicket':false,
    'menu.drawing.order':false, themeToggle:false, fullscreen:false,
    indicatorLegend:false, favoritesBar:false, navigation:false },
  chartOptions: { numberLocale:'id-ID', timeZone:'Asia/Jakarta',
    density:'compact', barLayout:'golden', rightMargin:5,
    priceAxis:{ width:64 },
    features:{ legend:false, volume:false, barCountdown:true, crosshairTooltip:false, watermark:false },
    watermark:{ text:'' },
    overrides: OVERRIDES },
});
window.__widget = widget; window.__adapter = adapter; window.__parseSym = parseSym;
// Koreksi Leo 2026-12-27 01:45: logo dobel dihapus. Root cause: TradeCanvas
// menggambar watermark simbol besar di tengah kanvas secara bawaan, menduplikasi
// ikon koin + judul header. Acuan hanya satu ikon header -> watermark dimatikan
// (dan ditegaskan lagi sesudah ganti simbol/timeframe di setSymbol/setTf).
function matikanWatermark(){ try{ widget.getChart().setWatermark(''); }catch(_){}
  window.__watermark=''; }
matikanWatermark();
const chart = widget.getChart();

const $ = s => document.querySelector(s);
const NAMES = { BTC:'Bitcoin', ETH:'Ethereum', SOL:'Solana', XRP:'XRP', DOGE:'Dogecoin',
  LINK:'Chainlink', SUI:'Sui', PEPE:'Pepe', BNB:'BNB', ADA:'Cardano', AVAX:'Avalanche', WIF:'dogwifhat' };
const COIN = { BTC:['₿','#f7931a'], ETH:['Ξ','#627eea'], SOL:['◎','#9945ff'], XRP:['✕','#25a4e8'],
  DOGE:['Ð','#c2a633'], LINK:['⬡','#2a5ada'], SUI:['S','#4da2ff'], PEPE:['P','#3d8130'] };
const TF_ID = { '1m':'1m','3m':'3m','5m':'5m','15m':'15m','30m':'30m','1h':'1j','2h':'2j',
  '4h':'4j','6h':'6j','12h':'12j','1d':'1h','1w':'1mgg','1M':'1bln' };
function shortSym(s){ const p=parseSym(s); if(p) return `${p.base}${p.quote}${p.perp?'.P':''}`;
  return s.split(':').pop(); }
function fmtTitle(s){ const p=parseSym(s);
  if(p) return `${p.base}${p.quote}${p.perp?'.P':''} · ${NAMES[p.base]||p.base}${p.perp?' Perpetual':' Spot'} · ${EX_LABEL[p.ex]||p.ex}`;
  return s.replace(':',' · '); }
function syncHeader(){
  $('#symName').textContent = fmtTitle(curSymbol);
  $('#tfBtnTxt').textContent = `${shortSym(curSymbol)} · ${TF_ID[curTf]||curTf}`;
  const p=parseSym(curSymbol), c=p&&COIN[p.base];
  const ic=$('#coinIcon');
  ic.textContent = c?c[0]:(p?p.base[0]:'?');
  ic.style.background = c?c[1]:'#48484a';
}
syncHeader();

// Format angka id-ID, presisi mengikuti besar harga (number-formatting skill).
function fmtPrice(v){ if(v==null||!isFinite(v)) return '—';
  const a=Math.abs(v), dp = a>=1000?2 : a>=1?4 : a>=0.01?4 : a>=0.0001?6 : 8;
  return v.toLocaleString('id-ID',{minimumFractionDigits:dp,maximumFractionDigits:dp}); }
function fmtPct(v){ return (v>=0?'+':'')+v.toLocaleString('id-ID',
  {minimumFractionDigits:2,maximumFractionDigits:2})+'%'; }

function saveSettings(){
  lsSet(LS_SET,{symbol:curSymbol,timeframe:curTf,candlePreset:settings.preset,
    volumeOn:settings.volume,chart:{...settings},
    magnet:(()=>{try{return chart.getDrawingMagnetMode()}catch(_){return 'off'}})()});
}
let toastTimer=null;
function toast(msg){ const t=$('#toast'); t.textContent=msg; t.hidden=false;
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>t.hidden=true,2600); }

// ---------- Status live jujur: connecting / live / stale / terputus ----------
let lastTickAt=0, lastTicksSeen=0, staleApplied=false;
setInterval(()=>{
  const ticks=window.__liveTicks||0, now=Date.now();
  if(ticks!==lastTicksSeen){ lastTicksSeen=ticks; lastTickAt=now;
    const d=$('#liveDot'); d.classList.add('tick'); setTimeout(()=>d.classList.remove('tick'),350); }
  const state=adapter.getConnectionState();
  const age=lastTickAt?now-lastTickAt:Infinity;
  const dot=$('#liveDot'), txt=$('#liveTxt');
  let mode;
  if(state==='connected' && age<15000) mode='live';
  else if(state==='connected' || (lastTickAt && age<60000)) mode='stale';
  else if(state==='connecting') mode='connecting';
  else mode='off';
  dot.className='dot'+(mode==='live'?' on':mode==='stale'?' stale':mode==='off'?' off':'')+(dot.classList.contains('tick')?' tick':'');
  txt.textContent = mode==='live' ? '' :
    mode==='connecting' ? 'Menghubungkan…' :
    mode==='stale' ? `Data basi${lastTickAt?' · '+Math.round(age/1000)+' dtk lalu':''}` : 'Terputus';
  // Banner jujur: offline / geo-block / basi. Live = banner sembunyi.
  // Saat Binance/Bybit gagal: tombol fallback simbol sama di OKX/Bitget,
  // chart tidak hitam diam tanpa penjelasan/jalan keluar.
  const banner=$('#dataBanner'), btxt=$('#dataBannerTxt');
  const p=parseSym(curSymbol), exName=p?EX_LABEL[p.ex]:'Bursa';
  const showFallback = !!(p && (p.ex==='BINANCE'||p.ex==='BYBIT'));
  $('#dataFallbackOkx').hidden = !showFallback;
  $('#dataFallbackBitget').hidden = !showFallback;
  if(showFallback){
    $('#dataFallbackOkx').textContent=`OKX ${shortSym(curSymbol)}`;
    $('#dataFallbackBitget').textContent=`Bitget ${shortSym(curSymbol)}`;
  }
  if(!navigator.onLine){
    banner.hidden=false; banner.className='off';
    btxt.textContent='Tidak ada koneksi internet. Harga terakhir mungkin basi.';
  } else if(mode==='off' || (adapter.lastError && !lastTickAt)){
    banner.hidden=false; banner.className='off';
    const err=adapter.lastError?String(adapter.lastError.message||adapter.lastError):'';
    btxt.textContent=/HTTP (451|403)/.test(err)
      ? `Data ${exName} tidak tersedia dari jaringan ini (${err}). Coba bursa lain:`
      : `Data ${exName} terputus${err?' ('+err+')':''}. Harga mungkin basi. Coba bursa lain:`;
  } else if(mode==='stale'){
    banner.hidden=false; banner.className='';
    const jam=lastTickAt?new Date(lastTickAt).toLocaleTimeString('id-ID',{hour12:false,timeZone:'Asia/Jakarta'}):'—';
    btxt.textContent=`Data basi · terakhir diperbarui ${jam} WIB`;
  } else banner.hidden=true;
  // Harga basi diabukan di pill sumbu; live kembali biru.
  const stale = mode!=='live';
  if(stale!==staleApplied){ staleApplied=stale;
    try{ chart.applyOverrides({ 'lastPrice.labelBackground': stale?'#48484a':'#2962ff' }); }catch(_){} }
},500);

// ---------- Legend sendiri: indikator aktif + eye-off + OHLC crosshair ----------
const EYE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4l16 16"/><path d="M9.9 6.2A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17.6 17.6 0 0 1-3.3 3.8M6.1 8A16.9 16.9 0 0 0 2.5 12S6 18.5 12 18.5c1.2 0 2.3-.3 3.3-.7"/></svg>';
let crossBarIndex=null;
function indLabel(info){
  const p=info.params||{};
  const short=(info.descriptor&&info.descriptor.shortName)||info.id.toUpperCase();
  const period=p.period??p.length;
  return period!=null ? `${short} ${period}` : short;
}
function indValue(info){
  try{
    const out=chart.getIndicatorOutput(info.instanceId,{drawn:true});
    if(!out||!out.series||!out.series.length) return null;
    const idx = crossBarIndex!=null ? Math.min(crossBarIndex,out.series.length-1)
                                    : out.series.length-1;
    for(let i=idx;i>=0;i--){ const v=out.series[i];
      if(v){ const nums=Object.values(v).filter(x=>typeof x==='number'&&isFinite(x));
        if(nums.length) return nums[0]; } }
  }catch(_){}
  return null;
}
function renderLegend(){
  let list=[]; try{ list=chart.getActiveIndicators()||[]; }catch(_){}
  $('#legendCount').textContent=list.length;
  // Keputusan Leo: legend TANPA nilai — nama+parameter+eye-off saja.
  $('#legendList').innerHTML=list.map(info=>{
    return `<div class="leg-row${info.visible?'':' off'}" data-inst="${info.instanceId}">
      <span class="lb">${indLabel(info)}</span>
      <button class="leg-eye" data-eye="${info.instanceId}" aria-label="${info.visible?'Sembunyikan':'Tampilkan'} ${indLabel(info)}">${info.visible?EYE:EYE_OFF}</button>
    </div>`;
  }).join('');
  document.querySelectorAll('[data-eye]').forEach(b=>b.onclick=()=>{
    const info=list.find(x=>x.instanceId===b.dataset.eye);
    if(info){ chart.setIndicatorVisible(info.instanceId,!info.visible); renderLegend(); }
  });
}
$('#legendFold').onclick=()=>{ const f=$('#legend').classList.toggle('folded');
  $('#legendFold').setAttribute('aria-label',f?'Buka daftar indikator':'Lipat daftar indikator'); };
// Label pane sendiri bahasa Indonesia (judul pane bawaan dimatikan).
try{ chart.setPaneTitlesVisible(false); }catch(_){}
const IND_ID={rsi:'Indeks Kekuatan Relatif',macd:'MACD — Konvergensi/Divergensi Rata-rata Bergerak',
  stochastic:'Stokastik',atr:'ATR — Rentang Sebenarnya Rata-rata',adx:'ADX — Indeks Arah Rata-rata',
  cci:'CCI — Indeks Saluran Komoditas',mfi:'MFI — Indeks Arus Uang',obv:'OBV — Volume Keseimbangan',
  williamsR:'Williams %R',momentum:'Momentum',roc:'ROC — Laju Perubahan',vwap:'VWAP — Harga Rata-rata Tertimbang Volume'};
function renderPaneLabels(){
  const box=$('#paneLabels'); if(!box) return;
  let panes=[]; try{ panes=chart.getIndicatorPanes()||[]; }catch(_){}
  const act={}; try{ (chart.getActiveIndicators()||[]).forEach(i=>act[i.instanceId]=i); }catch(_){}
  box.innerHTML=panes.map(pn=>{ const info=act[pn.instanceId]; if(!info) return '';
    const nama=IND_ID[info.id]||indLabel(info);
    const per=(info.params&&(info.params.period??info.params.length));
    return `<span class="pane-label" style="top:${Math.round(pn.rect.y+3)}px">${nama}${per!=null?' '+per:''}</span>`;
  }).join('');
}
chart.on('indicatorAdd',()=>setTimeout(renderPaneLabels,120));
chart.on('indicatorRemove',()=>setTimeout(renderPaneLabels,120));
setInterval(renderPaneLabels,900);
chart.on('indicatorAdd',()=>setTimeout(renderLegend,60));
chart.on('indicatorRemove',()=>setTimeout(renderLegend,60));
chart.on('indicatorChange',()=>setTimeout(renderLegend,60));
setInterval(()=>{ if(crossBarIndex==null) renderLegend(); },1500);

// OHLC hanya saat crosshair/long-press
chart.on('crosshairMove',e=>{
  const p=e.payload||{}, bar=p.bar;
  crossBarIndex = p.barIndex!=null?p.barIndex:null;
  if(!bar) return;
  const ref = p.prevClose!=null?p.prevClose:bar.open;
  const chg = ref?((bar.close/ref)-1)*100:0;
  const cls = chg>=0?'up':'down';
  const row=$('#ohlcRow');
  row.innerHTML=`O <b>${fmtPrice(bar.open)}</b> H <b>${fmtPrice(bar.high)}</b> `+
    `L <b>${fmtPrice(bar.low)}</b> C <b class="${cls}">${fmtPrice(bar.close)}</b> `+
    `<span class="${cls}">${fmtPct(chg)}</span>`;
  row.hidden=false;
  renderLegend();
});
chart.on('crosshairLeave',()=>{ crossBarIndex=null; $('#ohlcRow').hidden=true; renderLegend(); });

// Indikator: pulihkan tersimpan bila ada; kalau tidak, default acuan EMA 20/50/200.
function applyIndicators(list){
  for(const info of (chart.getActiveIndicators()||[]))
    try{ chart.removeIndicator(info.instanceId); }catch(_){}
  let ok=0;
  for(const it of list||[]){
    try{ const id=chart.addIndicator(it.id,it.params||{});
      if(id){ ok++; if(it.colors) chart.updateIndicatorStyle(id,{colors:it.colors});
        if(it.visible===false) chart.setIndicatorVisible(id,false); } }catch(_){}
  }
  renderLegend(); return ok;
}
if(Array.isArray(savedState.indicators)&&savedState.indicators.length)
  applyIndicators(savedState.indicators);
else
  applyIndicators([20,50,200].map((period,i)=>({id:'ema',params:{period},
    colors:[['#f0b90b'],['#4d7cff'],['#b388ff']][i]})));
// Gambar + alert tersimpan dipulihkan (gambar dulu: alert gambar merujuk id-nya).
var disabledAlerts; // diisi dari localStorage di bagian Alert; var agar boot restore aman
function applyAlerts(list){
  try{ chart.clearAlerts(); }catch(_){}
  disabledAlerts=(list||[]).filter(a=>a&&a.enabled===false)
    .map(a=>({price:a.price,condition:a.condition,message:a.message,
      channel:a.channel||'price',label:a.label,trigger:a.trigger}));
  lsSet(LS_ALERT_OFF,disabledAlerts);
  let ok=disabledAlerts.length, gagal=0;
  for(const a of (list||[]).filter(a=>a&&a.enabled!==false)){
    try{
      const id = a.drawingId
        ? chart.addDrawingAlert(a.drawingId,{condition:a.condition,message:a.message,
            trigger:a.trigger,onBarClose:a.onBarClose,expiresAt:a.expiresAt})
        : chart.addAlert(a.price,a.condition,a.message,a.channel||'price',a.label,
            {target:a.target,percent:a.percent,bars:a.bars,trigger:a.trigger,
             onBarClose:a.onBarClose,expiresAt:a.expiresAt});
      if(id) ok++; else gagal++;
    }catch(_){ gagal++; }
  }
  return {ok,gagal};
}
if(Array.isArray(savedState.drawings)&&savedState.drawings.length)
  try{ chart.setDrawings(savedState.drawings); }catch(_){}
if(Array.isArray(savedState.alerts)&&savedState.alerts.length)
  applyAlerts(savedState.alerts);

// ---------- Rail gambar custom ----------
const railBtns=[...document.querySelectorAll('.rail-btn[data-tool]')];
function syncRail(){
  let tool=null; try{ tool=chart.getDrawingTool(); }catch(_){}
  railBtns.forEach(b=>b.classList.toggle('on',
    tool ? b.dataset.tool===tool : b.dataset.tool==='cursor'));
}
railBtns.forEach(b=>b.onclick=()=>{
  chart.setDrawingTool(b.dataset.tool==='cursor'?null:b.dataset.tool);
  syncRail();
});
chart.on('drawingToolChange',syncRail);
syncRail();

// Magnet siklus mati -> lemah -> kuat
const MAGNET_LABEL={off:'Magnet: mati',weak:'Magnet: lemah',strong:'Magnet: kuat'};
function syncMagnet(){
  const m=chart.getDrawingMagnetMode();
  const b=$('#railMagnet'); b.dataset.mode=m; b.setAttribute('aria-label',MAGNET_LABEL[m]);
}
$('#railMagnet').onclick=()=>{
  const cur=chart.getDrawingMagnetMode();
  chart.setDrawingMagnetMode(cur==='off'?'weak':cur==='weak'?'strong':'off');
  syncMagnet(); saveSettings();
};
if(['weak','strong'].includes(savedSettings.magnet))
  try{ chart.setDrawingMagnetMode(savedSettings.magnet); }catch(_){}
syncMagnet();

// Semua alat: tampilkan/sembunyikan sidebar widget bawaan
$('#railAll').onclick=()=>{
  const wrap=$('#chartWrap');
  const show=!wrap.classList.contains('show-wsidebar');
  wrap.classList.toggle('show-wsidebar',show);
  $('#railAll').classList.toggle('on',show);
};

// Hapus gambar terpilih
function syncDelete(){
  let id=null; try{ id=chart.getSelectedDrawingId(); }catch(_){}
  $('#railDelete').disabled=!id;
  const rs=$('#railSettings'); if(rs) rs.disabled=!id;
}
chart.on('drawingSelect',syncDelete);
chart.on('drawingRemove',syncDelete);
chart.on('drawingCreate',syncDelete);
$('#railDelete').onclick=()=>{
  const id=chart.getSelectedDrawingId();
  if(id){ chart.removeDrawing(id); syncDelete(); }
};
syncDelete();

// Dialog pengaturan objek gambar: pratinjau langsung, Batal mengembalikan
// gaya persis semula, Simpan menerapkan, Hapus menghapus objek.
const DRAW_COLORS=['#2962ff','#089981','#f23645','#ff453a','#f0b90b','#b388ff','#e8e8ea','#ff9800'];
const DRAW_NAMA={trendLine:'Garis tren',horizontalLine:'Garis horizontal',fibRetracement:'Fibonacci retracement',
  rectangle:'Persegi',text:'Teks',riskReward:'Long / short',measure:'Ukur'};
function openDrawingSettings(){
  const id=chart.getSelectedDrawingId(); if(!id) return;
  const d=(chart.getDrawings()||[]).find(x=>x.id===id); if(!d) return;
  const semula=JSON.parse(JSON.stringify(d.style||{}));
  const draft={color:semula.color||'#2962ff',lineWidth:semula.lineWidth||2,
    lineStyle:semula.lineStyle||'solid'};
  const render=()=>{
    openSheet('Pengaturan Gambar',`
      <p class="mut">${DRAW_NAMA[d.type]||d.type} terpilih. Perubahan terlihat langsung;
      Batal mengembalikan seperti semula.</p>
      <div class="sheet-sec">Warna garis</div>
      <div class="chip-row">${DRAW_COLORS.map(c=>
        `<button class="chip color${draft.color===c?' on':''}" data-draw-color="${c}"
          style="background:${c}" aria-label="Warna ${c}"></button>`).join('')}
        <input type="color" class="color-in" id="drawColorCustom" value="${draft.color}" aria-label="Warna kustom"></div>
      <div class="sheet-sec">Tebal garis</div>
      <div class="chip-row">${[1,2,3,4].map(w=>
        `<button class="chip${draft.lineWidth===w?' on':''}" data-draw-width="${w}">${w}px</button>`).join('')}</div>
      <div class="sheet-sec">Gaya garis</div>
      <div class="seg">${[['solid','Padat'],['dashed','Putus-putus'],['dotted','Titik-titik']].map(([v,n])=>
        `<button data-draw-style="${v}" class="${draft.lineStyle===v?'on':''}">${n}</button>`).join('')}</div>
      <button class="btn-primary" id="drawSave">Simpan</button>
      <button class="btn-ghost" id="drawCancel">Batal</button>
      <button class="btn-danger" id="drawDelete">Hapus gambar ini</button>`);
    const preview=()=>{ try{ chart.setSelectedDrawingStyle({...draft},id); }catch(_){} };
    sheetBody.querySelectorAll('[data-draw-color]').forEach(b=>b.onclick=()=>{
      draft.color=b.dataset.drawColor; preview(); render(); });
    const cc=$('#drawColorCustom');
    cc.oninput=cc.onchange=()=>{ draft.color=cc.value; preview(); };
    sheetBody.querySelectorAll('[data-draw-width]').forEach(b=>b.onclick=()=>{
      draft.lineWidth=+b.dataset.drawWidth; preview(); render(); });
    sheetBody.querySelectorAll('[data-draw-style]').forEach(b=>b.onclick=()=>{
      draft.lineStyle=b.dataset.drawStyle; preview(); render(); });
    $('#drawSave').onclick=()=>{ preview(); closeSheet(); toast('Pengaturan gambar disimpan'); };
    $('#drawCancel').onclick=()=>{
      try{ chart.setSelectedDrawingStyle(semula,id); }catch(_){}
      closeSheet(); toast('Perubahan dibatalkan'); };
    $('#drawDelete').onclick=()=>{ chart.removeDrawing(id); closeSheet(); syncDelete();
      toast('Gambar dihapus — bisa di-undo'); };
  };
  render();
}
$('#railSettings').onclick=openDrawingSettings;

// ---------- Header: screenshot + layar penuh (berfungsi nyata) ----------
function downloadShot(){
  try{ chart.screenshot(`${shortSym(curSymbol)}-${TF_ID[curTf]||curTf}.png`); }
  catch(e){ toast('Tangkapan layar gagal'); }
}
$('#btnShot').onclick=downloadShot;
$('#btnFull').onclick=()=>{
  if(document.fullscreenElement) document.exitFullscreen().catch(()=>{});
  else document.documentElement.requestFullscreen().catch(()=>toast('Layar penuh tidak tersedia'));
};

// ---------- Toolbar bawah ----------
function syncUndoRedo(){
  let can={canUndo:false,canRedo:false};
  try{ can=chart.getUndoRedoState(); }catch(_){}
  $('#tbUndo').disabled=!can.canUndo;
  $('#tbRedo').disabled=!can.canRedo;
}
chart.on('historyChange',syncUndoRedo);
$('#tbUndo').onclick=()=>{ chart.undo(); syncUndoRedo(); };
$('#tbRedo').onclick=()=>{ chart.redo(); syncUndoRedo(); };
syncUndoRedo();
$('#tbShare').onclick=async()=>{
  try{
    const blob=await chart.screenshotBlob();
    if(blob && navigator.canShare){
      const file=new File([blob],`${shortSym(curSymbol)}.png`,{type:'image/png'});
      if(navigator.canShare({files:[file]})){ await navigator.share({files:[file]}); return; }
    }
    downloadShot(); toast('Gambar diunduh');
  }catch(e){ if(e&&e.name!=='AbortError') downloadShot(); }
};

// ---------- Sheet ----------
const sheet=$('#sheet'), sheetBody=$('#sheetBody'), sheetTitle=$('#sheetTitle'), scrim=$('#scrim');
function openSheet(title, html){ sheetTitle.textContent=title; sheetBody.innerHTML=html;
  sheet.classList.add('open'); scrim.hidden=false; }
function closeSheet(){ sheet.classList.remove('open'); scrim.hidden=true; }
$('#dataRetry').onclick=()=>{ adapter.clearGeoBlockCache(); setSymbol(curSymbol); };
function fallbackTo(ex){ const p=parseSym(curSymbol);
  if(p) setSymbol(`${ex}:${p.base}${p.quote}${p.perp?'.P':''}`); }
$('#dataFallbackOkx').onclick=()=>fallbackTo('OKX');
$('#dataFallbackBitget').onclick=()=>fallbackTo('BITGET');
$('#sheetClose').onclick=closeSheet;
scrim.onclick=closeSheet;
window.__closeSheet=closeSheet;

async function setSymbol(s){ curSymbol=s; lastTickAt=0; lastTicksSeen=window.__liveTicks||0;
  adapter.lastError=null; saveSettings();
  syncHeader(); await widget.setSymbol(s); matikanWatermark(); fitDefaultRange(); renderLegend(); }
async function setTf(tf){ curTf=tf; syncHeader(); saveSettings();
  await widget.setTimeframe(tf); matikanWatermark(); fitDefaultRange(); renderLegend(); }
window.__setSymbol=setSymbol; window.__setTf=setTf;

const TF_LIST=['1m','3m','5m','15m','30m','1h','2h','4h','6h','12h','1d','1w'];
function openTfSheet(){
  openSheet('Timeframe',`<div class="tf-grid">${TF_LIST.map(tf=>
    `<button class="tf-chip${tf===curTf?' on':''}" data-tf="${tf}">${TF_ID[tf]||tf}</button>`).join('')}</div>`);
  sheetBody.querySelectorAll('[data-tf]').forEach(b=>b.onclick=()=>{ closeSheet(); setTf(b.dataset.tf); });
}
$('#tfBtn').onclick=openTfSheet;

function openSearch(){ openSheet('Jelajahi simbol',
  `<input id="q" placeholder="Ketik BTC, ETH, SOL…" autocomplete="off"><div id="res"></div>`);
  const q=$('#q'), res=$('#res');
  const render=async()=>{ const list=await adapter.searchSymbols(q.value);
    res.innerHTML=list.slice(0,30).map(x=>`<button class="row" data-s="${x.symbol}"><b>${x.symbol}</b><span>${x.name}</span></button>`).join('')
      || '<p class="mut">Tidak ditemukan</p>';
    res.querySelectorAll('.row').forEach(r=>r.onclick=()=>{ closeSheet(); setSymbol(r.dataset.s); }); };
  q.oninput=render; render(); setTimeout(()=>q.focus(),50); }

const IND_POPULER=['ema','rsi','sma','macd','bollingerBands','vwap','stochastic','atr',
  'adx','supertrend','ichimoku','cci','mfi','obv','williamsR','momentum','roc','parabolicSar','volumeProfile'];
const IND_NAMA={ema:'EMA — Rata-rata bergerak eksponensial',rsi:'RSI — Indeks kekuatan relatif',
  sma:'SMA — Rata-rata bergerak sederhana',macd:'MACD',bollingerBands:'Bollinger Bands',
  vwap:'VWAP — Harga rata-rata tertimbang volume',stochastic:'Stokastik',
  atr:'ATR — Rentang sebenarnya rata-rata',adx:'ADX — Kekuatan tren',supertrend:'Supertrend',
  ichimoku:'Ichimoku',cci:'CCI — Indeks saluran komoditas',mfi:'MFI — Indeks arus uang',
  obv:'OBV — Volume keseimbangan',williamsR:'Williams %R',momentum:'Momentum',
  roc:'ROC — Laju perubahan',parabolicSar:'Parabolic SAR',volumeProfile:'Profil volume'};
function indCatalog(){
  let all=[]; try{ all=chart.getAvailableIndicators()||[]; }catch(_){}
  const byId={}; all.forEach(d=>byId[d.id]=d);
  const ids=[...new Set([...IND_POPULER.filter(id=>byId[id]||IND_NAMA[id]),
    ...all.map(d=>d.id)])];
  return ids.map(id=>({id,name:IND_NAMA[id]||(byId[id]&&(byId[id].name||byId[id].shortName))||id}));
}
function openIndicators(){
  let active=[]; try{ active=chart.getActiveIndicators()||[]; }catch(_){}
  const activeHtml = active.length ? `<div class="sheet-sec">Aktif di chart (tambah/hapus bisa di-undo)</div>`+active.map(info=>{
    const per=info.params&&(info.params.period??info.params.length);
    return `<div class="row"><b>${indLabel(info)}</b><span style="display:flex;gap:6px;align-items:center">
      ${per!=null?`<input type="number" min="1" max="500" value="${per}" data-period="${info.instanceId}"
        aria-label="Periode ${indLabel(info)}" style="width:64px;height:36px;border-radius:10px;border:1px solid var(--hair);
        background:rgba(28,28,30,.85);color:#fff;padding:0 8px;font-size:14px">`:''}
      <button class="tf-chip" style="height:36px;padding:0 12px" data-eye2="${info.instanceId}">${info.visible?'Sembunyikan':'Tampilkan'}</button>
      <button class="tf-chip" style="height:36px;padding:0 12px" data-del="${info.instanceId}">Hapus</button></span></div>`;}).join('') : '';
  openSheet('Indikator', activeHtml+`<div class="sheet-sec">Tambah indikator</div>
    <input id="indQ" class="form-in" placeholder="Cari indikator… (mis. RSI, MACD, EMA)" autocomplete="off">
    <div id="indRes"></div>`);
  const res=$('#indRes'), q=$('#indQ'), catalog=indCatalog();
  const renderList=()=>{
    const needle=q.value.trim().toLowerCase();
    const list=catalog.filter(x=>!needle||x.id.toLowerCase().includes(needle)||x.name.toLowerCase().includes(needle))
      .slice(0,needle?40:24);
    res.innerHTML=list.map(x=>`<button class="row" data-ind="${x.id}"><b>${x.name}</b><span>Tambah</span></button>`).join('')
      ||'<p class="mut">Tidak ditemukan</p>';
    res.querySelectorAll('[data-ind]').forEach(r=>r.onclick=()=>{
      try{ chart.addIndicator(r.dataset.ind); toast('Indikator ditambah — bisa di-undo'); }
      catch(e){ toast('Gagal menambah indikator'); }
      closeSheet(); setTimeout(()=>{renderLegend();renderPaneLabels();syncUndoRedo();},150); });
  };
  q.oninput=renderList; renderList();
  sheetBody.querySelectorAll('[data-period]').forEach(inp=>inp.onchange=()=>{
    const info=active.find(x=>x.instanceId===inp.dataset.period);
    const v=Math.max(1,Math.min(500,parseInt(inp.value,10)||0));
    if(info&&v){ const key=info.params.period!=null?'period':'length';
      try{ chart.updateIndicator(info.instanceId,{[key]:v}); }catch(_){}
      setTimeout(()=>{renderLegend();renderPaneLabels();},150); } });
  sheetBody.querySelectorAll('[data-eye2]').forEach(b=>b.onclick=()=>{
    const info=active.find(x=>x.instanceId===b.dataset.eye2);
    if(info) chart.setIndicatorVisible(info.instanceId,!info.visible);
    closeSheet(); renderLegend(); });
  sheetBody.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{
    chart.removeIndicator(b.dataset.del); toast('Indikator dihapus — bisa di-undo');
    closeSheet(); setTimeout(()=>{renderLegend();renderPaneLabels();syncUndoRedo();},150); });
}

// ---------- Pengaturan chart (Tahap 4.4): tema/warna fleksibel, grid,
// sumbu, skala — bahasa Indonesia, tersimpan lokal, ikut cadangan ----------
const CANDLE_PRESETS=[
  {id:'tv', name:'Hijau/Merah', up:'#089981', down:'#f23645'},
  {id:'bw', name:'Putih/Pink', up:'#e8e8ea', down:'#e91e9c'},
  {id:'bo', name:'Biru/Oranye', up:'#2962ff', down:'#ff9800'},
];
const settings=Object.assign({
  themeBg:'hitam', preset:'tv', up:'#089981', down:'#f23645',
  gridH:true, gridV:false, volume:false, lastPrice:true, countdown:true,
  scale:'regular', leftAxis:false, crosshair:'normal',
}, savedSettings.chart||{});
if(!savedSettings.chart){ // migrasi pengaturan lama (preset/volume saja)
  const lp=CANDLE_PRESETS.find(x=>x.id===savedSettings.candlePreset);
  if(lp){ settings.preset=lp.id; settings.up=lp.up; settings.down=lp.down; }
  settings.volume=!!savedSettings.volumeOn;
}
window.__settings=settings;
const THEME_BG={hitam:'#000000',abu:'#1c1c1e',putih:'#f5f5f7'};
// Pengaturan bisa datang dari berkas cadangan: saring enum/warna/boolean
// sebelum dipakai/ditulis ke DOM (anti injeksi atribut dari JSON jahat).
function sanitizeSettings(){
  if(!THEME_BG[settings.themeBg]) settings.themeBg='hitam';
  if(!['regular','log','percent'].includes(settings.scale)) settings.scale='regular';
  if(!['normal','magnet','hidden'].includes(settings.crosshair)) settings.crosshair='normal';
  for(const k of ['up','down'])
    if(!/^#[0-9a-fA-F]{6}$/.test(settings[k]||'')) settings[k]=k==='up'?'#089981':'#f23645';
  for(const k of ['gridH','gridV','volume','lastPrice','countdown','leftAxis'])
    settings[k]=!!settings[k];
  if(typeof settings.preset!=='string') settings.preset='tv';
}
function applySettings(){
  sanitizeSettings();
  document.body.dataset.themeBg=settings.themeBg;
  try{ chart.setTheme({...THEME,background:THEME_BG[settings.themeBg]||'#000000',
    text:settings.themeBg==='putih'?'#1c1c1e':THEME.text,
    candleUp:settings.up,candleDown:settings.down,
    candleUpWick:settings.up,candleDownWick:settings.down}); }catch(_){}
  try{ chart.applyOverrides({
    'series.candlestick.upColor':settings.up,'series.candlestick.downColor':settings.down,
    'series.candlestick.wickUpColor':settings.up,'series.candlestick.wickDownColor':settings.down,
    'grid.horizontal.visible':settings.gridH,'grid.vertical.visible':settings.gridV,
    'lastPrice.visible':settings.lastPrice,
    'lastPrice.labelBackground':staleApplied?'#48484a':'#2962ff',
  }); }catch(_){}
  try{ widget.setSettings({gridVisible:settings.gridH||settings.gridV,
    volumeVisible:settings.volume,scaleMode:settings.scale,
    leftPriceScale:settings.leftAxis,barCountdown:settings.countdown,
    crosshairMode:settings.crosshair}); }catch(_){}
  try{ chart.setVolumeVisible(settings.volume); }catch(_){}
  try{ chart.setBarCountdownVisible(settings.countdown); }catch(_){}
  try{ chart.setLeftPriceScaleVisible(settings.leftAxis); }catch(_){}
  try{ chart.setScaleMode(settings.scale); }catch(_){}
  try{ chart.setCrosshairMode(settings.crosshair); }catch(_){}
  saveSettings();
}
function applyCandlePreset(p){ settings.preset=p.id; settings.up=p.up; settings.down=p.down;
  applySettings(); }
applySettings();

const SET_TOGGLES=[
  ['gridH','Grid horizontal','Garis bantu mendatar'],
  ['gridV','Grid vertikal','Garis bantu tegak'],
  ['volume','Volume','Bar volume di bawah harga'],
  ['lastPrice','Garis harga terakhir','Garis putus-putus + label harga'],
  ['countdown','Hitung mundur bar','Sisa waktu bar berjalan di sumbu'],
  ['leftAxis','Sumbu harga kiri','Sumbu tambahan di sisi kiri'],
];
function openSettings(){
  openSheet('Pengaturan Chart',`
    <div class="sheet-sec">Tema latar</div>
    <div class="seg">${[['hitam','Hitam'],['abu','Abu gelap'],['putih','Putih']].map(([v,n])=>
      `<button data-theme-bg="${v}" class="${settings.themeBg===v?'on':''}">${n}</button>`).join('')}</div>
    <div class="sheet-sec">Warna candle</div>
    <div class="swatches">${CANDLE_PRESETS.map(p=>
      `<button class="swatch${p.id===settings.preset?' on':''}" data-preset="${p.id}"><i style="background:${p.up}"></i><i style="background:${p.down}"></i><span>${p.name}</span></button>`).join('')}</div>
    <div class="set-row"><span>Warna naik<small>Candle harga naik</small></span>
      <input type="color" class="color-in" id="setUpColor" value="${settings.up}" aria-label="Warna candle naik"></div>
    <div class="set-row"><span>Warna turun<small>Candle harga turun</small></span>
      <input type="color" class="color-in" id="setDownColor" value="${settings.down}" aria-label="Warna candle turun"></div>
    <div class="sheet-sec">Grid, sumbu &amp; tampilan</div>
    ${SET_TOGGLES.map(([k,n,d])=>`<div class="set-row"><span>${n}<small>${d}</small></span>
      <button class="toggle${settings[k]?' on':''}" data-set="${k}" role="switch"
        aria-checked="${!!settings[k]}" aria-label="${n}"></button></div>`).join('')}
    <div class="sheet-sec">Skala sumbu harga</div>
    <div class="seg">${[['regular','Biasa'],['log','Logaritmik'],['percent','Persen']].map(([v,n])=>
      `<button data-scale="${v}" class="${settings.scale===v?'on':''}">${n}</button>`).join('')}</div>
    <div class="sheet-sec">Crosshair</div>
    <div class="seg">${[['normal','Biasa'],['magnet','Magnet bar'],['hidden','Sembunyi']].map(([v,n])=>
      `<button data-crosshair="${v}" class="${settings.crosshair===v?'on':''}">${n}</button>`).join('')}</div>
    <p class="mut">Pengaturan tersimpan di perangkat ini dan ikut ekspor cadangan.
    Warna bebas diganti — tidak dikunci dari acuan.</p>`);
  sheetBody.querySelectorAll('[data-theme-bg]').forEach(b=>b.onclick=()=>{
    settings.themeBg=b.dataset.themeBg; applySettings(); openSettings(); });
  sheetBody.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{
    applyCandlePreset(CANDLE_PRESETS.find(x=>x.id===b.dataset.preset)); openSettings(); });
  const upIn=$('#setUpColor'), downIn=$('#setDownColor');
  upIn.oninput=upIn.onchange=()=>{ settings.up=upIn.value; settings.preset='kustom'; applySettings(); };
  downIn.oninput=downIn.onchange=()=>{ settings.down=downIn.value; settings.preset='kustom'; applySettings(); };
  sheetBody.querySelectorAll('[data-set]').forEach(b=>b.onclick=()=>{
    settings[b.dataset.set]=!settings[b.dataset.set]; applySettings(); openSettings(); });
  sheetBody.querySelectorAll('[data-scale]').forEach(b=>b.onclick=()=>{
    settings.scale=b.dataset.scale; applySettings(); openSettings(); });
  sheetBody.querySelectorAll('[data-crosshair]').forEach(b=>b.onclick=()=>{
    settings.crosshair=b.dataset.crosshair; applySettings(); openSettings(); });
}


// ---------- Alert harga (Tahap 4.5): sheet Indonesia di atas alert native
// TradeCanvas; nonaktif disimpan sebagai spesifikasi lokal supaya bisa
// diaktifkan lagi dan ikut cadangan. Berbunyi saat aplikasi terbuka. ----------
const LS_ALERT_OFF='apo.alertsOff.v1';
if(!Array.isArray(disabledAlerts)) disabledAlerts=Array.isArray(lsGet(LS_ALERT_OFF))?lsGet(LS_ALERT_OFF):[];
const ALERT_COND={above:['greaterThan','di atas'],below:['lessThan','di bawah'],
  crossingUp:['crossingUp','memotong naik'],crossingDown:['crossingDown','memotong turun'],
  crossing:['crossing','memotong']};
const COND_ID=Object.fromEntries(Object.values(ALERT_COND).map(([v,n])=>[v,n]));
function syncAlertsWindow(){
  let aktif=[]; try{ aktif=chart.getAlerts()||[]; }catch(_){}
  window.__alerts=[...aktif.map(a=>({...a,enabled:true})),
    ...disabledAlerts.map(a=>({...a,enabled:false}))];
  return window.__alerts;
}
// Alert "di atas/di bawah" yang ambangnya sudah terlewati saat dibuat tidak
// selalu dipicu native (menunggu penyeberangan); evaluasi sendiri tiap detik
// supaya makna Indonesia-nya jujur: harga di atas ambang = terpicu.
const LS_FIRED='apo.alertFired.v1';
let firedKeys=new Set(Array.isArray(lsGet(LS_FIRED))?lsGet(LS_FIRED):[]);
const firedKey=a=>`${a.condition}:${a.price}`;
function tandaiTerpicu(a){
  const k=firedKey(a); if(firedKeys.has(k)) return; firedKeys.add(k);
  lsSet(LS_FIRED,[...firedKeys].slice(-100));
  toast(`Alert terpicu: ${shortSym(curSymbol)} ${COND_ID[a.condition]||''} ${fmtPrice(a.price)}`);
  try{ if(window.Notification&&Notification.permission==='granted')
    new Notification('Alert Apotheosis',{body:`${shortSym(curSymbol)} ${COND_ID[a.condition]||''} ${fmtPrice(a.price)}`}); }catch(_){}
  if(document.querySelector('#alertList')) renderAlertList();
}
setInterval(()=>{
  const last=window.__lastPrice; if(!(last>0)) return;
  let list=[]; try{ list=chart.getAlerts()||[]; }catch(_){}
  for(const a of list){
    if(a.triggered||firedKeys.has(firedKey(a))) continue;
    if((a.condition==='greaterThan'&&last>a.price)||(a.condition==='lessThan'&&last<a.price))
      tandaiTerpicu(a);
  }
},1000);
chart.on('alertTriggered',e=>{
  const a=(e&&e.payload)||{};
  toast(`Alert terpicu: ${shortSym(curSymbol)} ${COND_ID[a.condition]||''} ${fmtPrice(a.price)}`);
  try{ if(window.Notification&&Notification.permission==='granted')
    new Notification('Alert Apotheosis',{body:`${shortSym(curSymbol)} ${COND_ID[a.condition]||''} ${fmtPrice(a.price)}`}); }catch(_){}
  syncAlertsWindow();
  if(document.querySelector('#alertList')) renderAlertList();
});
function renderAlertList(){
  const box=$('#alertList'); if(!box) return;
  const aktif=syncAlertsWindow().filter(a=>a.enabled);
  const rows=[
    ...aktif.map(a=>`<div class="alert-row"><span>${shortSym(curSymbol)} ${COND_ID[a.condition]||a.condition} <b>${fmtPrice(a.price)}</b>
      <small>${(a.triggered||firedKeys.has(firedKey(a)))?'Sudah terpicu':'Aktif — menunggu harga'}</small></span>
      <span class="acts"><button data-alert-toggle="${a.id}">Nonaktifkan</button>
      <button data-alert-del="${a.id}">Hapus</button></span></div>`),
    ...disabledAlerts.map((a,i)=>`<div class="alert-row"><span>${shortSym(curSymbol)} ${COND_ID[a.condition]||a.condition} <b>${fmtPrice(a.price)}</b>
      <small>Nonaktif</small></span>
      <span class="acts"><button data-alert-on="${i}">Aktifkan</button>
      <button data-alert-deloff="${i}">Hapus</button></span></div>`),
  ];
  box.innerHTML=rows.join('')||'<p class="mut">Belum ada alert. Buat dari formulir di atas.</p>';
  box.querySelectorAll('[data-alert-toggle]').forEach(b=>b.onclick=()=>{
    const a=(chart.getAlerts()||[]).find(x=>x.id===b.dataset.alertToggle);
    if(a){ disabledAlerts.push({price:a.price,condition:a.condition,message:a.message,
      channel:a.channel||'price',label:a.label,trigger:a.trigger});
      lsSet(LS_ALERT_OFF,disabledAlerts); chart.removeAlert(a.id); }
    renderAlertList(); });
  box.querySelectorAll('[data-alert-on]').forEach(b=>b.onclick=()=>{
    const a=disabledAlerts.splice(+b.dataset.alertOn,1)[0];
    lsSet(LS_ALERT_OFF,disabledAlerts);
    if(a) try{ chart.addAlert(a.price,a.condition,a.message,a.channel||'price',a.label,
      {trigger:a.trigger}); }catch(_){}
    renderAlertList(); });
  box.querySelectorAll('[data-alert-del]').forEach(b=>b.onclick=()=>{
    chart.removeAlert(b.dataset.alertDel); renderAlertList(); });
  box.querySelectorAll('[data-alert-deloff]').forEach(b=>b.onclick=()=>{
    disabledAlerts.splice(+b.dataset.alertDeloff,1);
    lsSet(LS_ALERT_OFF,disabledAlerts); renderAlertList(); });
}
function openAlerts(){
  const last=window.__lastPrice||0;
  openSheet('Alert',`
    <p class="mut">Alert harga ${fmtTitle(curSymbol)}${last?` · terakhir <b>${fmtPrice(last)}</b>`:''}.
    Alert hanya berbunyi saat aplikasi terbuka.</p>
    <div class="sheet-sec">Harga ambang</div>
    <input id="alertPrice" class="form-in" type="number" inputmode="decimal" step="any"
      placeholder="mis. ${last?Math.round(last*1.05):'50000'}" aria-label="Harga ambang alert">
    <div class="sheet-sec">Kondisi</div>
    <select id="alertCond" class="form-in" aria-label="Kondisi alert">
      <option value="above">Harga di atas ambang</option>
      <option value="below">Harga di bawah ambang</option>
      <option value="crossingUp">Memotong naik melewati ambang</option>
      <option value="crossingDown">Memotong turun melewati ambang</option>
      <option value="crossing">Memotong ambang (arah apa pun)</option>
    </select>
    <button class="btn-primary" id="alertAdd">Tambah alert</button>
    ${window.Notification&&Notification.permission==='default'
      ?'<button class="btn-ghost" id="alertNotif">Izinkan notifikasi</button>':''}
    <div class="sheet-sec">Alert saya</div>
    <div id="alertList"></div>`);
  renderAlertList();
  $('#alertAdd').onclick=()=>{
    const price=parseFloat($('#alertPrice').value);
    if(!(price>0)){ toast('Isi harga ambang yang valid dulu'); return; }
    const cond=ALERT_COND[$('#alertCond').value][0];
    try{ const id=chart.addAlert(price,cond,undefined,'price',shortSym(curSymbol));
      if(!id) throw new Error('ditolak');
      toast('Alert ditambah'); }
    catch(e){ toast('Gagal menambah alert'); }
    renderAlertList(); };
  const nb=$('#alertNotif');
  if(nb) nb.onclick=async()=>{ try{ await Notification.requestPermission(); }catch(_){}
    openAlerts(); };
}
syncAlertsWindow();

// ---------- Backup / restore JSON (tanpa secrets/webhook) ----------
function exportState(){
  let indicators=[];
  try{ indicators=(chart.getActiveIndicators()||[]).map(info=>({id:info.id,
    params:info.params||{},visible:info.visible!==false,
    colors:(info.style&&info.style.colors)||info.colors||undefined})); }catch(_){}
  return {app:'apotheosis',version:APP_VERSION,exportedAt:new Date().toISOString(),
    symbol:curSymbol,timeframe:curTf,
    settings:{candlePreset:settings.preset,volumeOn:settings.volume,
      chart:{...settings},magnet:chart.getDrawingMagnetMode()},
    watchlist:[...WL_KEYS],
    drawings:(()=>{try{return chart.getDrawings()}catch(_){return []}})(),
    alerts:[...(()=>{try{return chart.getAlerts()}catch(_){return []}})(),
      ...disabledAlerts.map(a=>({...a,enabled:false}))],
    indicators};
}
function unduhBerkas(nama,teks,mime){
  // Di APK: bridge native menyimpan ke folder unduhan (blob URL tidak jalan di WebView).
  try{ if(window.ApoAndroid&&ApoAndroid.saveDownload){
    const b64=btoa(unescape(encodeURIComponent(teks)));
    if(ApoAndroid.saveDownload(b64,nama,mime)) return true; } }catch(_){}
  const blob=new Blob([teks],{type:mime});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob); a.download=nama;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  return true;
}
function downloadBackup(){
  unduhBerkas(`apotheosis-cadangan-${new Date().toISOString().slice(0,10)}.json`,
    JSON.stringify(exportState(),null,2),'application/json');
  toast('Cadangan JSON diunduh');
}
async function importState(data){
  if(!data||data.app!=='apotheosis') throw new Error('file bukan backup Apotheosis');
  const hasil=[];
  if(Array.isArray(data.watchlist)){
    const wl=[...new Set(data.watchlist.filter(k=>parseSym(k)))];
    if(wl.length){ WL_KEYS.length=0; WL_KEYS.push(...wl); lsSet(LS_WL,WL_KEYS);
      hasil.push(`watchlist ${wl.length}`); }
  }
  if(data.settings){
    if(data.settings.chart) Object.assign(settings,data.settings.chart);
    else { const p=CANDLE_PRESETS.find(x=>x.id===data.settings.candlePreset);
      if(p){ settings.preset=p.id; settings.up=p.up; settings.down=p.down; }
      settings.volume=!!data.settings.volumeOn; }
    applySettings();
    if(['off','weak','strong'].includes(data.settings.magnet)){
      try{ chart.setDrawingMagnetMode(data.settings.magnet); }catch(_){} syncMagnet(); }
    hasil.push('pengaturan');
  }
  if(Array.isArray(data.indicators)) hasil.push(`indikator ${applyIndicators(data.indicators)}`);
  if(Array.isArray(data.drawings)){
    try{ chart.setDrawings(data.drawings); hasil.push(`gambar ${data.drawings.length}`); }
    catch(_){ hasil.push('gambar gagal'); }
  }
  if(Array.isArray(data.alerts)){
    const r=applyAlerts(data.alerts);
    hasil.push(`alert ${r.ok}${r.gagal?` (${r.gagal} gagal)`:''}`);
  }
  if(parseSym(data.symbol)&&data.symbol!==curSymbol) await setSymbol(data.symbol);
  if(data.timeframe&&data.timeframe!==curTf) await setTf(data.timeframe);
  saveSettings(); persistState(true);
  return hasil.join(', ');
}
window.__exportState=exportState; window.__importState=importState;


// Cadangan (Tahap 4.5): ekspor/impor JSON tanpa secrets, validasi whitelist,
// pratinjau sebelum menerapkan, snapshot pra-restore untuk membatalkan.
const LS_SNAPSHOT='apotheosis.snapshot.v1';
function validateBackup(data){
  if(!data||typeof data!=='object'||Array.isArray(data))
    return {ok:false,error:'Berkas bukan cadangan Apotheosis (bukan objek JSON).'};
  if(data.app!=='apotheosis')
    return {ok:false,error:'Bukan cadangan Apotheosis (penanda app tidak cocok).'};
  const rahasia=[];
  (function scan(o,path){ if(!o||typeof o!=='object') return;
    for(const k of Object.keys(o)){ if(/api[_-]?key|secret|password|keystore|token|webhook/i.test(k))
      rahasia.push(path+k); scan(o[k],path+k+'.'); } })(data,'');
  if(rahasia.length) return {ok:false,
    error:'Cadangan ditolak: berisi kunci rahasia ('+rahasia[0]+'). Cadangan Apotheosis tidak pernah berisi rahasia.'};
  if(data.watchlist!==undefined&&!Array.isArray(data.watchlist))
    return {ok:false,error:'Cadangan tidak valid: daftar pantau harus berupa daftar.'};
  for(const k of ['drawings','alerts','indicators'])
    if(data[k]!==undefined&&!Array.isArray(data[k]))
      return {ok:false,error:`Cadangan tidak valid: ${k} harus berupa daftar.`};
  if(data.settings!==undefined&&(typeof data.settings!=='object'||Array.isArray(data.settings)))
    return {ok:false,error:'Cadangan tidak valid: pengaturan harus berupa objek.'};
  const wl=[...new Set((data.watchlist||[]).filter(k=>parseSym(k)))];
  return {ok:true,ringkas:{watchlist:wl.length,
    drawings:(data.drawings||[]).length,alerts:(data.alerts||[]).length,
    indicators:(data.indicators||[]).length,
    symbol:parseSym(data.symbol)?data.symbol:'—',timeframe:data.timeframe||'—',
    exportedAt:data.exportedAt||'—'}};
}
window.__validateBackup=validateBackup;
function openBackup(){
  let pending=null;
  const adaSnapshot=!!localStorage.getItem(LS_SNAPSHOT);
  openSheet('Cadangan',`
    <p class="mut">Ekspor/impor daftar pantau, pengaturan, indikator, gambar, dan alert
    sebagai JSON. Tanpa API key, tanpa kata sandi, tanpa rahasia apa pun.</p>
    <button class="btn-primary" id="backupExport">Ekspor cadangan JSON</button>
    <div class="sheet-sec">Impor cadangan</div>
    <button class="btn-ghost" id="backupFileBtn">Pilih berkas cadangan…</button>
    <input type="file" id="backupFile" accept="application/json,.json" hidden>
    <textarea id="backupText" class="form-in" placeholder="…atau tempel isi JSON cadangan di sini"
      aria-label="Isi JSON cadangan"></textarea>
    <button class="btn-ghost" id="backupPreview">Pratinjau impor</button>
    <div id="backupPreviewBox" role="status"></div>
    <button class="btn-primary" id="backupApply" disabled>Terapkan impor</button>
    ${adaSnapshot?'<button class="btn-ghost" id="backupRestoreSnapshot">Pulihkan snapshot pra-impor</button>':''}
    <p class="mut">Sebelum impor diterapkan, keadaan sekarang disimpan sebagai
    snapshot pra-impor supaya bisa dibatalkan.</p>`);
  $('#backupExport').onclick=downloadBackup;
  const fileIn=$('#backupFile');
  $('#backupFileBtn').onclick=()=>fileIn.click();
  fileIn.onchange=async()=>{ const f=fileIn.files&&fileIn.files[0]; if(!f) return;
    $('#backupText').value=await f.text(); fileIn.value=''; $('#backupPreview').click(); };
  $('#backupPreview').onclick=()=>{
    const box=$('#backupPreviewBox'); pending=null; $('#backupApply').disabled=true;
    let data; try{ data=JSON.parse($('#backupText').value); }
    catch(e){ box.textContent='Impor gagal: isi bukan JSON yang valid.'; return; }
    const v=validateBackup(data);
    if(!v.ok){ box.textContent=v.error; return; }
    pending=data;
    box.innerHTML=`Pratinjau cadangan (${v.ringkas.exportedAt}):<br>`+
      `Daftar pantau: <b>${v.ringkas.watchlist}</b> simbol · Gambar: <b>${v.ringkas.drawings}</b> · `+
      `Alert: <b>${v.ringkas.alerts}</b> · Indikator: <b>${v.ringkas.indicators}</b><br>`+
      `Simbol: ${v.ringkas.symbol} · Timeframe: ${v.ringkas.timeframe}<br>`+
      `Keadaan sekarang akan disimpan sebagai snapshot dulu.`;
    $('#backupApply').disabled=false;
  };
  $('#backupApply').onclick=async()=>{
    if(!pending) return;
    try{ localStorage.setItem(LS_SNAPSHOT,JSON.stringify(exportState())); }catch(_){}
    try{ const hasil=await importState(pending);
      closeSheet(); toast('Cadangan diterapkan: '+hasil); }
    catch(e){ toast('Impor gagal: '+(e.message||e)); }
  };
  const rs=$('#backupRestoreSnapshot');
  if(rs) rs.onclick=async()=>{
    try{ const snap=JSON.parse(localStorage.getItem(LS_SNAPSHOT));
      const hasil=await importState(snap);
      closeSheet(); toast('Snapshot dipulihkan: '+hasil); }
    catch(e){ toast('Pulihkan snapshot gagal: '+(e.message||e)); }
  };
}

// ---------- Tentang & lisensi (atribusi MIT TradeCanvas wajib) ----------
const TRADECANVAS_LICENSE=`MIT License

Copyright (c) 2026 TradeCanvas Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;
function openAbout(){
  openSheet('Tentang Apotheosis',`
    <p class="mut">Apotheosis versi ${APP_VERSION} — analisa teknikal chart crypto
    (Binance, Bybit, Bitget, OKX; spot &amp; perpetual, data publik).
    Tanpa order sungguhan, tanpa API key pribadi.</p>
    <div class="sheet-sec">Lisensi pihak ketiga</div>
    <p class="mut">Mesin chart memakai <b>TradeCanvas</b> (@tradecanvas/chart 3.17.1)
    berlisensi MIT. Teks lisensi lengkap:</p>
    <pre id="licenseText" style="white-space:pre-wrap;font-size:12px;line-height:1.5;
      background:rgba(255,255,255,.06);border-radius:12px;padding:12px;margin:8px 0">${TRADECANVAS_LICENSE}</pre>
    <button class="row" id="aboutBack"><b>Kembali</b><span>Lainnya</span></button>`);
  $('#aboutBack').onclick=openMore;
}

function openMore(){
  openSheet('Lainnya',`
    <button class="row" id="moreSettings"><b>Pengaturan Chart</b><span>Tema, candle, grid, sumbu, skala</span></button>
    <button class="row" id="moreInd"><b>Indikator</b><span>Tambah / atur</span></button>
    <button class="row" id="moreAlert"><b>Alert</b><span>Harga ambang</span></button>
    <button class="row" id="moreReplay"><b>Replay</b><span>Putar ulang bar</span></button>
    <button class="row" id="moreBackup"><b>Cadangan</b><span>Ekspor / impor JSON + pratinjau</span></button>
    <button class="row" id="moreExport"><b>Ekspor backup JSON</b><span>Watchlist, gambar, alert, pengaturan</span></button>
    <button class="row" id="moreImport"><b>Impor backup JSON</b><span>Pulihkan dari berkas (snapshot dulu)</span></button>
    <input type="file" id="importFile" accept="application/json,.json" hidden>
    <button class="row" id="moreAbout"><b>Tentang &amp; Lisensi</b><span>Versi ${APP_VERSION} · TradeCanvas MIT</span></button>
    <p class="mut">Data publik Binance/Bybit/Bitget/OKX. Tanpa order, tanpa API key pribadi.</p>`);
  $('#moreSettings').onclick=openSettings;
  $('#moreInd').onclick=openIndicators;
  $('#moreAlert').onclick=openAlerts;
  $('#moreBackup').onclick=openBackup;
  $('#moreExport').onclick=downloadBackup;
  const importFile=$('#importFile');
  $('#moreImport').onclick=()=>importFile.click();
  importFile.onchange=async()=>{ const f=importFile.files&&importFile.files[0]; if(!f) return;
    try{ const data=JSON.parse(await f.text());
      const v=validateBackup(data);
      if(!v.ok) throw new Error(v.error);
      try{ localStorage.setItem(LS_SNAPSHOT,JSON.stringify(exportState())); }catch(_){}
      const hasil=await importState(data);
      closeSheet(); toast('Backup dipulihkan: '+hasil); }
    catch(e){ toast('Impor gagal: '+(e.message||e)); }
    importFile.value=''; };
  $('#moreAbout').onclick=openAbout;
  $('#moreReplay').onclick=()=>{ closeSheet(); try{ widget.toggleReplay(); }catch(e){ console.error(e); } };
}

// ---------- Watchlist sendiri: bursa+tipe terbedakan, Vol setara USDT,
// baris gagal berpenanda basi (bukan hilang diam-diam) + Coba lagi ----------
const WL_DEFAULT=[
  'OKX:BTCUSDT.P','BITGET:BTCUSDT.P','BINANCE:BTCUSDT.P','BYBIT:BTCUSDT.P',
  'OKX:ETHUSDT.P','BITGET:ETHUSDT.P','BINANCE:ETHUSDT.P','BYBIT:ETHUSDT.P',
  'OKX:SOLUSDT.P','OKX:BTCUSDT','BITGET:BTCUSDT',
];
const WL_KEYS=[...new Set((Array.isArray(lsGet(LS_WL))?lsGet(LS_WL):WL_DEFAULT)
  .filter(k=>parseSym(k)))];
if(!WL_KEYS.length) WL_KEYS.push(...WL_DEFAULT);
function fmtVol(v){ if(v==null||!isFinite(v)) return '—';
  const a=Math.abs(v);
  const f=(x,s)=>x.toLocaleString('id-ID',{maximumFractionDigits:2})+' '+s;
  if(a>=1e12) return f(v/1e12,'T'); if(a>=1e9) return f(v/1e9,'M');
  if(a>=1e6) return f(v/1e6,'jt'); if(a>=1e3) return f(v/1e3,'rb');
  return f(v,''); }
async function renderWatchlist(){
  const box=$('#wlTable'); if(!box) return;
  const quotes=await adapter.fetchQuotes(WL_KEYS);
  if(!document.querySelector('#wlTable')) return; // sheet sudah diganti
  const byKey=new Map(quotes.map(q=>[q.symbol,q]));
  box.innerHTML=`<div class="wl-head"><span>Simbol</span><span>Bursa</span>`+
    `<span class="wl-num">Terakhir</span><span class="wl-num">Ubah%</span>`+
    `<span class="wl-num">Vol</span><span></span></div>`+
    WL_KEYS.map(k=>{ const p=parseSym(k), q=byKey.get(k);
      const ex=`${EX_LABEL[p.ex]} ${p.perp?'Perp':'Spot'}`;
      if(!q||q.stale) return `<button class="wl-row stale" data-wl-key="${k}">`+
        `<span class="wl-sym">${shortSym(k)}</span><span class="wl-ex">${ex}</span>`+
        `<span class="wl-num wl-stale">basi</span><span class="wl-num">—</span>`+
        `<span class="wl-num">—</span><span class="wl-del" data-wl-del="${k}" aria-label="Hapus ${k}">×</span></button>`;
      const cls=q.changePercent>=0?'up':'down';
      return `<button class="wl-row" data-wl-key="${k}">`+
        `<span class="wl-sym">${shortSym(k)}</span><span class="wl-ex">${ex}</span>`+
        `<span class="wl-num">${fmtPrice(q.last)}</span>`+
        `<span class="wl-num ${cls}">${fmtPct(q.changePercent)}</span>`+
        `<span class="wl-num">${fmtVol(q.volumeUsdt)}</span>`+
        `<span class="wl-del" data-wl-del="${k}" aria-label="Hapus ${k}">×</span></button>`; }).join('');
  box.querySelectorAll('[data-wl-key]').forEach(r=>r.onclick=()=>{
    closeSheet(); setSymbol(r.dataset.wlKey); });
  box.querySelectorAll('[data-wl-del]').forEach(x=>x.onclick=e=>{
    e.stopPropagation();
    const i=WL_KEYS.indexOf(x.dataset.wlDel);
    if(i>=0){ WL_KEYS.splice(i,1); lsSet(LS_WL,WL_KEYS); renderWatchlist(); } });
}
function openWatchlist(){
  openSheet('Daftar Pantau',
    `<div id="wlTable"><p class="mut">Memuat harga live…</p></div>`+
    `<button id="wlRetry">Coba lagi</button> `+
    `<button id="wlAdd">+ Tambah ${shortSym(curSymbol)} (${EX_LABEL[parseSym(curSymbol)?.ex]||''})</button> `+
    `<button id="wlReset">Reset bawaan</button>`+
    `<p class="mut">Vol = volume 24 jam setara USDT. Baris basi = bursa gagal `+
    `dijangkau dari jaringan ini; ketuk Coba lagi atau pilih bursa lain. `+
    `Hapus baris lewat tombol × di kanan tiap baris.</p>`);
  $('#wlRetry').onclick=()=>{ adapter.clearGeoBlockCache(); renderWatchlist(); };
  $('#wlAdd').onclick=()=>{
    if(WL_KEYS.includes(curSymbol)){ toast('Sudah ada di Daftar Pantau'); return; }
    WL_KEYS.push(curSymbol); lsSet(LS_WL,WL_KEYS); openWatchlist();
    toast(shortSym(curSymbol)+' ditambah ke Daftar Pantau'); };
  $('#wlReset').onclick=()=>{ WL_KEYS.length=0; WL_KEYS.push(...WL_DEFAULT);
    lsSet(LS_WL,WL_KEYS); openWatchlist(); };
  renderWatchlist();
}


// ---------- Nav + toolbar wiring ----------
$('#navSearch').onclick=openSearch;
$('#symBtn').onclick=openSearch;
$('#tbInd').onclick=openIndicators;
$('#navWatch').onclick=openWatchlist;
$('#navChart').onclick=()=>{ closeSheet(); try{ widget.closePanel(); }catch(_){}
  chart.scrollToEnd&&chart.scrollToEnd(); };
const openAlert=openAlerts;
$('#navAlert').onclick=openAlert;
$('#tbAlert').onclick=openAlert;
$('#tbReplay').onclick=()=>{ try{ widget.toggleReplay(); }catch(e){ console.error(e); } };
$('#navMore').onclick=openMore;
// Rentang awal: ~100 candle terlihat + 5 bar ruang kanan (sekali saat data siap,
// dan sesudah ganti simbol/timeframe — bukan melawan zoom pemakai).
function fitDefaultRange(){
  try{
    const data=chart.getData(); if(!data||data.length<30) return false;
    const last=data[data.length-1], prev=data[data.length-2];
    const step=last.time-prev.time; if(!(step>0)) return false;
    const n=Math.min(100,data.length);
    chart.setVisibleRange(last.time-(n-1)*step, last.time+5*step);
    return true;
  }catch(_){ return false; }
}
let bootFitted=false;
const bootFit=setInterval(()=>{ if(fitDefaultRange()){ bootFitted=true; clearInterval(bootFit); } },400);
setTimeout(()=>clearInterval(bootFit),20000);
window.__fitDefaultRange=fitDefaultRange;

// State gambar/alert/indikator disimpan lokal berkala (hanya bila berubah),
// supaya tidak hilang saat aplikasi ditutup. Backup JSON = jalur pindah HP.
let lastStateJson='';
function persistState(force){
  try{
    const st={drawings:chart.getDrawings(),alerts:[...chart.getAlerts(),...disabledAlerts.map(a=>({...a,enabled:false}))],
      indicators:(chart.getActiveIndicators()||[]).map(info=>({id:info.id,
        params:info.params||{},visible:info.visible!==false,
        colors:(info.style&&info.style.colors)||info.colors||undefined}))};
    const j=JSON.stringify(st);
    if(force||j!==lastStateJson){ lastStateJson=j; lsSet(LS_STATE,st); }
  }catch(_){}
}
setInterval(()=>persistState(false),3000);
window.__persistState=persistState; window.__watchlist=WL_KEYS; syncAlertsWindow();

// Tombol Back Android (MainActivity memanggil window.__apoBack):
// tutup sheet dulu; false = biar native yang menangani (keluar aplikasi).
window.__apoBack=()=>{
  if(sheet.classList.contains('open')){ closeSheet(); return true; }
  try{ if(widget.closePanel&&widget.closePanel()) return true; }catch(_){}
  return false;
};
window.__ready=true;
