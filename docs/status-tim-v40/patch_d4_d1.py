#!/usr/bin/env python3
"""Siklus 1 D4+D1: patch anchor di atas www v1.5.0. Idempoten-gagal:
setiap anchor wajib cocok tepat sejumlah yang diharapkan, kalau tidak berhenti."""
import pathlib, sys
ROOT = pathlib.Path(__file__).parent
js_p, css_p = ROOT/"www/app.js", ROOT/"www/style.css"
js, css = js_p.read_text(), css_p.read_text()

def rep(s, old, new, n=1, label=""):
    c = s.count(old)
    if c != n:
        sys.exit(f"ANCHOR GAGAL {label}: ketemu {c}, harap {n}: {old[:120]!r}")
    return s.replace(old, new)

# ---------- D4: glyph ----------
# 1. Atribusi LWC: logo glyph di chart dimatikan di kedua pemanggilan
#    createChart (utama + mini). Kewajiban lisensi dipindah ke About:
#    teks notice sudah ada, ditambah tautan tradingview.com yang bisa dijangkau user.
js = rep(js, "fontSize:pi,attributionLogo:!0,panes:", "fontSize:pi,attributionLogo:!1,panes:", 1, "attributionLogo-main")
js = rep(js, "textColor:c.mut,attributionLogo:!0}", "textColor:c.mut,attributionLogo:!1}", 1, "attributionLogo-mini")
# default bawaan bundel LWC juga dimatikan agar tidak ada jalur logo glyph tersisa
js = rep(js, "attributionLogo:!0,colorSpace:", "attributionLogo:!1,colorSpace:", 1, "attributionLogo-default")
about_old = 'f("p",{class:"small"},"Icons: Lucide (ISC license), lucide.dev.'
js = rep(js, about_old,
         'f("p",null,f("a",{href:"https://www.tradingview.com/",target:"_blank",rel:"noopener noreferrer"},'
         '"TradingView Lightweight Charts\\u2122 \\u2014 tradingview.com")),'
         'f("p",{class:"small"},"Icons: Lucide (ISC license), lucide.dev.', 1, "about-link")

# 2. Ikon bernama tv* diganti glyph sendiri / ikon generik yang sudah ada.
#    Definisi lama dibuang; pemakaian diarahkan ke nama baru.
icon_defs = [
    # (definisi lama persis, definisi baru atau "" bila pakai ikon generik)
    ('tvpen:[["path",{d:"M15.95 2.95 21.05 8.05 11.05 18.05 3.5 20.5 5.95 12.95Z"}],'
     '["path",{d:"M13.5 5.5l5 5"}],["path",{d:"M1 22.6c3-2 5.5-2 8-.6s4.5 1 6.5-.4"}]],', ''),
    ('tvind:[["path",{d:"M2 10.5l5-5 4.5 4.5L17 4.5l5 5"}],'
     '["path",{d:"M2 19l5-5 4.5 4.5L17 13l5 5"}]],',
     'indlines:[["path",{d:"M3 16l4.5-6 3.5 3L16 6l5 5"}],'
     '["circle",{cx:7.5,cy:10,r:1.3}],["circle",{cx:16,cy:6,r:1.3}],'
     '["path",{d:"M3 21h18"}]],'),
    ('tvundo:[["path",{d:"M9.6 4.8L4.2 10.2l5.4 5.4"}],'
     '["path",{d:"M4.6 10.2H14a4.6 4.6 0 0 1 4.6 4.6V16.4"}]],', ''),
    ('tvredo:[["path",{d:"M14.4 4.8l5.4 5.4-5.4 5.4"}],'
     '["path",{d:"M19.4 10.2H10a4.6 4.6 0 0 0-4.6 4.6V16.4"}]],', ''),
    ('tvwatch:[["path",{d:"M4.5 2.5h15V22l-7.5-4.6L4.5 22z"}],'
     '["path",{d:"M8.5 7.5h7M8.5 11.5h7"}]],',
     'watchmark:[["path",{d:"M6 3.5h12V21l-6-4.2L6 21z"}],'
     '["path",{d:"M9.5 8h5M9.5 12h5"}]],'),
    ('tvflag:[["path",{d:"M5 3.5h14l-4.4 5.7 4.4 5.7H5z",fill:"currentColor"}],'
     '["path",{d:"M5 3v18.5"}]],',
     'flagmark:[["path",{d:"M5.5 21.5v-18"}],'
     '["path",{d:"M5.5 4h12.5l-3.2 4 3.2 4H5.5"}]],'),
    ('tvchart:[["rect",{x:2,y:2,width:20,height:20,rx:5,class:"r"}],'
     '["path",{d:"M6 12.6c1.8-2.8 3.6-2.8 6 0s4.2 2.8 6 0",class:"w"}]],',
     'chartline:[["path",{d:"M4 3.5V20.5h16.5"}],'
     '["path",{d:"M7 15.5l3.5-4 3 2.2L18 8"}]],'),
]
for old, new in icon_defs:
    js = rep(js, old, new, 1, "icon-def " + old[:24])

