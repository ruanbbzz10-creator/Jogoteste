const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws');
const PORT=process.env.PORT||3000,HTML=path.join(__dirname,'index.html'),MAX=40;
const srv=http.createServer((q,r)=>{
  if(q.url==='/health'){r.end('ok');return}
  fs.readFile(HTML,(e,d)=>{if(e){r.writeHead(500);r.end('erro');return}
    r.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'});r.end(d)})});
const wss=new WebSocketServer({server:srv,maxPayload:2048});
const P=new Map();let n=0;
const num=v=>typeof v==='number'&&isFinite(v)&&Math.abs(v)<5000?v:0;
function clean(d){const o={};if(!d||typeof d!=='object')return o;
  o.n=String(d.n||'Jogador').replace(/[\u0000-\u001f<>]/g,'').slice(0,16)||'Jogador';
  o.x=num(d.x);o.z=num(d.z);o.r=num(d.r);o.h=d.h?1:0;
  o.v=['moto','car','mh'].includes(d.v)?d.v:0;
  if(d.c&&typeof d.c==='object'){const c={};let k=0;
    for(const key of Object.keys(d.c)){if(k++>=10)break;if(!/^[a-zA-Z0-9_]{1,12}$/.test(key))continue;
      const v=d.c[key];if(typeof v==='number'&&isFinite(v))c[key]=v;else if(typeof v==='string'&&v.length<=20)c[key]=v.replace(/[<>"]/g,'')}
    o.c=c}
  return o}
wss.on('connection',ws=>{
  if(wss.clients.size>MAX){ws.close();return}
  const id='p'+(++n);ws.id=id;ws.last=0;ws.alive=true;P.set(id,{});
  ws.on('pong',()=>{ws.alive=true});
  ws.on('message',m=>{const t=Date.now();if(t-ws.last<50)return;ws.last=t;ws.alive=true;
    try{P.set(id,clean(JSON.parse(m)))}catch(e){}});
  ws.on('close',()=>P.delete(id));ws.on('error',()=>P.delete(id))});
setInterval(()=>{if(!wss.clients.size)return;const body=JSON.stringify(Object.fromEntries(P));
  for(const c of wss.clients)if(c.readyState===1)c.send('{"me":"'+c.id+'","p":'+body+'}')},100);
setInterval(()=>{for(const c of wss.clients){if(!c.alive){c.terminate();P.delete(c.id);continue}c.alive=false;c.ping()}},30000);
srv.listen(PORT,()=>console.log('Fronteira Zero online na porta '+PORT));
