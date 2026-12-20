import assert from 'node:assert/strict';
const {default:worker}=await import('../dist/server/index.js');
const origin='https://skript.nthngworks.dev';
const get=path=>worker.fetch(new Request(origin+path),{});
const main=await(await get('/')).text();const graph=JSON.parse(main.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);assert.ok(graph['@graph'].some(n=>n['@type']==='SoftwareApplication'));assert.match(main,/<link rel="canonical" href="https:\/\/skript.nthngworks.dev\/">/);assert.match(main,/name="termsAccepted"[^>]*required/);
for(const name of ['privacy','terms','cookies']){const response=await get('/'+name+'.html');assert.equal(response.status,200);assert.match(response.headers.get('content-type'),/text\/html/);const page=await response.text();assert.ok(page.includes('href="'+origin+'/'+name+'.html"'));assert.ok(page.includes('support@nthngworks.dev'));assert.ok(page.includes('https://github.com/Nthng-Works'));assert.ok(page.includes('https://discord.gg/44Djh4fTaG'));}
const sitemap=await get('/sitemap.xml');assert.equal(sitemap.status,200);assert.match(sitemap.headers.get('content-type'),/application\/xml/);const xml=await sitemap.text();assert.equal((xml.match(/<loc>/g)||[]).length,4);assert.ok(!xml.includes('/api/')&&!xml.includes('/status'));
const robots=await(await get('/robots.txt')).text();assert.ok(robots.includes('Sitemap: '+origin+'/sitemap.xml'));assert.ok(robots.includes('Disallow: /api/')&&robots.includes('Disallow: /status'));
const records=new Map(),env={BUCKET:{put:async(k,v)=>records.set(k,v),get:async k=>records.has(k)?{json:async()=>JSON.parse(records.get(k))}:null}};
const project={name:'Public test',files:[{name:'main.sk',source:'on join:\n    stop'}]};const post=(path,data)=>worker.fetch(new Request(origin+path,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(data)}),env);
assert.equal((await post('/api/projects',project)).status,400);const response=await post('/api/projects',{...project,termsAccepted:true});assert.equal(response.status,201);const {id}=await response.json();const shared=await(await worker.fetch(new Request(origin+'/api/projects/'+id),env)).json();assert.equal(shared.termsVersion,'2026-12-20');
assert.equal((await post('/api/premades',{title:'Example',author:'Author',description:'Example',category:'Utilities',addons:'None',versions:'Skript',source:'on join:\n    stop'})).status,400);
console.log('Passed: crawlable metadata, structured data, legal pages, sitemap MIME, private-route exclusions and publishing terms acceptance.');
