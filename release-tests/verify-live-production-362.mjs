import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { RECIPE_DRAFTS } from '../data/recipe-book-pilot.mjs';
const base=new URL('https://durart.github.io/moj-bilans/');
const preview=new URL('preview/',base);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const assetsFor=prefix=>[...new Set(['index.html','sw.js',...[...readFileSync(prefix+'sw.js','utf8').matchAll(/'\.\/([^']+)'/g)].map(m=>m[1].split('?')[0])])].filter(x=>x&&!x.endsWith('/'));
assert.equal(RECIPE_DRAFTS.length,1012);
assert.equal(new Set(RECIPE_DRAFTS.map(r=>r.id)).size,1012);
async function verify(url,path){
 const expected=hash(readFileSync(path));
 const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(20000)});
 assert.equal(response.status,200,url.href);
 assert.equal(hash(Buffer.from(await response.arrayBuffer())),expected,url.href);
}
for(let attempt=0;;attempt++){
 try{await verify(base,'index.html');await verify(new URL('sw.js',base),'sw.js');break;}
 catch(error){if(attempt>=17)throw error;await delay(10000);}
}
for(const [url,prefix] of [[base,''],[preview,'preview/']]){
 const assets=assetsFor(prefix);assert.equal(assets.length,73);
 for(let i=0;i<assets.length;i+=8)await Promise.all(assets.slice(i,i+8).map(path=>verify(new URL(path,url),prefix+path)));
 await verify(url,prefix+'index.html');
 console.log('PASS 73 public '+(prefix?'preview':'production')+' assets exactly match committed SHA-256');
}
console.log('PASS 1012 unique recipes and both public environments match release');
