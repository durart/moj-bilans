import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,buildCatalog,resolveRecipe,filterRecipes,findRecipe,portion} from '../domain/recipe-book.mjs';
import {RECIPE_DRAFTS} from '../data/recipe-book-pilot.mjs';
import '../domain/energy-balance.js';
import '../backup-validation.js';
const recipe=RECIPE_DRAFTS[0],r=catalog[0];
const cases=[
['every draft resolves without loss',()=>assert.deepEqual(catalog.map(x=>x.id).sort(),RECIPE_DRAFTS.map(x=>x.id).sort())],
['unique catalog titles',()=>assert.equal(new Set(RECIPE_DRAFTS.map(x=>x.name.trim().toLowerCase())).size,RECIPE_DRAFTS.length)],
['1012 real drafts resolve',()=>assert.equal(catalog.length,1012)],
['unique stable IDs',()=>assert.equal(new Set(catalog.map(x=>x.id)).size,catalog.length)],
['breakfast count',()=>assert.equal(filterRecipes({category:'breakfast'}).length,306)],
['lunch count',()=>assert.equal(filterRecipes({category:'lunch'}).length,406)],
['dinner count',()=>assert.equal(filterRecipes({category:'dinner'}).length,300)],
['easy count',()=>assert.equal(filterRecipes({difficulty:'easy'}).length,1006)],
['medium count',()=>assert.equal(filterRecipes({difficulty:'medium'}).length,6)],
['inclusive 10 minute boundary',()=>assert.ok(filterRecipes({minutes:10}).includes(r))],
['AND filters',()=>assert.ok(filterRecipes({category:'dinner',minutes:15,difficulty:'easy'}).every(x=>x.category==='dinner'&&x.minutes<=15&&x.difficulty==='easy'))],
['invalid category',()=>assert.deepEqual(filterRecipes({category:'snack'}),[])],
['invalid time',()=>assert.deepEqual(filterRecipes({minutes:-1}),[])],
['invalid difficulty',()=>assert.deepEqual(filterRecipes({difficulty:'hard'}),[])],
['unknown ingredient rejected',()=>assert.equal(resolveRecipe({...recipe,ingredients:[{productId:'bad',grams:20}]}),null)],
['nonfinite grams rejected',()=>assert.equal(resolveRecipe({...recipe,ingredients:[{...recipe.ingredients[0],grams:Infinity}]}),null)],
['zero grams rejected',()=>assert.equal(resolveRecipe({...recipe,ingredients:[{...recipe.ingredients[0],grams:0}]}),null)],
['duplicate ID rejected',()=>assert.throws(()=>buildCatalog([recipe,recipe]))],
['duplicate title rejected',()=>assert.throws(()=>buildCatalog([recipe,{...recipe,id:'other'}]))],
['unknown ID',()=>assert.equal(findRecipe('missing'),null)],
['known ID',()=>assert.equal(findRecipe(r.id),r)],
['portion scales all nutrients',()=>{const a=portion(r,1),b=portion(r,2);for(const k of Object.keys(a.totals))assert.ok(Math.abs(b.totals[k]-2*a.totals[k])<1e-8);}],
['half portion',()=>assert.equal(portion(r,0.5).grams,portion(r,1).grams/2)],
['portion zero rejected',()=>assert.equal(portion(r,0),null)],
['portion too large rejected',()=>assert.equal(portion(r,5),null)],
['portion string rejected',()=>assert.equal(portion(r,'1'),null)],
['portion arbitrary fraction rejected',()=>assert.equal(portion(r,0.75),null)],
['nutrition reuses existing calculation',()=>assert.deepEqual(portion(r,1).nutrients,globalThis.MojBilansRecipesDomain.nutrientsPer100(r))],
['all macros finite',()=>assert.ok(catalog.every(x=>Object.values(portion(x,1).totals).every(Number.isFinite)))],
['v7 missing confirmations rejected',()=>assert.throws(()=>globalThis.MojBilansBackup.validateImport({app:'MojBilans',version:7,entries:[],custom:[],recent:[]},'2026-11-30'))],
['v7 empty confirmations valid',()=>assert.doesNotThrow(()=>globalThis.MojBilansBackup.validateImport({app:'MojBilans',version:7,entries:[],custom:[],recent:[],dayConfirmations:[]},'2026-11-30'))],
['v7 future matching confirmation rejected',()=>assert.throws(()=>globalThis.MojBilansBackup.validateImport({app:'MojBilans',version:7,entries:[{id:'one',name:'Test',date:'2026-12-01',meal:'lunch',grams:100,nutrients:{kcal:100}}],custom:[],recent:[],dayConfirmations:['2026-12-01']},'2026-11-30'))]
];
for(const [name,fn] of cases)test(name,fn);

