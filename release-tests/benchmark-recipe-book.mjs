import { performance } from 'node:perf_hooks';
import assert from 'node:assert/strict';
const start=performance.now();
const {catalog,filterRecipes,findRecipe,portion,buildCatalog}=await import('../domain/recipe-book.mjs');
const importMs=performance.now()-start;
const {RECIPE_DRAFTS}=await import('../data/recipe-book-pilot.mjs');
assert.equal(catalog.length,1012);
function measure(fn,n){for(let i=0;i<20;i++)fn(i);const a=[];for(let i=0;i<n;i++){const t=performance.now();fn(i);a.push(performance.now()-t)}a.sort((x,y)=>x-y);return {samples:n,medianMs:a[Math.floor(n/2)],p95Ms:a[Math.ceil(n*.95)-1],maxMs:a[n-1]}}
const report={node:process.version,platform:process.platform,arch:process.arch,importMs,build:measure(()=>assert.equal(buildCatalog(RECIPE_DRAFTS).length,1012),30),filter:measure(i=>filterRecipes({category:['all','breakfast','lunch','dinner'][i%4],minutes:[0,10,15,30,45,60][i%6]}),1000),lookup:measure(i=>assert.ok(findRecipe(catalog[i%catalog.length].id)),1000),portion:measure(i=>assert.ok(portion(catalog[i%catalog.length],1.5)),1000)};
console.log(JSON.stringify(report,null,2));
