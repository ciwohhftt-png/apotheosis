// Server lokal QA: statik runtime APK app/src/main/assets/www/ (hasil build)
// + relay REST/WS 4 bursa. ROOT=dist untuk melayani dist/ bila perlu.
// Relay hanya perlu di komputer ini (Chromium Playwright tidak bisa lewat proxy egress);
// di HP/browser biasa adapter menghubungi endpoint publik langsung (?relay=1 untuk relay).
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = process.env.ROOT ? path.resolve(here, process.env.ROOT)
  : path.resolve(here, '..', 'app', 'src', 'main', 'assets', 'www');
const MIME = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.map':'application/json'};
const UP = { okx:'https://www.okx.com', bitget:'https://api.bitget.com', 'binance-spot':'https://api.binance.com', 'binance-perp':'https://fapi.binance.com', bybit:'https://api.bybit.com' };
const WSUP = { okx:'wss://ws.okx.com/ws/v5/public', bitget:'wss://ws.bitget.com/v2/ws/public',
  'bybit-spot':'wss://stream.bybit.com/v5/public/spot', 'bybit-perp':'wss://stream.bybit.com/v5/public/linear' };

const server = http.createServer(async (req,res)=>{
  const u = new URL(req.url, 'http://x');
  const m = /^\/relay\/(okx|bitget|binance-spot|binance-perp|bybit)(\/.*)$/.exec(u.pathname);
  if(m){
    try{
      const r = await fetch(UP[m[1]] + m[2] + u.search, {headers:{'user-agent':'apotheosis-prototype'}});
      const body = await r.text();
      res.writeHead(r.status, {'content-type':'application/json','access-control-allow-origin':'*'});
      res.end(body);
    }catch(e){ res.writeHead(502,{'content-type':'application/json'}); res.end(JSON.stringify({error:String(e)})); }
    return;
  }
  let f = path.join(root, u.pathname==='/'?'index.html':u.pathname);
  if(!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); res.end('404'); return; }
  res.writeHead(200, {'content-type':MIME[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});
  fs.createReadStream(f).pipe(res);
});

const wss = new WebSocketServer({ noServer:true });
server.on('upgrade', (req,socket,head)=>{
  const u = new URL(req.url,'http://x');
  const m = /^\/relay-ws\/(okx|bitget|bybit-spot|bybit-perp|binance-spot|binance-perp)(\/.*)?$/.exec(u.pathname);
  if(!m){ socket.destroy(); return; }
  wss.handleUpgrade(req,socket,head,(client)=>{
    const upUrl = m[1].startsWith('binance')
      ? (m[1]==='binance-perp'?'wss://fstream.binance.com/ws':'wss://stream.binance.com:9443/ws')+(m[2]||'')
      : WSUP[m[1]];
    const up = new WebSocket(upUrl);
    const queue=[];
    up.on('open',()=>{ queue.forEach(x=>up.send(x)); queue.length=0; });
    up.on('message',d=>{ if(client.readyState===1) client.send(d.toString()); });
    up.on('error',()=>{ try{client.close()}catch(_){} });
    up.on('close',()=>{ try{client.close()}catch(_){} });
    client.on('message',d=>{ const s=d.toString(); if(up.readyState===1) up.send(s); else queue.push(s); });
    client.on('close',()=>{ try{up.close()}catch(_){} });
  });
});
const port = process.env.PORT || 4173;
server.listen(port, ()=>console.log('Apotheosis www di http://127.0.0.1:'+port+'/?relay=1 root='+root));