test('catalog exposes no photo metadata',()=>assert.ok(catalog.every(x=>!Object.hasOwn(x,'photo'))));
test('legacy photo metadata is ignored',()=>assert.ok(!Object.hasOwn(resolveRecipe({...recipe,photo:{path:'https://example.com/a.webp'}}),'photo')));

// Legacy quantity field denotes the reference food unit; no density conversion or historical rewrite.
import { BASIC_FOODS } from '../produkty-podstawowe.mjs';
test('all catalog quantities use the reference food unit',()=>{
 const foods=new Map(BASIC_FOODS.map(f=>[f.id,f]));
 let count=0; const milkRecipes=new Set();
 for(const r of catalog)for(const i of r.ingredients){
  const food=foods.get(i.productId);assert.ok(food);assert.ok(['g','ml'].includes(food.unit));assert.equal(i.unit,food.unit);assert.ok(Number.isFinite(i.grams)&&i.grams>0);count++;
  if(i.unit==='ml')milkRecipes.add(r.id);
 }
 assert.equal(count,4198);assert.equal(milkRecipes.size,44);
});
test('milk reference quantity uses per-100 ml nutrition without changing totals',()=>{
 const r=findRecipe('banana-oats');const milk=r.ingredients.find(i=>i.productId==='base:milk-20');assert.equal(milk.unit,'ml');assert.equal(milk.grams,200);assert.equal(milk.kcal*milk.grams/100,100);
 for(const k of ['kcal','protein','fat','carbs'])assert.ok(Math.abs(portion(r,2).totals[k]-2*r.ingredients.reduce((s,i)=>s+i.grams*i[k]/100,0)/r.servings)<1e-8);
});

const skilletRecipeIds = ["shakshuka-classic","menemen-turkish","shakshuka-green","eggs-white-beans-tomato","tortilla-spanish-potato","omelette-zucchini-onion"];
test('six new skillet breakfasts resolve and have complete portion nutrition',()=>{
 for(const id of skilletRecipeIds){
  const r=findRecipe(id);assert.ok(r,id);assert.equal(r.category,'breakfast');assert.equal(r.difficulty,'easy');assert.equal(r.servings,1);assert.ok(r.minutes<=25);
  assert.ok(filterRecipes({category:'breakfast',minutes:30,difficulty:'easy'}).includes(r));
  const p=portion(r,1), twice=portion(r,2);assert.ok(p.totals.kcal>200&&p.totals.kcal<600);assert.ok(p.totals.protein>15);
  for(const key of Object.keys(p.totals))assert.ok(Math.abs(twice.totals[key]-2*p.totals[key])<1e-8);
 }
 assert.deepEqual(findRecipe('shakshuka-classic').ingredients.map(i=>i.productId),['base:egg','veg:tomato','veg:onion','veg:pepper-red','veg:garlic','base:oil-olive']);
 assert.equal(catalog.filter(r=>r.name.startsWith('Szakszuka z ')).length,5);
});

const onePotLunchIds = ["one-pot-turkey-chili","one-pot-chicken-rice-peas","one-pot-tuna-pasta-zucchini","one-pot-chicken-leczo","one-pot-white-bean-spinach","one-pot-salmon-potato-spinach"];
test('six new one-pot lunches resolve with complete nutrition and portion scaling',()=>{
 for(const id of onePotLunchIds){
  const r=findRecipe(id);assert.ok(r,id);assert.equal(r.category,'lunch');assert.equal(r.difficulty,'easy');assert.equal(r.servings,1);assert.ok(r.minutes<=30);
  assert.ok(filterRecipes({category:'lunch',minutes:30,difficulty:'easy'}).includes(r));
  const p=portion(r,1), twice=portion(r,2);assert.ok(p.totals.kcal>300&&p.totals.kcal<750,id);assert.ok(p.totals.protein>20,id);
  for(const key of Object.keys(p.totals)){assert.ok(Number.isFinite(p.totals[key]));assert.ok(Math.abs(twice.totals[key]-2*p.totals[key])<1e-8);}
 }
 assert.equal(findRecipe('one-pot-chicken-rice-peas').ingredients.find(i=>i.productId==='base:rice-white-dry').grams,70);
 assert.equal(findRecipe('one-pot-tuna-pasta-zucchini').ingredients.find(i=>i.productId==='base:pasta-dry').grams,80);
});
