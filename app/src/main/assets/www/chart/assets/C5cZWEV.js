import{N as s,r as e,a4 as i,q as h,aO as v,K as f,aK as p,bf as d,h as o,c as l}from"./index-Zb_4t39.js";import{o as M,u as g,aa as m}from"./dDTiYc3.js";const x='<g fill="currentColor" stroke="none"><path d="M19 19h-14c-.5 0 -.9 -.3 -1 -.8l-2 -10c0 -.4 .1 -.8 .5 -1.1c.4 -.2 .8 -.2 1.1 0l4.1 3.3l3.4 -5.1c.4 -.6 1.3 -.6 1.7 0l3.4 5.1l4.1 -3.3c.3 -.3 .8 -.3 1.1 0c.4 .2 .5 .6 .5 1.1l-2 10c0 .5 -.5 .8 -1 .8z"/></g>',u='<g fill="currentColor" stroke="none"><path d="M16 19a1 1 0 0 1 0 -2a1 1 0 0 0 1 -1c0 -1.333 2 -1.333 2 0a1 1 0 0 0 1 1c1.333 0 1.333 2 0 2a1 1 0 0 0 -1 1c0 1.333 -2 1.333 -2 0a1 1 0 0 0 -1 -1"/><path d="M3 11a5 5 0 0 0 5 -5c0 -1.333 2 -1.333 2 0a5 5 0 0 0 5 5c1.333 0 1.333 2 0 2a5 5 0 0 0 -5 5a1 1 0 0 1 -2 0a5 5 0 0 0 -5 -5c-1.333 0 -1.333 -2 0 -2"/><path d="M16 7a1 1 0 0 1 0 -2a1 1 0 0 0 1 -1c0 -1.333 2 -1.333 2 0a1 1 0 0 0 1 1c1.333 0 1.333 2 0 2a1 1 0 0 0 -1 1c0 1.333 -2 1.333 -2 0a1 1 0 0 0 -1 -1"/></g>',$='<path d="M3 13a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -6"/><path d="M9 9a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -10"/><path d="M15 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -14"/><path d="M4 20h14"/>',y='<path d="M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0"/><text x="12" y="14.5" text-anchor="middle" font-size="7" font-weight="700" font-family="-apple-system, BlinkMacSystemFont, Inter, sans-serif" fill="currentColor" stroke="none">G20</text>';s(`
${e("ev-cal",M,28)}
${e("ev-left",i,28)}
${e("ev-right",h,28)}
${e("ev-up",v,28)}
${e("ev-crown",x,28)}
${e("ev-g20",y,28)}
${e("ev-clock",g,28)}
${e("ev-caret",f,18)}
${e("ev-bars",$,28)}
${e("ev-list",m,28)}
${e("ev-bolt",`<g fill="currentColor">${p}</g>`,18)}
${e("ev-spark",u,18)}
${e("ev-ext",d,18)}
<symbol id="i-ev-flag-us" viewBox="0 0 26 26"><path d="M0 0h26v26H0z" fill="#fff" stroke="none"/><path d="M0 0h26v2H0zM0 4h26v2H0zM0 8h26v2H0zM0 12h26v2H0zM0 16h26v2H0zM0 20h26v2H0zM0 24h26v2H0z" fill="#e8434a" stroke="none"/><path d="M0 0h12v14H0z" fill="#3b4f9e" stroke="none"/><g fill="#fff" stroke="none"><circle cx="2.5" cy="2.5" r=".9"/><circle cx="6" cy="2.5" r=".9"/><circle cx="9.5" cy="2.5" r=".9"/><circle cx="4.25" cy="5.5" r=".9"/><circle cx="7.75" cy="5.5" r=".9"/><circle cx="2.5" cy="8.5" r=".9"/><circle cx="6" cy="8.5" r=".9"/><circle cx="9.5" cy="8.5" r=".9"/><circle cx="4.25" cy="11.5" r=".9"/><circle cx="7.75" cy="11.5" r=".9"/></g></symbol>
`);function z(a,t=!0){const c=[l("Low"),l("Medium"),l("High")],r=o("span.ev-imp",t?{"data-tip":l("{0} importance",c[Math.max(0,Math.min(2,a-1))]),"aria-label":l("{0} importance",c[Math.max(0,Math.min(2,a-1))])}:null);for(let n=0;n<3;n++)r.append(o("i"+(n<a?".on":"")));return r}function H(a){const t=o("span.ev-flag",{title:a==="US"?"United States":a});if(a==="US"){const c=document.createElementNS("http://www.w3.org/2000/svg","svg"),r=document.createElementNS("http://www.w3.org/2000/svg","use");r.setAttribute("href","#i-ev-flag-us"),c.append(r),t.append(c)}else t.textContent=a;return t}export{H as f,z as i};
