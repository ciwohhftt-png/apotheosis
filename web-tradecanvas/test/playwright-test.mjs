// Tes pemakai asli runtime terintegrasi Apotheosis 1.9.0 (TradeCanvas):
// Playwright HP 412x915 + laptop 1440x900 terhadap app/src/main/assets/www.
// Jalankan: npm run build && node server.mjs (terminal lain) && npm test
// Server relay dipakai karena Chromium di komputer ini tidak bisa lewat proxy egress;
// data tetap live dari OKX/Bitget publik (relay hanya meneruskan).
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const require = createRequire('/home/hatch/workspace/apotheosis/web/package.json');
const { chromium } = require('playwright');
const SHOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)),
  '../../docs/rombak-tradecanvas-20261227');
fs.mkdirSync(SHOT, {recursive:true});
const URL_ = process.env.PROTO_URL || 'http://127.0.0.1:4173/?relay=1';

let pass=0, fail=0; const lines=[];
function check(name, ok, detail=''){
  if(ok){pass++;}else{fail++;}
  lines.push(`${ok?'PASS':'FAIL'}  ${name}${detail?' — '+detail:''}`);
  console.log(lines[lines.length-1]);
}
const sleep = ms => new Promise(r=>setTimeout(r,ms));

const browser = await chromium.launch();
const page = await browser.newPage({viewport:{width:412,height:915}, hasTouch:true, isMobile:true, deviceScaleFactor:2});
page.setDefaultTimeout(8000);
const errors=[];
page.on('console', m=>{ if(m.type()==='error') errors.push(m.text()); });
page.on('pageerror', e=>errors.push('PAGEERROR '+e.message));

await page.goto(URL_, {waitUntil:'domcontentloaded', timeout:60000});
await page.waitForFunction(()=>window.__ready && window.__lastPrice>0, null, {timeout:30000}).catch(()=>{});
await sleep(3500);
check('boot: halaman siap + harga live tampil', await page.evaluate(()=>!!window.__ready && window.__lastPrice>0),
  'harga='+await page.evaluate(()=>window.__lastPrice));
const bootAppErrors = errors.filter(e=>!/ERR_TUNNEL|Failed to load resource/.test(e));
check('boot: tanpa error console aplikasi (resource geo-block dicatat terpisah)',
  bootAppErrors.length===0,
  bootAppErrors.slice(0,3).join(' | ')||(`0 error aplikasi; ${errors.length} resource geo-block`));
const bars = await page.evaluate(()=>window.__widget.getChart().getData().length);
check('riwayat candle OKX BTCUSDT.P termuat', bars>=100, bars+' bar');

// Kulit keadaan default TANPA ketuk apa pun
const skin = await page.evaluate(()=>{
  const c=window.__widget.getChart(); const r=c.getVisibleTimeRange(); const data=c.getData();
  const inView=data.filter(b=>r&&b.time>=r.from&&b.time<=r.to).length;
  const rail=document.querySelector('#rail'); const rr=rail.getBoundingClientRect();
  const hdr=document.querySelector('#hdr');
  return { inView,
    railVisible: getComputedStyle(rail).visibility!=='hidden', railW:Math.round(rr.width),
    railX:Math.round(rr.x), railRight:Math.round(412-rr.right),
    title:document.querySelector('#symName').textContent,
    hdrText:hdr.innerText.replace(/\n/g,' '),
    nav:[...document.querySelectorAll('#nav .nav-lb')].map(e=>e.textContent),
    legend:document.querySelector('#legend').innerText.replace(/\n/g,' | '),
    ohlcHidden:document.querySelector('#ohlcRow').hidden,
    fabVisible:(()=>{const f=document.querySelector('.tcw-sidebar-fab');
      return f?getComputedStyle(f).display!=='none':false;})(),
  };
});
check('kulit: 90-110 candle terlihat default', skin.inView>=90 && skin.inView<=110, skin.inView+' candle');
check('tahap1: rail ramping ±29 persis acuan, selalu terlihat, kanan sebelum sumbu harga',
  skin.railVisible && skin.railW>=27 && skin.railW<=31 && skin.railX>300 && skin.railRight>=60 && skin.railRight<=76,
  `lebar=${skin.railW} x=${skin.railX} jarak-kanan=${skin.railRight}`);
check('kulit: FAB pensil widget disembunyikan', skin.fabVisible===false);
check('kulit: header judul satu baris format acuan, tanpa harga/pill TF',
  /^BTCUSDT\.P · Bitcoin Perpetual · OKX$/.test(skin.title) && !/\d{2}\.\d{3}/.test(skin.hdrText),
  skin.title);
check('kulit: nav bawah 5 label Indonesia',
  JSON.stringify(skin.nav)===JSON.stringify(['Daftar Pantau','Chart','Jelajahi','Alert','Lainnya']),
  skin.nav.join(', '));
check('tahap1: legend EMA 20/50/200 TANPA nilai, OHLC sembunyi tanpa crosshair',
  /EMA 20/.test(skin.legend) && /EMA 50/.test(skin.legend) && /EMA 200/.test(skin.legend) && skin.ohlcHidden
    && !/\d{1,3}\.\d{3}/.test(skin.legend) && !/\d+,\d{2}/.test(skin.legend),
  skin.legend);
check('koreksi Leo 01:45: logo tunggal — satu ikon koin header, tanpa watermark simbol dobel di kanvas',
  await page.evaluate(()=>document.querySelectorAll('#coinIcon').length===1 && window.__watermark===''),
  'ikon='+await page.evaluate(()=>document.querySelectorAll('#coinIcon').length)+
  ' watermark='+await page.evaluate(()=>JSON.stringify(window.__watermark)));
await page.screenshot({path:path.join(SHOT,'01-hp-utama.png')});

// Legend lipat + eye-off per indikator
await page.click('#legendFold'); await sleep(400);
check('legend bisa dilipat', await page.evaluate(()=>
  getComputedStyle(document.querySelector('#legendList')).display==='none'));
await page.click('#legendFold'); await sleep(400);
await page.locator('[data-eye]').first().click(); await sleep(500);
check('eye-off indikator pertama menyembunyikan garisnya', await page.evaluate(()=>
  window.__widget.getChart().getActiveIndicators()[0].visible===false));
