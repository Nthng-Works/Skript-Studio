import http from 'node:http';
import {Readable} from 'node:stream';
import {readFile} from 'node:fs/promises';
import worker from '../dist/server/index.js';
import {fileBucket} from './storage.mjs';
const origin=process.env.APP_ORIGIN||'http://127.0.0.1:3100',port=Number(process.env.PORT||3100);
const bucket=await fileBucket(process.env.DATA_DIR||'/data/premades');
const rate=new Map();
const server=http.createServer(async(req,res)=>{
  try{
    if(req.url?.startsWith('/api/')||req.url==='/healthz')res.setHeader('x-robots-tag','noindex, nofollow');
    if(req.method==='GET'&&/^\/[a-f0-9]{32}\.txt$/.test(req.url)){try{const key=(await readFile(process.env.INDEXNOW_KEY_FILE||'/data/indexnow-key','utf8')).trim();if(req.url==='/'+key+'.txt'){res.writeHead(200,{'content-type':'text/plain;charset=utf-8','x-robots-tag':'noindex'});res.end(key);return;}}catch{}}
    if(req.url==='/healthz'){res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify({ok:true,commit:process.env.RELEASE_COMMIT||'local'}));return;}
    if(req.method==='POST'){
      const ip=req.headers['x-skript-client-ip']||req.socket.remoteAddress,now=Date.now();
      for(const [key,value] of rate)if(value.until<now)rate.delete(key);
      const current=rate.get(ip)||{count:0,until:now+3600000};current.count++;rate.set(ip,current);
      if(current.count>10||rate.size>10000){res.writeHead(429,{'content-type':'application/json','retry-after':'3600'});res.end('{"error":"Posting limit reached. Try again in an hour."}');return;}
    }
    if(Number(req.headers['content-length']||0)>250000){res.writeHead(413,{'content-type':'application/json'});res.end('{"error":"Post is too large"}');return;}
    if(/^\/api\/validation(?:\/[a-f0-9-]{36})?$/.test(req.url)){
      if(!['GET','POST'].includes(req.method)){res.writeHead(405);res.end();return;}
      if(req.method==='POST'&&req.headers.origin&&req.headers.origin!==origin){res.writeHead(403);res.end('{"error":"Cross-site validation is not allowed"}');return;}
      const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>250000){res.writeHead(413);res.end('{"error":"Project is too large"}');return;}chunks.push(chunk);}
      const body=Buffer.concat(chunks);
      const upstream=http.request({socketPath:process.env.VALIDATOR_SOCKET||'/run/validator/validator.sock',path:req.url,method:req.method,headers:{'content-type':'application/json','content-length':body.length},timeout:5000},response=>{res.writeHead(response.statusCode,{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'});response.pipe(res);});
      upstream.on('timeout',()=>upstream.destroy());upstream.on('error',()=>{if(!res.headersSent)res.writeHead(503,{'content-type':'application/json'});res.end('{"error":"Test servers are temporarily unavailable"}');});upstream.end(body);return;
    }
    const request=new Request(new URL(req.url,origin),{method:req.method,headers:req.headers,...(['GET','HEAD'].includes(req.method)?{}:{body:Readable.toWeb(req),duplex:'half'})});
    const response=await worker.fetch(request,{BUCKET:bucket});
    res.writeHead(response.status,{...Object.fromEntries(response.headers),'x-frame-options':'DENY'});res.end(Buffer.from(await response.arrayBuffer()));
  }catch(e){console.error('Request error:',e.message);if(!res.headersSent)res.writeHead(500,{'content-type':'application/json'});res.end('{"error":"Server error"}');}
});
server.requestTimeout=30000;server.headersTimeout=15000;server.listen(port,'0.0.0.0',()=>console.log('Skript Studio by Nthng Works listening on '+port));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>process.exit(0)));
