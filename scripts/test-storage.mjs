import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileBucket} from '../vps/storage.mjs';
const directory=await mkdtemp(path.join(tmpdir(),'skript-storage-test-'));
try{
 const first='8000000000000-00000000-0000-4000-8000-000000000001.json';
 const second='8000000000001-00000000-0000-4000-8000-000000000002.json';
 let bucket=await fileBucket(directory);
 await bucket.put('premades/'+first,JSON.stringify({title:'First'}),{customMetadata:{summary:'{"title":"First"}'}});
 await bucket.put('premades/'+second,JSON.stringify({title:'Second'}),{customMetadata:{summary:'{"title":"Second"}'}});
 bucket=await fileBucket(directory);assert.equal((await (await bucket.get('premades/'+first)).json()).title,'First');
 const page=await bucket.list({limit:1});assert.equal(page.objects.length,1);assert.equal(page.truncated,true);
 const next=await bucket.list({limit:1,cursor:page.cursor});assert.equal(next.objects[0].key,'premades/'+second);assert.equal(next.truncated,false);
 await assert.rejects(()=>bucket.get('../secrets'));assert.equal(await bucket.get('premades/8000000000000-00000000-0000-4000-8000-000000000099.json'),null);
 console.log('Passed: VPS file persistence, pagination, missing records, and path validation.');
}finally{await rm(directory,{recursive:true,force:true});}
