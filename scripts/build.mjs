import {readFile,mkdir,writeFile,rm,cp,readdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const assets={},types={'.html':'text/html;charset=utf-8','.css':'text/css;charset=utf-8','.js':'text/javascript;charset=utf-8','.json':'application/json;charset=utf-8','.txt':'text/plain;charset=utf-8','.png':'image/png','.svg':'image/svg+xml'};
async function collect(directory){for(const item of await readdir(directory,{withFileTypes:true})){const file=path.join(directory,item.name);if(item.isDirectory()){await collect(file);continue;}const name='/'+path.relative(path.join(root,'public'),file).split(path.sep).join('/'),type=types[path.extname(file)];if(!type)continue;const binary=path.extname(file)==='.png';assets[name]={type,body:await readFile(file,binary?'base64':'utf8'),...(binary?{base64:true}:{})};}}
await collect(path.join(root,'public'));
const {version}=JSON.parse(await readFile(path.join(root,'package.json'),'utf8'));
if(!/^\d+\.\d+\.\d+$/.test(version))throw new Error('Set a semantic project version in package.json');
assets['/index.html'].body=assets['/index.html'].body.replace(/SKRIPT STUDIO v\d+\.\d+\.\d+/, 'SKRIPT STUDIO v'+version);
// Fetch the matching frontend files after a deployment, including in browsers
// that retain an older cached script while loading the new page markup.
assets['/index.html'].body=assets['/index.html'].body.replace(/((?:src|href)="\/[^"?]+\.(?:js|css|png))"/g,'$1?v='+version+'"');
const logic=await readFile(path.join(root,'public/logic.js'),'utf8'),worker=await readFile(path.join(root,'worker/index.mjs'),'utf8');
await rm(path.join(root,'dist'),{recursive:true,force:true});await mkdir(path.join(root,'dist/server'),{recursive:true});await mkdir(path.join(root,'dist/.openai'),{recursive:true});await writeFile(path.join(root,'dist/server/index.js'),'const __ASSETS='+JSON.stringify(assets)+';\n'+logic+'\n'+worker);await cp(path.join(root,'.openai/hosting.json'),path.join(root,'dist/.openai/hosting.json'));console.log('Built Worker with '+Object.keys(assets).length+' embedded assets.');