for old, new, n in [('"tvpen"', '"pen"', 3), ('"tvind"', '"indlines"', 7),
                    ('"tvwatch"', '"watchmark"', 5), ('"tvflag"', '"flagmark"', 4),
                    ('"tvchart"', '"chartline"', 1), ('"tvundo"', '"undo"', 2),
                    ('"tvredo"', '"redo"', 2)]:
    js = rep(js, old, new, n, "icon-use " + old)

# CSS logo atribusi + kelas .r/.w ikon lama dibuang.
css = rep(css, "/* logo TV (atribusi LWC): ukuran ~30x15 seperti TV */\n"
               ".chart a#tv-attr-logo{transform:translateX(1.5px) scale(.87);transform-origin:left bottom}\n",
          "", 1, "css-attr-1")
css = rep(css, ".chart a#tv-attr-logo{transform:translate(2px,-3px) scale(.9);transform-origin:left bottom}\n",
          "", 1, "css-attr-2")
css = rep(css, ".nav .ico .r{fill:none}\n.nav.on .ico .r{fill:var(--fg);stroke:var(--fg)}\n"
               ".nav.on .ico .w{stroke:var(--bg)}\n", "", 1, "css-nav-rw")

# ---------- D1: dock ----------
# ff-bar: pindah dari overlay chart-wrap ke baris dock di #pg-chart,
# grip seret dibuang (slot tetap), posisi tersimpan lama diabaikan.
ff_old = """ffInit(){if(this.ffBar)return;this.ff=this.ffLoad();
let host=this.dbHost||this.el.parentElement||this.el;
this.ffGrip=f("button",{class:"ff-grip","aria-label":"Geser bilah favorit",title:"Geser bilah favorit"},B("grip",18));
this.ffBtns=f("div",{class:"ff-scroll"});
this.ffOpenBtn=f("button",{class:"ff-b ff-open","aria-label":"Gambar",title:"Gambar",onClick:()=>this.ffSheet()},B("pen",20));
this.ffBar=f("div",{class:"ff-bar hide",role:"toolbar","aria-label":"Alat favorit"},this.ffGrip,this.ffBtns,this.ffOpenBtn);
host.append(this.ffBar);
let drag=null;
this.ffGrip.addEventListener("pointerdown",e=>{let r=this.ffBar.getBoundingClientRect(),h=host.getBoundingClientRect();
drag={dx:e.clientX-r.left,dy:e.clientY-r.top,hw:h.width||window.innerWidth,hh:h.height||window.innerHeight,hx:h.left,hy:h.top};
try{this.ffGrip.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault()});
window.addEventListener("pointermove",e=>{if(!drag)return;
let x=Math.max(0,Math.min(drag.hw-60,e.clientX-drag.hx-drag.dx)),y=Math.max(0,Math.min(drag.hh-44,e.clientY-drag.hy-drag.dy));
this.ffBar.style.left=x+"px";this.ffBar.style.top=y+"px";this.ffBar.style.transform="none";
this.ff.pos={x:drag.hw?x/drag.hw:0,y:drag.hh?y/drag.hh:0}});
window.addEventListener("pointerup",()=>{if(drag){drag=null;this.ffSave()}});
window.addEventListener("resize",()=>this.ffSync());"""
ff_new = """ffInit(){if(this.ffBar)return;this.ff=this.ffLoad();this.ff.pos=null;
let host=document.getElementById("pg-chart")||this.el.parentElement||this.el;
this.ffBtns=f("div",{class:"ff-scroll"});
this.ffOpenBtn=f("button",{class:"ff-b ff-open","aria-label":"Gambar",title:"Gambar",onClick:()=>this.ffSheet()},B("pen",24));
this.ffBar=f("div",{class:"ff-bar hide",role:"toolbar","aria-label":"Alat favorit"},this.ffBtns,this.ffOpenBtn);
{let btm=host.querySelector(":scope>.btm");btm?host.insertBefore(this.ffBar,btm):host.append(this.ffBar)}
window.addEventListener("resize",()=>this.ffSync());"""
js = rep(js, ff_old, ff_new, 1, "ff-init")

