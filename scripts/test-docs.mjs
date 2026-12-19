import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
await import('../public/docs-logic.js');
const D=globalThis.StudioDocsLogic,data=JSON.parse(await readFile(new URL('../public/docs/catalog.json',import.meta.url),'utf8'));
assert.equal(data.schemaVersion,1);assert.equal(data.entries.length,1961);assert.equal(data.guides.length,23);
assert.deepEqual([...new Set(data.entries.map(x=>x.addon))].sort(),[...D.allowed].sort());
assert.equal(new Set([...data.entries,...data.guides].map(x=>x.id)).size,data.entries.length+data.guides.length);
for(const name of D.allowed)assert.equal(data.entries.filter(x=>x.addon===name).length,data.counts[name]);
for(const entry of data.entries){assert.ok(entry.sourceUrl.startsWith('https://'));assert.ok(!entry.sourceUrl.includes('skripthub.net'));assert.ok(Array.isArray(entry.examples));if(entry.description||entry.examples.length)assert.ok(entry.upstreamSource.startsWith('https://github.com/'));}
assert.equal(D.compare('2.10.0','2.9.9'),1);assert.equal(D.compare('1.21.11','26.1'),-1);assert.equal(D.compare('2.2-dev36','2.2'),null);assert.equal(D.compare('2.6.3','2.6.3'),0);
const sample={addon:'Skript',since:'2.10.0',sourceSince:'',requiredPlugins:[],examples:[]};
assert.equal(D.assess(sample,{Skript:'2.9.0'}).status,'mismatch');assert.equal(D.assess(sample,{Skript:'2.10.0'}).status,'minimum');assert.equal(D.assess({...sample,since:''},{Skript:'2.10.0'}).status,'review');assert.equal(D.assess({...sample,since:'2.8 (basic), 2.12 (new form)'},{Skript:'2.10.0'}).status,'review');
assert.equal(D.assess({...sample,removed:true,removedSince:'2.12'},{Skript:'2.13'}).status,'mismatch');
assert.equal(D.assess({...sample,addon:'SkBee',since:'1.0'},{SkBee:'3.26.0',Skript:'2.14',Minecraft:'26.3',selectedAddons:{SkBee:true}}).status,'mismatch');
assert.equal(D.assess({...sample,addon:'skript-reflect',since:'1.0'},{'skript-reflect':'2.6.3',Skript:'2.13',selectedAddons:{'skript-reflect':true}}).status,'mismatch');
for(const addon of ['SkBee','skript-reflect']){const entry={...sample,addon,since:'99.0',minecraft:'99.0',removed:true};const ignored=D.assess(entry,{[addon]:'1.0',Skript:'1.0',Minecraft:'1.0'});assert.equal(ignored.status,'optional');assert.deepEqual(ignored.problems,[]);assert.deepEqual(ignored.notes,[]);assert.equal(D.assess(entry,{[addon]:'1.0',selectedAddons:{[addon]:true}}).status,'mismatch');assert.equal(D.assess(entry,{[addon]:'1.0',selectedAddons:{[addon]:false}}).status,'optional');}
assert.equal(D.assess({...sample,minecraft:'26.1'},{Skript:'2.17.2',Minecraft:'1.21.11'}).status,'mismatch');
assert.equal(D.assess({...sample,requiredPlugins:[{name:'WorldGuard'}]},{Skript:'2.17.2'}).status,'mismatch');
const {default:worker}=await import('../dist/server/index.js');const logo=await worker.fetch(new Request('https://example.test/logo.png'),{});assert.equal(logo.status,200);assert.equal(logo.headers.get('content-type'),'image/png');const bytes=new Uint8Array(await logo.arrayBuffer());assert.deepEqual([...bytes.slice(0,8)],[137,80,78,71,13,10,26,10]);
const catalog=await worker.fetch(new Request('https://example.test/docs/catalog.json'),{});assert.equal((await catalog.json()).entries.length,1961);const home=await (await worker.fetch(new Request('https://example.test/'),{})).text();const {version}=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'));assert.ok(home.includes('SKRIPT STUDIO v'+version));assert.ok(home.includes('src="/logo.png?v='+version+'"'));assert.ok(home.includes('src="/app.js?v='+version+'"'));assert.ok(!home.includes('id="breadcrumb"'));assert.ok(!/href="https?:\/\/(?:www\.)?skripthub\.net/.test(home));
console.log('Passed: complete three-project catalog, guide coverage, provenance, conservative version checks, release dependencies, binary logo, and documentation asset serving.');