await page.locator('[data-eye]').first().click(); await sleep(500);
check('eye-on mengembalikan indikator', await page.evaluate(()=>
  window.__widget.getChart().getActiveIndicators()[0].visible===true));

// Live bergerak: tick bertambah
const t1 = await page.evaluate(()=>window.__liveTicks||0);
await sleep(7000);
const t2 = await page.evaluate(()=>window.__liveTicks||0);
check('live OKX bergerak (tick/bar masuk)', t2>t1, `tick ${t1} -> ${t2}`);

// Adapter history 4 kombinasi + Binance/Bybit bawaan
const hist = await page.evaluate(async()=>{
  const a=window.__adapter, out={};
  for(const s of ['OKX:BTCUSDT.P','OKX:BTCUSDT','BITGET:BTCUSDT.P','BITGET:BTCUSDT']){
    try{ const b=await a.fetchHistory(s,'15m',50); out[s]=b.length; }catch(e){ out[s]='ERR '+e.message; } }
  for(const s of ['BINANCE:BTCUSDT','BYBIT:BTCUSDT.P']){
    try{ const b=await a.fetchHistory(s,'15m',10); out[s]=b.length; }catch(e){ out[s]='ERR '+String(e.message||e).slice(0,80); } }
  return out;
});
console.log('history:', JSON.stringify(hist));
check('adapter OKX perp+spot riwayat', hist['OKX:BTCUSDT.P']>=40 && hist['OKX:BTCUSDT']>=40, JSON.stringify(hist));
check('adapter Bitget perp+spot riwayat', hist['BITGET:BTCUSDT.P']>=40 && hist['BITGET:BTCUSDT']>=40);
check('adapter bawaan Binance/Bybit dicoba (hasil dicatat apa adanya)',
  hist['BINANCE:BTCUSDT']!==undefined && hist['BYBIT:BTCUSDT.P']!==undefined,
  `Binance=${hist['BINANCE:BTCUSDT']} Bybit=${hist['BYBIT:BTCUSDT.P']}`);

// Tahap 2: routing 4 bursa spot+perp + error jujur + banner Indonesia
const route = await page.evaluate(async()=>{
  const out={parse:{},hist:{},search:[]};
  for(const s of ['BINANCE:BTCUSDT','BINANCE:BTCUSDT.P','BYBIT:BTCUSDT','BYBIT:BTCUSDT.P','OKX:ETHUSDT','BITGET:ETHUSDT.P'])
    out.parse[s]=window.__parseSym?window.__parseSym(s):null;
  for(const s of ['BINANCE:BTCUSDT','BINANCE:BTCUSDT.P','BYBIT:BTCUSDT','BYBIT:BTCUSDT.P']){
    try{ const b=await window.__adapter.fetchHistory(s,'15m',10); out.hist[s]=b.length; }
    catch(e){ out.hist[s]='ERR '+String(e.message||e).slice(0,90); } }
  out.search=(await window.__adapter.searchSymbols('BTC')).map(x=>x.symbol);
  return out;
});
console.log('route:', JSON.stringify(route));
check('tahap2: parse simbol 4 bursa spot+perp',
  route.parse['BINANCE:BTCUSDT.P']?.perp===true && route.parse['BINANCE:BTCUSDT']?.perp===false &&
  route.parse['BYBIT:BTCUSDT.P']?.ex==='BYBIT' && route.parse['OKX:ETHUSDT']?.ex==='OKX',
  JSON.stringify(route.parse));
check('tahap2: Binance/Bybit riwayat live ATAU error HTTP jujur (geo-block dicatat, bukan karangan)',
  ['BINANCE:BTCUSDT','BINANCE:BTCUSDT.P','BYBIT:BTCUSDT','BYBIT:BTCUSDT.P'].every(k=>
    (typeof route.hist[k]==='number'&&route.hist[k]>=5)||/HTTP (451|403|502)/.test(route.hist[k])),
  JSON.stringify(route.hist));
check('tahap2: pencarian mencakup Binance+Bybit spot+perp',
  ['BINANCE:BTCUSDT','BINANCE:BTCUSDT.P','BYBIT:BTCUSDT','BYBIT:BTCUSDT.P'].every(k=>route.search.includes(k)),
  route.search.join(','));
await page.evaluate(()=>window.__setSymbol('BINANCE:BTCUSDT.P')); await sleep(6000);
const banner = await page.evaluate(()=>{ const b=document.querySelector('#dataBanner');
  return b?{hidden:b.hidden,text:b.innerText.replace(/\n/g,' '),
    fallbackOkx:!document.querySelector('#dataFallbackOkx')?.hidden,
    fallbackBitget:!document.querySelector('#dataFallbackBitget')?.hidden}
    :{hidden:true,text:'(tidak ada banner)'}; });
await page.screenshot({path:path.join(SHOT,'11-hp-banner-geo-block.png')});
check('tahap2: banner Indonesia jujur saat Binance geo-block (atau live tanpa banner)',
  (banner.hidden===false && /Binance|tidak tersedia|terputus|basi/i.test(banner.text) && /Coba lagi/.test(banner.text)
    && banner.fallbackOkx && banner.fallbackBitget)
    || (banner.hidden===true && typeof route.hist['BINANCE:BTCUSDT.P']==='number'),
  JSON.stringify(banner));
await page.evaluate(()=>window.__setSymbol('OKX:BTCUSDT.P')); await sleep(5000);
check('tahap2: banner sembunyi lagi saat live OKX', await page.evaluate(()=>
  document.querySelector('#dataBanner').hidden===true &&
  getComputedStyle(document.querySelector('#dataBanner')).display==='none'));

// Pan
const range = ()=>page.evaluate(()=>window.__widget.getChart().getVisibleTimeRange());
const r0 = await range();
await page.mouse.move(200,420); await page.mouse.down();
await page.mouse.move(90,420,{steps:14}); await page.mouse.up(); await sleep(700);
const r1 = await range();
check('pan seret chart menggeser rentang waktu', JSON.stringify(r0)!==JSON.stringify(r1),
  `${JSON.stringify(r0)} -> ${JSON.stringify(r1)}`);
