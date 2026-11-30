import {writeFileSync} from 'node:fs';
import {catalog,portion} from '../domain/recipe-book.mjs';
const keys=['kcal','protein','fat','carbs'];
const rows=catalog.map(r=>{
 const p=portion(r,1);
 const expected=Object.fromEntries(keys.map(k=>[k,r.ingredients.reduce((s,i)=>s+i[k]*i.grams/100,0)/r.servings]));
 const flags=[];
 for(const k of keys)if(!Number.isFinite(p.totals[k])||Math.abs(p.totals[k]-expected[k])>0.05)flags.push('calculation-'+k);
 if(expected.kcal<100||expected.kcal>1000)flags.push('energy-review');
 if(Math.abs(expected.kcal-(4*expected.protein+9*expected.fat+4*expected.carbs))>Math.max(30,expected.kcal*0.15))flags.push('macro-energy-review');
 return {id:r.id,category:r.category,grams:p.grams,...expected,flags};
});
const summary={count:rows.length,flagged:rows.filter(r=>r.flags.length).length,calculationFailures:rows.filter(r=>r.flags.some(f=>f.startsWith('calculation-'))).length,flags:Object.fromEntries([...new Set(rows.flatMap(r=>r.flags))].map(f=>[f,rows.filter(r=>r.flags.includes(f)).length])),source:'Local approximate food catalog; not independent nutritional verification'};
console.log(JSON.stringify(summary));
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify({...summary,rows},null,2)+'\n');
if(summary.count!==1000||summary.calculationFailures)process.exitCode=1;
