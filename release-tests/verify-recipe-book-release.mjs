import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {catalog,validPhoto} from '../domain/recipe-book.mjs';
const failures=[],hashes=new Set();
let photos=0,reviewed=0;
for(const r of catalog){
  if(r.provenance?.review==='verified')reviewed++;
  if(r.photo===null)continue;
  if(!validPhoto(r.photo,r.id)){failures.push(r.id+': invalid photo metadata');continue;}
  try{
    const b=readFileSync(new URL('../'+r.photo.path,import.meta.url));
    const hash=createHash('sha256').update(b).digest('hex');
    if(b.length>0&&b.length<=120000&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'&&hash===r.photo.sha256&&!hashes.has(hash)){
      hashes.add(hash);photos++;
    }else failures.push(r.id+': invalid or duplicate image');
  }catch{failures.push(r.id+': missing image');}
}
const categories=Object.fromEntries(['breakfast','lunch','dinner'].map(c=>[c,catalog.filter(r=>r.category===c).length]));
console.log(JSON.stringify({drafts:catalog.length,reviewed,photos,required:1000,categories,failures},null,2));
if(catalog.length!==1000||reviewed!==1000||photos!==1000||categories.breakfast!==300||categories.lunch!==400||categories.dinner!==300||failures.length)process.exitCode=1;