// Wheel zoom
await page.mouse.move(200,420); await page.mouse.wheel(0,-600); await sleep(700);
const r2 = await range();
const width = r => (r.to??r.end??0)-(r.from??r.start??0);
check('wheel zoom mengubah lebar rentang', width(r2)!==width(r1) && width(r2)>0, `${width(r1)} -> ${width(r2)}`);
// Pinch dua jari (CDP touch)
try{
  const cdp = await page.context().newCDPSession(page);
  const pts=(d)=>[{x:200-d,y:420,id:1},{x:200+d,y:420,id:2}];
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:pts(40)});
  for(const d of [60,85,110]){ await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:pts(d)}); await sleep(120); }
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await sleep(700);
  const r3 = await range();
  check('pinch dua jari zoom', width(r3)!==width(r2), `${width(r2)} -> ${width(r3)}`);
}catch(e){ check('pinch dua jari zoom', false, String(e.message||e)); }

// Crosshair long-press: baris OHLC sendiri tampil satu baris + % bertanda
await page.evaluate(()=>window.__fitDefaultRange()); await sleep(600);
await page.mouse.move(180,380); await page.mouse.down(); await sleep(900);
const ohlcDuring = await page.evaluate(()=>document.querySelector('#ohlcRow')?.innerText||'');
await page.screenshot({path:path.join(SHOT,'02-hp-crosshair.png')});
await page.mouse.up(); await sleep(400);
check('crosshair long-press tampil (OHLC satu baris + % bertanda)',
  /O\s[\d.,]+\sH\s[\d.,]+\sL\s[\d.,]+\sC\s[\d.,]+\s[+-][\d.,]+%/.test(ohlcDuring), ohlcDuring);

// Gambar trendline dari rail custom + seret badan + seret ujung
await page.evaluate(()=>window.__widget.getChart().scrollToEnd?.());
await sleep(500);
await page.click('.rail-btn[data-tool="trendLine"]'); await sleep(400);
check('rail: alat garis tren aktif', await page.evaluate(()=>
  window.__widget.getChart().getDrawingTool()==='trendLine'));
await page.mouse.click(70,340); await sleep(350);
await page.mouse.move(240,230); await sleep(250);
await page.mouse.click(240,230); await sleep(700);
const drawings = ()=>page.evaluate(()=>window.__widget.getChart().getDrawings());
let d = await drawings();
check('gambar trendline dua klik', d.length===1 && d[0].type==='trendLine', JSON.stringify(d[0]?.anchors||[]));
await page.screenshot({path:path.join(SHOT,'03-hp-gambar-terpilih.png')});
const beforeBody = JSON.stringify(d[0]?.anchors);
await page.mouse.move(155,285); await page.mouse.down();
await page.mouse.move(155,345,{steps:12}); await page.mouse.up(); await sleep(600);
d = await drawings();
check('seret badan garis memindah kedua anchor', d.length===1 && JSON.stringify(d[0].anchors)!==beforeBody,
  JSON.stringify(d[0]?.anchors||[]));
const beforeEnd = JSON.stringify(d[0]?.anchors);
await page.mouse.move(240,290); await page.mouse.down();
await page.mouse.move(275,250,{steps:12}); await page.mouse.up(); await sleep(600);
d = await drawings();
check('seret ujung garis mengubah anchor ujung', d.length===1 && JSON.stringify(d[0].anchors)!==beforeEnd,
  JSON.stringify(d[0]?.anchors||[]));

// Magnet siklus dari rail: mati -> lemah -> kuat (snap selalu)
await page.click('#railMagnet'); await sleep(400);
check('magnet lemah dinyalakan dari rail', await page.evaluate(()=>
  window.__widget.getChart().getDrawingMagnetMode())==='weak',
  'label='+await page.evaluate(()=>document.querySelector('#railMagnet').getAttribute('aria-label')));
await page.click('#railMagnet'); await sleep(400);
check('magnet kuat dari siklus rail', await page.evaluate(()=>
  window.__widget.getChart().getDrawingMagnetMode())==='strong');
// gambar garis kedua dengan magnet kuat: anchor harus menempel OHLC salah satu bar
await page.click('.rail-btn[data-tool="trendLine"]'); await sleep(400);
await page.mouse.click(90,300); await sleep(350);
await page.mouse.move(220,260); await sleep(250);
await page.mouse.click(220,260); await sleep(700);
d = await drawings();
const snap = await page.evaluate(()=>{
  const chart=window.__widget.getChart(); const ds=chart.getDrawings(); const data=chart.getData();
  const last=ds[ds.length-1]; if(!last) return {ok:false};
  const prices=new Set(); data.forEach(b=>{[b.open,b.high,b.low,b.close].forEach(p=>prices.add(Math.round(p*100)/100));});
  return {ok:last.anchors.some(a=>prices.has(Math.round(a.price*100)/100)), anchors:last.anchors};
});
check('magnet snap anchor ke OHLC bar', d.length>=2 && snap.ok, JSON.stringify(snap.anchors||[]));
await page.click('#railMagnet'); await sleep(400);
check('magnet dimatikan dari siklus rail', await page.evaluate(()=>
  window.__widget.getChart().getDrawingMagnetMode())==='off');

// Hapus gambar terpilih dari rail + undo/redo toolbar
await page.evaluate(()=>{ const c=window.__widget.getChart();
  c.selectDrawing(c.getDrawings()[1].id); });
await sleep(400);
check('tombol hapus rail aktif saat gambar terpilih', await page.evaluate(()=>
  !document.querySelector('#railDelete').disabled));
await page.click('#railDelete'); await sleep(600);
d = await drawings();
check('hapus gambar terpilih dari rail', d.length===1, d.length+' gambar tersisa');
check('undo toolbar aktif sesudah hapus', await page.evaluate(()=>
  !document.querySelector('#tbUndo').disabled));
await page.click('#tbUndo'); await sleep(600);
d = await drawings();
check('undo mengembalikan gambar terhapus', d.length===2, d.length+' gambar');
await page.click('#tbRedo'); await sleep(600);
d = await drawings();
check('redo menghapus lagi', d.length===1, d.length+' gambar');

// Semua alat: sidebar widget bawaan tampil/sembunyi
await page.click('#railAll'); await sleep(700);
check('semua alat membuka sidebar widget bawaan', await page.evaluate(()=>{
  const e=document.querySelector('.tcw-sidebar'); if(!e) return false;
  const r=e.getBoundingClientRect(); const cs=getComputedStyle(e);
  return cs.display!=='none' && cs.visibility!=='hidden' &&
    r.width>=40 && r.x>=0 && r.right<=412 && r.height>200; }));
