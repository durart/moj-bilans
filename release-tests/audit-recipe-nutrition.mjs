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
const statistics=Object.fromEntries(['all','breakfast','lunch','dinner'].map(category=>{
 const group=rows.filter(r=>category==='all'||r.category===category);
 return [category,Object.fromEntries(keys.map(k=>{
  const values=group.map(r=>r[k]).sort((a,b)=>a-b);
  const round=n=>Math.round(n*10)/10;
  return [k,{min:round(values[0]),max:round(values.at(-1)),mean:round(values.reduce((a,b)=>a+b,0)/values.length),median:round((values[Math.floor((values.length-1)/2)]+values[Math.floor(values.length/2)])/2)}];
 }))];
}));
summary.statistics=statistics;
console.log(JSON.stringify(summary));
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify({...summary,rows},null,2)+'\n');
if(summary.count!==1012||summary.calculationFailures)process.exitCode=1;
