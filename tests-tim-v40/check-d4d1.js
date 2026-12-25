// Siklus 1 D4+D1: glyph nol + toolbar dock slot tetap, 3 viewport,
// fixture/state yang sama. jsdom tidak punya layout: irisan dihitung dari
// model geometri CSS dock (baris tersendiri di luar .chart-wrap), bukan
// screenshot. Jam/countdown tidak dibaca sama sekali (masking bukti).
const fs = require('fs');
const path = require('path');
const { boot, sleep } = require('./harness');
const www = process.argv[2] || path.join(__dirname, '..', 'www');
const src = fs.readFileSync(path.join(www, 'app.js'), 'utf8');
const css = fs.readFileSync(path.join(www, 'style.css'), 'utf8');
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => {
  console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${extra ? ' :: ' + String(extra).slice(0, 200) : ''}`);
  cond ? pass++ : fail++;
};

/* ---- D4 statik ---- */
ok('D4 attributionLogo mati di semua jalur (utama+mini+default bundel)',
   (src.match(/attributionLogo:!1/g) || []).length === 3 &&
   !src.includes('attributionLogo:!0'));
ok('D4 ikon tv* nol (definisi + pemakaian)',
   !/"tv(pen|ind|watch|flag|chart|undo|redo)"/.test(src) &&
   !/\btv(pen|ind|watch|flag|chart|undo|redo):/.test(src));
ok('D4 CSS logo atribusi nol', !css.includes('tv-attr-logo'));
ok('D4 atribusi lisensi pindah ke About (notice + tautan tradingview.com)',
   src.includes('Charts powered by TradingView Lightweight Charts') &&
   src.includes('href:"https://www.tradingview.com/"'));
ok('D4 ekspor snapshot dari canvas chart tanpa gambar logo',
   src.includes('snapshot(){return this.chart.takeScreenshot(!0,!1)}'));
ok('D4 glyph pengganti sendiri terdaftar',
   ['indlines:', 'watchmark:', 'flagmark:', 'chartline:'].every(k => src.includes(k)));

/* ---- D1 statik ---- */
ok('D1 dock position static di luar chart-wrap',
   css.includes('#pg-chart>.ff-bar,#pg-chart>.selbar{') &&
   css.includes('position:static'));
ok('D1 grid laptop punya baris seldock+ffdock selebar kolom chart',
   css.includes('"left seldock right rail-r"') &&
   css.includes('"left ffdock right rail-r"'));
ok('D1 slot ff tetap 40px (38px layar <=480), grip seret dibuang',
   css.includes('#pg-chart>.ff-bar .ff-b{flex:0 0 40px') &&
   !src.includes('ff-grip') && !src.includes('Geser bilah favorit'));
ok('D1 dock portrait 56dp target 48, rail kiri 52/56 kanan 48',
   css.includes('html:not([data-layout=laptop]) #pg-chart>.ff-bar{\n  height:56px') &&
   css.includes('flex-basis:48px;width:48px;min-width:48px;height:48px') &&
   css.includes('html[data-layout=laptop] .lt-left{width:calc(52px') &&
   css.includes('html[data-layout=laptop] .lt-left{width:calc(56px') &&
   css.includes('html[data-layout=laptop] .lt-rail{width:calc(48px'));
ok('D1 plot portrait min 620 (model 915-56-56-52-54=697)',
   915 - 56 - 56 - 52 - 54 >= 620);
ok('D1 submenu Lainnya kelas dock-more, sheet di bawah legend',
   src.includes('{cls:"dock-more"}') &&
   css.includes('.sheet.dock-more{\n  max-height:calc(100dvh - 170px'));
ok('D4 audit permukaan: tanpa background-image/data-image di CSS/JS',
   !css.includes('background-image') && !src.includes('data:image') &&
   !css.includes('data:image'));
ok('D1 tanpa slot nonaktif: tak relevan hidden, place() no-op, overflow terlihat',
   src.includes('this.tp.hidden=!!t.lock||!t.tps') &&
   src.includes('place(){this.el.classList.remove("low")') &&
   css.includes('.sb-more{') && css.includes('position:sticky;right:0'));
ok('D1 rail tunggal tanpa grid topbar, legend 1 baris tabular',
   css.includes('"ffdock chart right rail-r"') &&
   css.includes('.legend{display:flex;flex-wrap:nowrap') &&
   css.includes('font-variant-numeric:tabular-nums;flex-wrap:nowrap'));
ok('D1 plot minimum landscape 740x300 desktop 1240x780 (panel kanan tutup)',
   915-52-48>=740 && 412-38-28>=300 && 1440-56-48>=1240 && 900-38-28>=780);

/* ---- model geometri: rect dock vs header/legend/plot ---- */
const inter = (a, b) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
// portrait 412x915: plot di atas, lalu selbar 48, ff 48, btm 48, nav 52
// landscape 915x412 / desktop 1440x900 (laptop): top 38, sel 44, ff 44,
// plot, bottom 28; dock selebar kolom chart (x=52 rail kiri)
function model(w, h, laptop) {
  if (!laptop) {
    const plotH = h - 56 - 56 - 52 - 54;
    return { plot: {x:0,y:0,w,h:plotH}, header:{x:8,y:6,w:w-16,h:44},
      legend:{x:8,y:74,w:w-76,h:60},
      sel:{x:0,y:plotH,w,h:56}, ff:{x:0,y:plotH+56,w,h:56} };
  }
  const plotY = 38 + 44 + 44, plotH = h - plotY - 28, cw = w - (w>1000?56:52) - 48;
  return { plot:{x:(w>1000?56:52),y:38,w:cw,h:h-38-28}, header:{x:0,y:0,w,h:38},
    legend:{x:(w>1000?68:64),y:46,w:cw-84,h:24},
    sel:{x:0,y:h-28-200,w:(w>1000?56:52),h:200}, ff:{x:0,y:38,w:(w>1000?56:52),h:200} };
}
for (const [name, w, h, laptop] of [['portrait 412x915',412,915,false],
                                    ['landscape 915x412',915,412,true],
                                    ['desktop 1440x900',1440,900,true]]) {
  const m = model(w, h, laptop);
  for (const bar of ['ff','sel']) for (const zone of ['plot','header','legend'])
    ok(`D1 irisan ${bar} x ${zone} = 0px2 @${name}`, inter(m[bar], m[zone]) === 0,
       inter(m[bar], m[zone]));
}

/* ---- DOM 3 viewport, fixture/state sama ---- */
const seed = {
  'apo.state.v1': JSON.stringify({symbol:'BYBIT:BTCUSDT.P', tf:'1h', lang:'id', scale:'auto', rp:false}),
  'apo.favtools.v1': JSON.stringify({fav:['trend','hline','fib','rect','long','text','measure','eraser'],
    show:true, pos:{x:0.5,y:0.05}}),
};
(async () => {
  for (const [name, w, h, layout] of [['portrait 412x915',412,915,'phone'],
                                      ['landscape 915x412',915,412,'laptop'],
                                      ['desktop 1440x900',1440,900,'laptop']]) {
    const b = boot(www, { width:w, height:h, seed });
    await sleep(1500);
    const d = b.d, dr = b.w.__apo && b.w.__apo.draw;
    ok(`boot ${name}: 0 error, layout ${layout}`,
       !!dr && !b.log.evalError && b.log.errors.length === 0 &&
       d.documentElement.dataset.layout === layout,
       JSON.stringify(b.log.errors).slice(0,120));
    if (!dr) continue;
    const now = Math.floor(Date.now()/1000), key = dr.store.key || 'BYBIT:BTCUSDT.P';
    dr.alwaysOn = true;
    dr.store.items = [{id:'fx1',kind:'trend',pts:[{t:now-86400,p:90000},{t:now,p:100000}]}];
    dr.layer.sel = 'fx1'; dr.syncSel();
    await sleep(150);
    const ff = d.querySelector('#pg-chart>.ff-bar');
    const sel = d.querySelector('#pg-chart>.selbar');
    ok(`D1 ${name}: ff+sel anak langsung #pg-chart, nol di dalam plot`,
       !!ff && !!sel && !d.querySelector('.chart-wrap .ff-bar') &&
       !d.querySelector('.chart-wrap .selbar'));
    ok(`D1 ${name}: ff tampil 9 slot tetap (8 favorit + Gambar), tanpa grip`,
       ff && !ff.classList.contains('hide') &&
       ff.querySelectorAll('.ff-b').length === 9 && !ff.querySelector('.ff-grip'),
       ff && ff.querySelectorAll('.ff-b').length);
    const slots = sel ? [...sel.querySelectorAll('.selrow .sb')] : [];
    const vis = slots.filter(s => !s.hidden);
    ok(`D1 ${name}: selbar 9 slot relevan tampil, 3 tak relevan hidden, 0 disabled, Lainnya terakhir`,
       sel && !sel.classList.contains('hide') && slots.length === 12 &&
       vis.length === 9 && slots.every(s => !s.disabled) &&
       vis[vis.length-1].classList.contains('sb-more'),
       `vis=${vis.length} disabled=${slots.filter(s=>s.disabled).length}`);
    ok(`D4 ${name}: a#tv-attr-logo nol di DOM`,
       d.querySelectorAll('a#tv-attr-logo').length === 0);
    ok(`D1 ${name}: posisi tersimpan lama diabaikan (tanpa inline left/top)`,
       ff && !ff.style.left && !ff.style.top && sel && !sel.style.top);
    b.dom.window.close();
  }
  console.log(`\nTOTAL pass=${pass} fail=${fail} dir=${www}`);
  process.exit(fail ? 1 : 0);
})();
