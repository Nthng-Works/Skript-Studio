import http from 'node:http';
import {Readable} from 'node:stream';
import worker from '../dist/server/index.js';
import {fileBucket} from './storage.mjs';
const origin=process.env.APP_ORIGIN||'http://127.0.0.1:3100',port=Number(process.env.PORT||3100);
const bucket=await fileBucket(process.env.DATA_DIR||'/data/premades');
const rate=new Map();
const server=http.createServer(async(req,res)=>{
  try{
    if(req.url==='/healthz'){res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify({ok:true,commit:process.env.RELEASE_COMMIT||'local'}));return;}
    if(req.method==='POST'){
      const ip=req.headers['x-skript-client-ip']||req.socket.remoteAddress,now=Date.now();
      for(const [key,value] of rate)if(value.until<now)rate.delete(key);
      const current=rate.get(ip)||{count:0,until:now+3600000};current.count++;rate.set(ip,current);
      if(current.count>10||rate.size>10000){res.writeHead(429,{'content-type':'application/json','retry-after':'3600'});res.end('{"error":"Posting limit reached. Try again in an hour."}');return;}
    }
    if(Number(req.headers['content-length']||0)>250000){res.writeHead(413,{'content-type':'application/json'});res.end('{"error":"Post is too large"}');return;}
    const request=new Request(new URL(req.url,origin),{method:req.method,headers:req.headers,...(['GET','HEAD'].includes(req.method)?{}:{body:Readable.toWeb(req),duplex:'half'})});
    const response=await worker.fetch(request,{BUCKET:bucket});
    res.writeHead(response.status,{...Object.fromEntries(response.headers),'x-frame-options':'DENY'});res.end(Buffer.from(await response.arrayBuffer()));
  }catch(e){console.error('Request error:',e.message);if(!res.headersSent)res.writeHead(500,{'content-type':'application/json'});res.end('{"error":"Server error"}');}
});
server.requestTimeout=30000;server.headersTimeout=15000;server.listen(port,'0.0.0.0',()=>console.log('Skript Studio by Nthng Works listening on '+port));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>process.exit(0)));