await page.screenshot({path:path.join(SHOT,'03b-hp-semua-alat.png')});
await page.click('#railAll'); await sleep(500);
check('semua alat menutup sidebar widget', await page.evaluate(()=>{
  const e=document.querySelector('.tcw-sidebar');
  return !e || getComputedStyle(e).display==='none'; }));

// Indikator EMA + RSI lewat toolbar shell (EMA default sudah ada; tambah satu lagi + RSI)
await page.click('#tbInd'); await sleep(600);
await page.locator('#sheetBody [data-ind="ema"]').click(); await sleep(1200);
await page.click('#tbInd'); await sleep(600);
await page.locator('#sheetBody [data-ind="rsi"]').click(); await sleep(1500);
const indText = await page.evaluate(()=>document.querySelector('#legend')?.innerText||'');
check('indikator EMA tampil di legend', /EMA/.test(indText), indText.replace(/\n/g,' | ').slice(0,120));
check('indikator RSI tampil di legend', /RSI/.test(indText));
await page.screenshot({path:path.join(SHOT,'04-hp-indikator.png')});


// ===== Tahap 4.4: pengaturan + indikator + dialog gambar + sisa legend/pane =====
const paneLbl = await page.evaluate(()=>document.querySelector('#paneLabels')?.innerText||'');
check('tahap4.4: label pane RSI bahasa Indonesia', /Indeks Kekuatan Relatif/.test(paneLbl), paneLbl.replace(/\n/g,' | '));
const foldPos = await page.evaluate(()=>{ const f=document.querySelector('#legendFold').getBoundingClientRect();
  const l=document.querySelector('#legendList').getBoundingClientRect();
  return {foldY:Math.round(f.y), listY:Math.round(l.y), listH:Math.round(l.height)}; });
check('tahap4.4: tombol lipat legend di BAWAH daftar seperti acuan',
  foldPos.listH>0 && foldPos.foldY>foldPos.listY, JSON.stringify(foldPos));
await page.screenshot({path:path.join(SHOT,'18-hp-pane-rsi-indonesia.png')});

// Indikator tambah/hapus undoable
const indCount = ()=>page.evaluate(()=>window.__widget.getChart().getActiveIndicators().length);
const indBefore = await indCount();
await page.click('#tbInd'); await sleep(600);
const smaRow = page.locator('#sheetBody [data-ind="sma"]');
if(await smaRow.count()){ await smaRow.click(); await sleep(1000); }
check('tahap4.4: tambah indikator SMA dari katalog', await indCount()===indBefore+1, indBefore+' -> '+await indCount());
await page.click('#tbUndo'); await sleep(700);
check('tahap4.4: undo membatalkan tambah indikator', await indCount()===indBefore, 'jumlah='+await indCount());
await page.click('#tbRedo'); await sleep(700);
check('tahap4.4: redo mengembalikan indikator', await indCount()===indBefore+1, 'jumlah='+await indCount());
await page.click('#tbInd'); await sleep(600);
const delBtns = page.locator('#sheetBody [data-del]');
if(await delBtns.count()){ await delBtns.last().click(); await sleep(800); }
check('tahap4.4: hapus indikator dari sheet', await indCount()===indBefore, 'jumlah='+await indCount());
await page.click('#tbUndo'); await sleep(700);
check('tahap4.4: undo mengembalikan indikator terhapus', await indCount()===indBefore+1, 'jumlah='+await indCount());
await page.click('#tbUndo'); await sleep(700); // bersihkan SMA lagi

// Pengaturan chart Indonesia
await page.click('#navMore'); await sleep(600);
const hasSettings = await page.evaluate(()=>!!document.querySelector('#moreSettings'));
check('tahap4.4: menu Pengaturan Chart di Lainnya', hasSettings);
if(hasSettings){
  await page.click('#moreSettings'); await sleep(600);
  const setText = await page.evaluate(()=>document.querySelector('#sheetBody').innerText);
  check('tahap4.4: dialog pengaturan Indonesia (tema/candle/grid/sumbu/skala)',
    /Tema/.test(setText) && /Warna candle/.test(setText) && /Grid/.test(setText) &&
    /Skala/.test(setText) && /Sumbu/.test(setText), setText.replace(/\n/g,' | ').slice(0,200));
  await page.screenshot({path:path.join(SHOT,'13-hp-pengaturan-chart.png')});
  await page.locator('#sheetBody [data-set="gridH"]').click(); await sleep(500);
  check('tahap4.4: grid horizontal dimatikan dari pengaturan',
    await page.evaluate(()=>window.__settings?.gridH===false));
  await page.locator('#sheetBody [data-set="gridH"]').click(); await sleep(500);
  await page.locator('#sheetBody [data-scale="log"]').click(); await sleep(600);
  check('tahap4.4: skala logaritmik diterapkan',
    await page.evaluate(()=>window.__widget.getSettings().scaleMode==='log' || window.__settings?.scale==='log'));
  await page.locator('#sheetBody [data-scale="regular"]').click(); await sleep(600);
  await page.evaluate(()=>{ const i=document.querySelector('#setUpColor');
    if(i){ i.value='#00c2a8'; i.dispatchEvent(new Event('input',{bubbles:true}));
      i.dispatchEvent(new Event('change',{bubbles:true})); } });
  await sleep(500);
  check('tahap4.4: warna candle naik kustom diterapkan',
    await page.evaluate(()=>(window.__settings?.up||'').toLowerCase()==='#00c2a8'),
    await page.evaluate(()=>JSON.stringify(window.__settings||{})));
  await page.evaluate(()=>window.__closeSheet()); await sleep(500);
} else { await page.evaluate(()=>window.__closeSheet()); await sleep(500); }

// Dialog pengaturan objek gambar: Batal benar-benar membatalkan, Simpan menerapkan, Hapus menghapus
await page.evaluate(()=>{ const c=window.__widget.getChart();
  const ds=c.getDrawings(); if(ds.length) c.selectDrawing(ds[0].id); });
