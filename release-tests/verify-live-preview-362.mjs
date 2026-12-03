import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { RECIPE_DRAFTS } from '../preview/data/recipe-book-pilot.mjs';
const base=new URL('https://durart.github.io/moj-bilans/');
const preview=new URL('preview/',base);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const worker=readFileSync('preview/sw.js','utf8');
const assets=[...new Set(['index.html','sw.js',...[...worker.matchAll(/'\.\/([^']+)'/g)].map(m=>m[1].split('?')[0])])].filter(x=>x&&!x.endsWith('/'));
assert.equal(assets.length,73);
assert.equal(RECIPE_DRAFTS.length,1012);
assert.equal(new Set(RECIPE_DRAFTS.map(r=>r.id)).size,1012);
async function verify(url,path){
 const expected=hash(readFileSync(path));
 const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(20000)});
 assert.equal(response.status,200,url.href);
 assert.equal(hash(Buffer.from(await response.arrayBuffer())),expected,url.href);
}
for(let i=0;i<assets.length;i+=8){
 await Promise.all(assets.slice(i,i+8).map(path=>verify(new URL(path,preview),'preview/'+path)));
}
await verify(preview,'preview/index.html');
await verify(base,'index.html');
await verify(new URL('sw.js',base),'sw.js');
console.log('PASS 73 public preview assets exactly match committed SHA-256; public production shell and worker unchanged; 1012 recipes');
