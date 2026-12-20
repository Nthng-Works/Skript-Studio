import {mkdir,readFile,writeFile,rename,readdir} from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
export async function fileBucket(directory){
  await mkdir(directory,{recursive:true,mode:0o700});
  const filename=key=>{if(/^premades\/\d{13}-[a-f0-9-]{36}\.json$/.test(key))return path.join(directory,key.slice('premades/'.length));if(/^projects\/[a-f0-9-]{36}\.json$/.test(key))return path.join(directory,'shared-'+key.slice('projects/'.length));throw Error('Invalid storage key');};
  return {
    async put(key,value,options){const target=filename(key),temp=target+'.'+randomUUID()+'.tmp';await writeFile(temp,JSON.stringify({value,meta:options.customMetadata}),{mode:0o600,flag:'wx'});await rename(temp,target);},
    async get(key){try{const record=JSON.parse(await readFile(filename(key),'utf8'));return {json:async()=>JSON.parse(record.value)};}catch(e){if(e.code==='ENOENT')return null;throw e;}},
    async list({limit=40,cursor}){const names=(await readdir(directory)).filter(n=>/^\d{13}-[a-f0-9-]{36}\.json$/.test(n)).sort();const start=cursor?Math.max(0,names.indexOf(cursor)+1):0,selection=names.slice(start,start+limit);const objects=await Promise.all(selection.map(async n=>{const record=JSON.parse(await readFile(path.join(directory,n),'utf8'));return {key:'premades/'+n,customMetadata:record.meta};}));return {objects,truncated:start+limit<names.length,cursor:selection.at(-1)};}
  };
}
