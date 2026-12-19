import {readFile,mkdir,writeFile,rm,cp} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const assets={};for(const [name,type] of Object.entries({'index.html':'text/html;charset=utf-8','style.css':'text/css;charset=utf-8','logic.js':'text/javascript;charset=utf-8','app.js':'text/javascript;charset=utf-8'})){assets['/'+name]={type,body:await readFile(path.join(root,'public',name),'utf8')};}
const {version}=JSON.parse(await readFile(path.join(root,'package.json'),'utf8'));
if(!/^\d+\.\d+\.\d+$/.test(version))throw new Error('Set a semantic project version in package.json');
assets['/index.html'].body=assets['/index.html'].body.replace(/SKRIPT STUDIO v\d+\.\d+\.\d+/, 'SKRIPT STUDIO v'+version);
const logic=await readFile(path.join(root,'public/logic.js'),'utf8'),worker=await readFile(path.join(root,'worker/index.mjs'),'utf8');
await rm(path.join(root,'dist'),{recursive:true,force:true});await mkdir(path.join(root,'dist/server'),{recursive:true});await mkdir(path.join(root,'dist/.openai'),{recursive:true});await writeFile(path.join(root,'dist/server/index.js'),'const __ASSETS='+JSON.stringify(assets)+';\n'+logic+'\n'+worker);await cp(path.join(root,'.openai/hosting.json'),path.join(root,'dist/.openai/hosting.json'));console.log('Built Worker with 4 embedded assets.');