ffsync_old = """this.ffBar.classList.toggle("hide",!this.ff.show);
if(this.ff.pos){let hw=host.clientWidth||window.innerWidth,hh=host.clientHeight||window.innerHeight;
this.ffBar.style.left=Math.round(this.ff.pos.x*hw)+"px";
this.ffBar.style.top=Math.round(this.ff.pos.y*hh)+"px";this.ffBar.style.transform="none"}}"""
ffsync_new = """this.ffBar.classList.toggle("hide",!this.ff.show);
this.ffBar.style.left="";this.ffBar.style.top="";this.ffBar.style.transform=""}"""
js = rep(js, ffsync_old, ffsync_new, 1, "ff-sync-pos")
js = rep(js, "B(this.ffIcon(k),20)", "B(this.ffIcon(k),24)", 1, "ff-icon-24")
# host tak lagi dipakai di ffSync selain deklarasi; biarkan (aman).

# selbar: slot tetap (disabled, bukan hidden), place() jadi no-op dock,
# dan elemen dipasang di #pg-chart, bukan overlay chart-wrap.
show_old = """show(t){this.s=t,this.el.classList.remove("hide"),this.color.hidden=!t.stylable,this.fill.hidden=!t.fillable,this.width.hidden=this.dash.hidden=!t.stylable||!t.line;for(let s of[this.color,this.fill,this.width,this.dash])s.disabled=t.lock;(t.lock||!t.stylable)&&this.pal.classList.add("hide"),this.tp.hidden=!t.tps,this.txtB.hidden=!t.hasText,this.tpl.disabled=!!t.lock,this.txtB.disabled=!!t.lock,this.tp.disabled=t.lock,"""
show_new = """show(t){this.s=t,this.el.classList.remove("hide"),this.color.hidden=!!t.lock||!t.stylable,this.fill.hidden=!!t.lock||!t.fillable,this.width.hidden=this.dash.hidden=!!t.lock||!t.stylable||!t.line;(t.lock||!t.stylable)&&this.pal.classList.add("hide"),this.tp.hidden=!!t.lock||!t.tps,this.txtB.hidden=!!t.lock||!t.hasText,this.tpl.hidden=!!t.lock,this.tpl.disabled=!1,this.txtB.disabled=!1,this.tp.disabled=!1,"""
js = rep(js, show_old, show_new, 1, "selbar-show")

place_old = """place(t,e,s){let i=this.el,a=i.querySelector(".selrow").offsetHeight,n=e.clientHeight-s>=a+34,l=Math.max(0,s-a-8),o=c=>t.filter(u=>u.y>c-20&&u.y<c+a+20).length,h=n?s+6:o(l)<=o(52)?l:52;i.classList.toggle("low",h>s/2),i.style.top=`${e.offsetTop+h}px`}"""
place_new = """place(){this.el.classList.remove("low");this.el.style.top=""}"""
js = rep(js, place_old, place_new, 1, "selbar-place")

# submenu Lainnya: kelas khusus agar sheet tidak menimpa legend portrait
js = rep(js, 'class:"sheet"+(e.tall?" tall":"")+(e.wide?" wide":"")',
         'class:"sheet"+(e.tall?" tall":"")+(e.wide?" wide":"")+(e.cls?" "+e.cls:"")',
         1, "sheet-cls")
js = rep(js, 's=X("Drawings",f("div",{class:"dmenu"}',
         's=X("Drawings",f("div",{class:"dmenu"}', 1, "more-menu-anchor")
