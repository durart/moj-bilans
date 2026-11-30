import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {catalog,validPhoto} from '../domain/recipe-book.mjs';
const failures=[],hashes=new Set();
let photos=0,reviewed=0;
for(const r of catalog){
  if(r.provenance?.review==='verified')reviewed++;
  if(!validPhoto(r.photo,r.id))continue;
  try{
    const b=readFileSync(new URL('../'+r.photo.path,import.meta.url));
    const hash=createHash('sha256').update(b).digest('hex');
    if(b.length>0&&b.length<=120000&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'&&hash===r.photo.sha256&&!hashes.has(hash)){
      hashes.add(hash);photos++;
    }else failures.push(r.id+': invalid or duplicate image');
  }catch{failures.push(r.id+': missing image');}
}
console.log(JSON.stringify({drafts:catalog.length,reviewed,photos,required:1000,failures},null,2));
if(catalog.length!==1000||reviewed!==1000||photos!==1000||failures.length)process.exitCode=1;