await sleep(500);
const styleBefore = await page.evaluate(()=>JSON.stringify(window.__widget.getChart().getDrawings()[0]?.style||{}));
const hasRailSettings = await page.evaluate(()=>!!document.querySelector('#railSettings') && !document.querySelector('#railSettings').disabled);
check('tahap4.4: tombol pengaturan gambar di rail aktif saat terpilih', hasRailSettings);
if(hasRailSettings){
  await page.click('#railSettings'); await sleep(600);
  const dlgText = await page.evaluate(()=>document.querySelector('#sheetBody').innerText);
  check('tahap4.4: dialog gambar Indonesia (warna/tebal/gaya/hapus/batal/simpan)',
    /Warna/.test(dlgText) && /Tebal/.test(dlgText) && /Gaya garis/.test(dlgText) &&
    /Hapus/.test(dlgText) && /Batal/.test(dlgText) && /Simpan/.test(dlgText),
    dlgText.replace(/\n/g,' | ').slice(0,200));
  await page.screenshot({path:path.join(SHOT,'14-hp-pengaturan-gambar.png')});
  await page.locator('#sheetBody [data-draw-color="#ff453a"]').click(); await sleep(300);
  await page.locator('#sheetBody [data-draw-width="4"]').click(); await sleep(300);
  await page.locator('#sheetBody [data-draw-style="dashed"]').click(); await sleep(300);
  await page.click('#drawCancel'); await sleep(600);
  check('tahap4.4: Batal dialog gambar mengembalikan gaya persis',
    await page.evaluate(()=>JSON.stringify(window.__widget.getChart().getDrawings()[0]?.style||{}))===styleBefore,
    styleBefore);
  await page.evaluate(()=>{ const c=window.__widget.getChart();
    c.selectDrawing(c.getDrawings()[0].id); }); await sleep(400);
  await page.click('#railSettings'); await sleep(600);
  await page.locator('#sheetBody [data-draw-color="#ff453a"]').click(); await sleep(300);
  await page.locator('#sheetBody [data-draw-width="4"]').click(); await sleep(300);
  await page.click('#drawSave'); await sleep(600);
  const styleAfter = await page.evaluate(()=>window.__widget.getChart().getDrawings()[0]?.style||{});
  check('tahap4.4: Simpan dialog gambar menerapkan warna+tebal',
    styleAfter.color==='#ff453a' && styleAfter.lineWidth===4, JSON.stringify(styleAfter));
}

// Watchlist Tahap 3: kolom bursa + Vol USDT-eq + dedupe + stale/retry
await page.click('#navWatch'); await sleep(3500);
const wl = await page.evaluate(()=>{
  const rows=[...document.querySelectorAll('#wlTable [data-wl-key]')];
  return { head:document.querySelector('#wlTable')?.innerText.slice(0,200)||'',
    keys:rows.map(r=>r.dataset.wlKey),
    text:rows.map(r=>r.innerText.replace(/\n/g,' ')).join(' | ').slice(0,400),
    stale:rows.filter(r=>r.classList.contains('stale')).map(r=>r.dataset.wlKey),
    retry:!!document.querySelector('#wlRetry') };
});
check('tahap3: watchlist kolom Simbol/Bursa/Terakhir/Ubah%/Vol',
  /Simbol/.test(wl.head) && /Bursa/.test(wl.head) && /Terakhir/.test(wl.head) && /Vol/.test(wl.head),
  wl.head.replace(/\n/g,' ').slice(0,140));
check('tahap3: baris OKX+Bitget+Binance+Bybit terbedakan bursa+tipe',
  ['OKX:BTCUSDT.P','BITGET:BTCUSDT.P','BINANCE:BTCUSDT.P','BYBIT:BTCUSDT.P'].every(k=>wl.keys.includes(k)),
  wl.keys.join(','));
check('tahap3: dedupe simbol+bursa+tipe (tidak ada kunci dobel)',
  new Set(wl.keys).size===wl.keys.length && wl.keys.length>=6, wl.keys.length+' baris unik');
check('tahap3: Vol USDT-equivalent tampil angka untuk baris live',
  /\d[\d.,]*\s?(rb|jt|M|T)/.test(wl.text), wl.text.slice(0,220));
check('tahap3: baris gagal (Binance/Bybit geo) berpenanda basi + tombol Coba lagi',
  wl.retry && (wl.stale.length>0 || /basi/i.test(wl.text)), 'stale='+wl.stale.join(','));
await page.screenshot({path:path.join(SHOT,'05-hp-watchlist.png')});
if(wl.retry){ await page.click('#wlRetry'); await sleep(3500);
  check('tahap3: retry memuat ulang watchlist', await page.evaluate(()=>
    document.querySelectorAll('#wlTable [data-wl-key]').length>=6)); }
await page.evaluate(()=>window.__closeSheet()); await sleep(500);

// Pencarian simbol -> ganti ke ETH OKX (screenshot BTC = 4 bursa spot+perp)
await page.click('#navSearch'); await sleep(700);
await page.fill('#q','BTC'); await sleep(700);
await page.screenshot({path:path.join(SHOT,'12-hp-pencarian-4bursa.png')});
await page.fill('#q','ETH'); await sleep(700);
await page.screenshot({path:path.join(SHOT,'06-hp-pencarian.png')});
await page.locator('#res .row[data-s="OKX:ETHUSDT.P"]').click(); await sleep(3500);
const hdr = await page.evaluate(()=>document.getElementById('symName').textContent);
check('pencarian simbol mengganti chart ke ETH', /ETH/.test(hdr), hdr);

// Ganti timeframe lewat sheet TF (label Indonesia 1j)
await page.click('#tfBtn'); await sleep(600);
await page.locator('#sheetBody [data-tf="1h"]').click(); await sleep(3000);
check('ganti timeframe 1j', /1j/.test(await page.evaluate(()=>
  document.getElementById('tfBtnTxt').textContent)),
  await page.evaluate(()=>document.getElementById('tfBtnTxt').textContent));
await page.click('#tfBtn'); await sleep(600);
await page.locator('#sheetBody [data-tf="15m"]').click(); await sleep(2500);

// Bitget live
await page.evaluate(()=>window.__setSymbol('BITGET:BTCUSDT.P')); await sleep(4000);
const bt1 = await page.evaluate(()=>window.__liveTicks||0); await sleep(6000);
const bt2 = await page.evaluate(()=>window.__liveTicks||0);
check('live Bitget BTCUSDT.P bergerak', bt2>bt1, `tick ${bt1} -> ${bt2}, harga=`+await page.evaluate(()=>window.__lastPrice));
await page.evaluate(()=>window.__setSymbol('OKX:BTCUSDT.P')); await sleep(3500);