js = rep(js, 'B(i,18),a))))}', 'B(i,18),a))),{cls:"dock-more"})}', 1, "more-menu-cls")

js = rep(js, 'this.moreB=e("More drawing actions"',
         'this.moreB=e("More drawing actions"', 1, "more-anchor")
js = rep(js, 'B("more",18)),this.pal=',
         'B("more",18)),this.moreB.classList.add("sb-more"),this.pal=', 1, "more-class")

mount_old = """(n=s.parentElement)==null||n.append(this.selbar.el),this.finishBtn="""
mount_new = """(()=>{let pg=document.getElementById("pg-chart"),btm=pg&&pg.querySelector(":scope>.btm");pg?(btm?pg.insertBefore(this.selbar.el,btm):pg.append(this.selbar.el)):(s.parentElement&&s.parentElement.append(this.selbar.el))})(),this.finishBtn="""
js = rep(js, mount_old, mount_new, 1, "selbar-mount")

js = rep(js, 'handle=X("Gambar",body,{tall:true})',
         'handle=X("Gambar",body,{tall:true,cls:"dock-sheet"})', 1, "ff-sheet-cls")
js = rep(js, "rightPriceScale:{borderColor:i.border,scaleMargins:{top:.1,bottom:.2}}",
         "rightPriceScale:{borderColor:i.border,minimumWidth:288,scaleMargins:{top:.1,bottom:.2}}",
         1, "price-axis-min-width")

js = rep(js, 'onClick:()=>this.ffSheet()},B("pen",24))',
         'onClick:()=>{let x=document.querySelector(".sheet.dock-sheet button.x");x?x.click():this.ffSheet()}},B("pen",24))',
         1, "ff-open-toggle")

js = rep(js, 'handle=X("Gambar",body,{tall:true,cls:"dock-sheet"});return handle}',
         'handle=X("Gambar",body,{tall:true,cls:"dock-sheet"});this.ffHandle=handle;return handle}',
         1, "ff-handle-store")
js = rep(js, 'onClick:()=>{let x=document.querySelector(".sheet.dock-sheet button.x");x?x.click():this.ffSheet()}',
         'onClick:()=>{if(document.querySelector(".sheet.dock-sheet")&&this.ffHandle){this.ffHandle.close();this.ffHandle=null}else this.ffSheet()}',
         1, "ff-toggle-handle")

js = rep(js, 'ffSheet(){let tab="Favorit"',
         'ffSheet(){document.querySelectorAll(".sheet.dock-sheet").forEach(s=>s.parentElement&&s.parentElement.remove());let tab="Favorit"',
         1, "ff-sheet-dedupe")

js = rep(js, "lastValueVisible:!0", "lastValueVisible:!1", 1, "series-label-off")
js = rep(js, "priceLineVisible:!0", "priceLineVisible:!1", 1, "series-line-label-off")
js = rep(js, "lineVisible:!0,axisLabelVisible:!0,title:", "lineVisible:!0,axisLabelVisible:!1,title:", 1, "drawing-label-off")
js = rep(js, "axisTags(){let t=this.p;", "axisTags(){return[];let t=this.p;", 1, "axis-tags-off")
js = rep(js, "s=[vt(t),e];this.prefs.stInterval&&s.push(this.tf.id),this.prefs.stEx&&s.push(Kt[t.ex])", "s=[vt(t)];this.prefs.stInterval&&s.push(this.tf.id)", 1, "legend-title-compact")
js = rep(js, 'onClick:()=>{if(document.querySelector(".sheet.dock-sheet")&&this.ffHandle){this.ffHandle.close();this.ffHandle=null}else this.ffSheet()}',
         'onClick:()=>{let m=document.querySelector(".sheet.dock-more,.sheet.dock-sheet");if(m){let x=m.querySelector("button.x");x&&x.click()}else this.ffSheet()}', 1, "ff-toggle-more")
js_p.write_text(js); css_p.write_text(css)
print("patch D4+D1 ok", len(js), len(css))

# Stratum dock D1 ditempel di akhir style.css (menang cascade strata lama).
css_p.write_text(css_p.read_text() + "\n" + (ROOT/"dock.css").read_text())
print("dock css ok")