// ===== Tahap 4.5: alert sendiri Indonesia =====
await page.click('#navAlert'); await sleep(700);
const alertSheet = await page.evaluate(()=>document.querySelector('#sheetBody')?.innerText||'');
check('tahap4.5: sheet Alert Indonesia (harga/kondisi/tambah)',
  /Harga/.test(alertSheet) && /Kondisi/.test(alertSheet) && /Tambah alert/.test(alertSheet),
  alertSheet.replace(/\n/g,' | ').slice(0,180));
if(await page.evaluate(()=>!!document.querySelector('#alertPrice'))){
  const px = await page.evaluate(()=>Math.round(window.__lastPrice*1.05));
  await page.fill('#alertPrice', String(px)); await sleep(200);
  await page.click('#alertAdd'); await sleep(700);
  const list1 = await page.evaluate(()=>document.querySelector('#alertList')?.innerText||'');
  check('tahap4.5: alert dibuat dan terdaftar', /di atas/i.test(list1) && /Aktif/.test(list1),
    list1.replace(/\n/g,' | ').slice(0,180));
  await page.screenshot({path:path.join(SHOT,'15-hp-alert.png')});
  // Alert yang langsung terpicu: di atas harga 1
  await page.fill('#alertPrice','1'); await sleep(200);
  await page.selectOption('#alertCond','above').catch(()=>{});
  await page.click('#alertAdd'); await sleep(2500);
  const list2 = await page.evaluate(()=>document.querySelector('#alertList')?.innerText||'');
  check('tahap4.5: alert terpicu saat harga melewati ambang', /terpicu/i.test(list2),
    list2.replace(/\n/g,' | ').slice(0,220));
  const tog = page.locator('#alertList [data-alert-toggle]').first();
  if(await tog.count()){ await tog.click(); await sleep(500);
    check('tahap4.5: alert bisa dinonaktifkan', /nonaktif/i.test(
      await page.evaluate(()=>document.querySelector('#alertList')?.innerText||''))); }
  const dels = page.locator('#alertList [data-alert-del], #alertList [data-alert-deloff]');
  while(await dels.count()){ await dels.first().click(); await sleep(400); }
  check('tahap4.5: alert bisa dihapus semua', await page.evaluate(()=>(window.__alerts||[]).length===0));
  // Buat satu alert lagi supaya ekspor cadangan sesudah ini berisi alert nyata
  await page.fill('#alertPrice', String(px)); await sleep(200);
  await page.click('#alertAdd'); await sleep(700);
  await page.evaluate(()=>window.__closeSheet()); await sleep(500);
}

// Replay buka + jalan
await page.click('#tbReplay'); await sleep(1500);
const replayBtns = await page.evaluate(()=>[...document.querySelectorAll('button')]
  .filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&getComputedStyle(e).visibility!=='hidden';})
  .map(e=>(e.getAttribute('aria-label')||e.textContent||'').trim()).filter(t=>/acak|batal|putar|jeda|langkah|replay|play/i.test(t)));
check('replay terbuka (panel pilihan bar)', replayBtns.length>0, replayBtns.join(', '));
await page.screenshot({path:path.join(SHOT,'08-hp-replay.png')});
const randomBtn = page.locator('button').filter({hasText:'Bar acak'}).first();
if(await randomBtn.count()){ await randomBtn.click(); await sleep(2000);
  const after = await page.evaluate(()=>[...document.querySelectorAll('button')]
    .filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&getComputedStyle(e).visibility!=='hidden';})
    .map(e=>(e.getAttribute('aria-label')||e.textContent||'').trim()).join(' | '));
  check('replay berjalan (kontrol putar/langkah tampil)', /putar|jeda|langkah|berhenti|keluar|play|pause/i.test(after), after.slice(0,180));
  await page.screenshot({path:path.join(SHOT,'09-hp-replay-jalan.png')});
  await page.evaluate(()=>window.__widget.toggleReplay()); await sleep(800);
} else check('replay berjalan (kontrol putar/langkah tampil)', false, 'tombol Bar acak tidak ada');

// Sheet Lainnya: Replay/Indikator/pengaturan warna candle nyata
await page.click('#navMore'); await sleep(600);
const moreText = await page.evaluate(()=>document.querySelector('#sheetBody').innerText);
check('sheet Lainnya berisi Replay, Indikator, Pengaturan, Cadangan, Tentang',
  /Replay/.test(moreText) && /Indikator/.test(moreText) && /Pengaturan Chart/.test(moreText) &&
  /Cadangan/.test(moreText) && /Tentang/.test(moreText),
  moreText.replace(/\n/g,' | ').slice(0,140));
await page.screenshot({path:path.join(SHOT,'09b-hp-lainnya.png')});
await page.mouse.click(200,200); await sleep(600); // ketuk scrim menutup
check('sheet tertutup ketuk di luar', await page.evaluate(()=>
  !document.querySelector('#sheet').classList.contains('open')));

// Tahap 4: Tentang & Lisensi MIT TradeCanvas bisa dibuka dari Lainnya
await page.click('#navMore'); await sleep(600);
await page.click('#moreAbout'); await sleep(600);
const aboutText = await page.evaluate(()=>document.querySelector('#sheetBody').innerText);
check('tahap4: Tentang menampilkan versi 1.9.0 + lisensi MIT TradeCanvas lengkap',
  /1\.9\.0/.test(aboutText) && /MIT License/.test(aboutText)
    && /Copyright \(c\) 2026 TradeCanvas Contributors/.test(aboutText)
    && /WITHOUT WARRANTY/.test(aboutText),
  aboutText.replace(/\n/g,' | ').slice(0,160));
await page.screenshot({path:path.join(SHOT,'13-hp-tentang-lisensi.png')});
await page.click('#aboutBack'); await sleep(600);

// Tahap 4: ekspor backup JSON nyata (watchlist/gambar/alert/pengaturan, tanpa secrets)
let backupJson=null;
try{
  const [dl] = await Promise.all([page.waitForEvent('download',{timeout:8000}),
    page.click('#moreExport')]);
  const dlPath = await dl.path();
  backupJson = JSON.parse(fs.readFileSync(dlPath,'utf8'));
  check('tahap4: ekspor backup JSON terunduh berisi watchlist/gambar/alert/pengaturan',
    dl.suggestedFilename().endsWith('.json') && backupJson.app==='apotheosis'
      && backupJson.version==='1.9.0' && Array.isArray(backupJson.watchlist)
      && backupJson.watchlist.length>=6 && Array.isArray(backupJson.drawings)
      && backupJson.drawings.length>=1 && Array.isArray(backupJson.alerts)
      && backupJson.alerts.length>=1 && !!backupJson.settings
      && !/apiKey|secret|webhook|password/i.test(JSON.stringify(backupJson)),
    `file=${dl.suggestedFilename()} wl=${backupJson.watchlist?.length} gambar=${backupJson.drawings?.length} alert=${backupJson.alerts?.length} ind=${backupJson.indicators?.length}`);
}catch(e){ check('tahap4: ekspor backup JSON terunduh berisi watchlist/gambar/alert/pengaturan', false, String(e.message||e).slice(0,160)); }

// Tahap 4: impor backup memulihkan gambar+alert sesudah dikosongkan
if(backupJson){
  const tmpBackup='/tmp/apotheosis-backup-test.json';
  fs.writeFileSync(tmpBackup, JSON.stringify(backupJson));
  await page.evaluate(()=>{ const c=window.__widget.getChart();
    c.setDrawings([]); c.clearAlerts(); });
  await sleep(500);
  const kosong = await page.evaluate(()=>({d:window.__widget.getChart().getDrawings().length,
    a:window.__widget.getChart().getAlerts().length}));
  await page.setInputFiles('#importFile', tmpBackup); await sleep(2500);
  const pulih = await page.evaluate(()=>({d:window.__widget.getChart().getDrawings().length,
    a:window.__widget.getChart().getAlerts().length,
    toast:document.querySelector('#toast').textContent}));
  check('tahap4: impor backup JSON memulihkan gambar+alert',
    kosong.d===0 && kosong.a===0 && pulih.d>=1 && pulih.a>=1,
    `kosong=${JSON.stringify(kosong)} pulih=${JSON.stringify(pulih)}`);
}

// Tahap 4: Back Android menutup sheet (__apoBack)
await page.click('#navMore'); await sleep(600);
check('tahap4: __apoBack menutup sheet terbuka', await page.evaluate(()=>
  window.__apoBack()===true && !document.querySelector('#sheet').classList.contains('open')));

// Tahap 4: watchlist tambah simbol saat ini + hapus baris (persisten)
await page.evaluate(()=>window.__setSymbol('OKX:SOLUSDT.P')); await sleep(3000);
await page.click('#navWatch'); await sleep(3000);
const wlBefore = await page.evaluate(()=>document.querySelectorAll('#wlTable [data-wl-key]').length);
await page.click('#wlAdd'); await sleep(3000); // SOL perp OKX sudah ada -> toast, tidak dobel
const wlAfterAdd = await page.evaluate(()=>[...document.querySelectorAll('#wlTable [data-wl-key]')].map(r=>r.dataset.wlKey));
check('tahap4: tambah watchlist tidak mendobel simbol yang sudah ada',
  wlAfterAdd.filter(k=>k==='OKX:SOLUSDT.P').length===1 && wlAfterAdd.length===wlBefore,
  wlAfterAdd.join(','));
await page.locator('[data-wl-del="OKX:SOLUSDT.P"]').click(); await sleep(2500);
check('tahap4: hapus baris watchlist', await page.evaluate(()=>
  ![...document.querySelectorAll('#wlTable [data-wl-key]')].some(r=>r.dataset.wlKey==='OKX:SOLUSDT.P')));
await page.click('#wlAdd'); await sleep(3000);
check('tahap4: tambah lagi simbol saat ini ke watchlist', await page.evaluate(()=>
  [...document.querySelectorAll('#wlTable [data-wl-key]')].some(r=>r.dataset.wlKey==='OKX:SOLUSDT.P')));
await page.evaluate(()=>window.__closeSheet()); await sleep(500);
await page.evaluate(()=>window.__setSymbol('OKX:BTCUSDT.P')); await sleep(3500);

// Tahap 4: persistensi sesudah reload (simbol/gambar/watchlist tersimpan lokal)
await page.evaluate(()=>window.__persistState(true)); await sleep(400);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.__ready && window.__lastPrice>0, null, {timeout:30000}).catch(()=>{});
await sleep(3500);
const afterReload = await page.evaluate(()=>({
  title:document.querySelector('#symName').textContent,
  drawings:window.__widget.getChart().getDrawings().length,
  wl:JSON.parse(localStorage.getItem('apo.watchlist.v1')||'[]')}));
check('tahap4: reload memulihkan simbol+gambar+watchlist tersimpan',
  /BTCUSDT/.test(afterReload.title) && afterReload.drawings>=1
    && afterReload.wl.includes('OKX:SOLUSDT.P'),
  JSON.stringify(afterReload));
await page.screenshot({path:path.join(SHOT,'14-hp-sesudah-reload.png')});


// ===== Tahap 4.5: cadangan JSON tanpa secrets + 4.6 Tentang/atribusi =====
await page.click('#navMore'); await sleep(600);
if(await page.evaluate(()=>!!document.querySelector('#moreAbout'))){
  await page.click('#moreAbout'); await sleep(600);
  const about = await page.evaluate(()=>document.querySelector('#sheetBody').innerText);
  check('tahap4.6: Tentang berisi versi di atas 1.8.0 + atribusi MIT TradeCanvas',
    /(1\.9\.0|2\.0\.0)/.test(about) && /TradeCanvas/.test(about) && /MIT/.test(about),
    about.replace(/\n/g,' | ').slice(0,220));
  await page.screenshot({path:path.join(SHOT,'17-hp-tentang.png')});
  await page.evaluate(()=>window.__closeSheet()); await sleep(500);
} else check('tahap4.6: Tentang berisi versi di atas 1.8.0 + atribusi MIT TradeCanvas', false, 'menu Tentang tidak ada');
await page.click('#navMore'); await sleep(600);
const hasBackup = await page.evaluate(()=>!!document.querySelector('#moreBackup'));
check('tahap4.5: menu Cadangan di Lainnya', hasBackup);
if(hasBackup){
  await page.click('#moreBackup'); await sleep(600);
  await page.screenshot({path:path.join(SHOT,'16-hp-cadangan.png')});
  let backupJson=null;
  try{
    const [dl] = await Promise.all([page.waitForEvent('download',{timeout:8000}), page.click('#backupExport')]);
    const dlPath = await dl.path();
    backupJson = JSON.parse(fs.readFileSync(dlPath,'utf8'));
  }catch(e){ console.log('ekspor gagal:', String(e.message||e)); }
  check('tahap4.5: ekspor cadangan JSON (watchlist+pengaturan+gambar, tanpa secrets)',
    !!backupJson && backupJson.app==='apotheosis' && Array.isArray(backupJson.watchlist) &&
    !!backupJson.settings && Array.isArray(backupJson.drawings) && Array.isArray(backupJson.alerts) &&
    !/api[_-]?key|secret|password|keystore|token/i.test(JSON.stringify(backupJson)),
    backupJson?Object.keys(backupJson).join(','):'tidak ada berkas');
  if(backupJson){
    const wlBefore = await page.evaluate(()=>JSON.stringify(window.__watchlist||[]));
    const modified = {...backupJson, watchlist:['OKX:SOLUSDT.P','BITGET:ETHUSDT.P']};
    await page.fill('#backupText', JSON.stringify(modified)); await sleep(300);
    await page.click('#backupPreview'); await sleep(600);
    const prev = await page.evaluate(()=>document.querySelector('#backupPreviewBox')?.innerText||'');
    check('tahap4.5: pratinjau impor menampilkan hitungan', /2/.test(prev) && /daftar pantau/i.test(prev),
      prev.replace(/\n/g,' | ').slice(0,200));
    await page.click('#backupApply'); await sleep(1200);
    check('tahap4.5: impor menerapkan watchlist dari cadangan',
      await page.evaluate(()=>JSON.stringify(window.__watchlist||[]))==='["OKX:SOLUSDT.P","BITGET:ETHUSDT.P"]');
    check('tahap4.5: snapshot pra-restore tersimpan',
      await page.evaluate(()=>!!localStorage.getItem('apotheosis.snapshot.v1')));
    await page.click('#navMore'); await sleep(500);
    await page.click('#moreBackup'); await sleep(600);
    if(await page.evaluate(()=>!!document.querySelector('#backupRestoreSnapshot'))){
      await page.click('#backupRestoreSnapshot'); await sleep(1200);
      check('tahap4.5: pulihkan snapshot mengembalikan watchlist semula',
        await page.evaluate(()=>JSON.stringify(window.__watchlist||[]))===wlBefore);
    } else check('tahap4.5: pulihkan snapshot mengembalikan watchlist semula', false, 'tombol snapshot tidak ada');
    await page.click('#navMore'); await sleep(500);
    await page.click('#moreBackup'); await sleep(600);
    await page.fill('#backupText','{"app":"lain","watchlist":"bukan-array"}'); await sleep(300);
    await page.click('#backupPreview'); await sleep(600);
    const errTxt = await page.evaluate(()=>document.querySelector('#backupPreviewBox')?.innerText||'');
    check('tahap4.5: impor tidak valid ditolak dengan pesan Indonesia',
      /tidak valid|gagal|bukan cadangan/i.test(errTxt), errTxt.slice(0,160));
    await page.evaluate(()=>window.__closeSheet()); await sleep(500);
  }
}
const englishUi = await page.evaluate(()=>[...document.querySelectorAll('button')]
  .filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&getComputedStyle(e).visibility!=='hidden';})
  .map(e=>(e.getAttribute('aria-label')||e.textContent||'').trim())
  .filter(t=>/^(settings|watchlist|indicators|cancel|save|delete|search|add|close)$/i.test(t)));
check('tahap4.5: permukaan utama bahasa Indonesia (tanpa label Inggris)', englishUi.length===0,
  englishUi.join(',')||'bersih');

// Tombol unduh screenshot header benar-benar mengunduh PNG
try{
  const [download] = await Promise.all([
    page.waitForEvent('download', {timeout:8000}),
    page.click('#btnShot'),
  ]);
  check('tombol header mengunduh tangkapan layar PNG',
    /\.png$/i.test(download.suggestedFilename()), download.suggestedFilename());
}catch(e){ check('tombol header mengunduh tangkapan layar PNG', false, String(e.message||e).slice(0,120)); }

// Tanpa order/API key: tidak ada tombol beli/jual/order terlihat
const orderBtns = await page.evaluate(()=>[...document.querySelectorAll('button')]
  .filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&getComputedStyle(e).visibility!=='hidden';})
  .map(e=>(e.getAttribute('aria-label')||e.textContent||'').trim())
  .filter(t=>/^(beli|jual|buy|sell|order|long|short)$/i.test(t)));
check('tanpa tombol order beli/jual', orderBtns.length===0, orderBtns.join(',')||'tidak ada');
const realErrors = errors.filter(e=>!/ERR_TUNNEL|Failed to load resource/.test(e));
check('akhir: tanpa error console aplikasi (resource Binance/Bybit geo/proxy dicatat terpisah)',
  realErrors.length===0, realErrors.slice(0,3).join(' | ')||('0 error aplikasi; '+errors.length+' resource gagal (Binance/Bybit langsung)'));

// Laptop 1440x900
const lap = await browser.newPage({viewport:{width:1440,height:900}});
const lapErrors=[]; lap.on('pageerror',e=>lapErrors.push(e.message));
await lap.goto(URL_); await lap.waitForTimeout(6000);
check('laptop 1440x900 boot + harga live', await lap.evaluate(()=>window.__lastPrice>0),
  'harga='+await lap.evaluate(()=>window.__lastPrice)+', error='+lapErrors.length);
await lap.screenshot({path:path.join(SHOT,'10-laptop-1440x900.png')});

await browser.close();
console.log(`\nHASIL: ${pass} PASS / ${fail} FAIL dari ${pass+fail} cek`);
fs.writeFileSync(path.join(SHOT,'hasil-tes.txt'), lines.join('\n')+`\nHASIL: ${pass} PASS / ${fail} FAIL dari ${pass+fail} cek\n`);
process.exit(fail?1:0);
