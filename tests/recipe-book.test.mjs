import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,buildCatalog,resolveRecipe,filterRecipes,findRecipe,portion,validPhoto} from '../domain/recipe-book.mjs';
import {RECIPE_DRAFTS} from '../data/recipe-book-pilot.mjs';
import '../domain/energy-balance.js';
import '../backup-validation.js';
const recipe=RECIPE_DRAFTS[0],r=catalog[0];
const cases=[
['every draft resolves without loss',()=>assert.deepEqual(catalog.map(x=>x.id).sort(),RECIPE_DRAFTS.map(x=>x.id).sort())],
['unique catalog titles',()=>assert.equal(new Set(RECIPE_DRAFTS.map(x=>x.name.trim().toLowerCase())).size,RECIPE_DRAFTS.length)],
['1000 real drafts resolve',()=>assert.equal(catalog.length,1000)],
['unique stable IDs',()=>assert.equal(new Set(catalog.map(x=>x.id)).size,catalog.length)],
['breakfast count',()=>assert.equal(filterRecipes({category:'breakfast'}).length,300)],
['lunch count',()=>assert.equal(filterRecipes({category:'lunch'}).length,400)],
['dinner count',()=>assert.equal(filterRecipes({category:'dinner'}).length,300)],
['easy count',()=>assert.equal(filterRecipes({difficulty:'easy'}).length,994)],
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
['only actual reviewed image metadata',()=>assert.equal(catalog.filter(x=>validPhoto(x.photo,x.id)).length,2)],
['remote image rejected',()=>assert.equal(validPhoto({path:'https://example.com/a.webp'},r.id),false)],
['traversal rejected',()=>assert.equal(validPhoto({path:'assets/recipes/../a.webp'},r.id),false)],
['unreviewed photo rejected',()=>assert.equal(resolveRecipe({...recipe,photo:{path:'assets/recipes/'+r.id+'.webp'}}),null)],
['valid metadata contract',()=>assert.ok(validPhoto({path:'assets/recipes/'+r.id+'.webp',license:'CC-BY-4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',author:'Synthetic test',source:'https://example.com/source',changes:'resize',sha256:'a'.repeat(64),review:'verified'},r.id))],
['v7 missing confirmations rejected',()=>assert.throws(()=>globalThis.MojBilansBackup.validateImport({app:'MojBilans',version:7,entries:[],custom:[],recent:[]},'2026-11-30'))],
['v7 empty confirmations valid',()=>assert.doesNotThrow(()=>globalThis.MojBilansBackup.validateImport({app:'MojBilans',version:7,entries:[],custom:[],recent:[],dayConfirmations:[]},'2026-11-30'))],
['v7 future matching confirmation rejected',()=>assert.throws(()=>globalThis.MojBilansBackup.validateImport({app:'MojBilans',version:7,entries:[{id:'one',name:'Test',date:'2026-12-01',meal:'lunch',grams:100,nutrients:{kcal:100}}],custom:[],recent:[],dayConfirmations:['2026-12-01']},'2026-11-30'))]
];
for(const [name,fn] of cases)test(name,fn);

const aiPhoto={origin:'ai-generated',path:'assets/recipes/'+r.id+'.webp',label:'Ilustracja wygenerowana przez AI',review:'verified',rightsReview:'verified',provider:'Synthetic provider',model:'Synthetic model',source:'https://example.com/terms',author:'Synthetic test',changes:'WebP conversion',sha256:'b'.repeat(64)};
test('AI illustration metadata accepted',()=>assert.ok(validPhoto(aiPhoto,r.id)));
for(const [field,value] of Object.entries({label:'Photo',review:'pending',rightsReview:'pending',provider:'',model:'',source:'javascript:alert(1)',path:'assets/recipes/../a.webp',sha256:'bad',license:'CC0-1.0',licenseUrl:'https://example.com',origin:'unknown'})){
  test('AI illustration rejects invalid '+field,()=>assert.equal(validPhoto({...aiPhoto,[field]:value},r.id),false));
}
test('AI illustration rejects missing rights review',()=>{const {rightsReview,...rest}=aiPhoto;assert.equal(validPhoto(rest,r.id),false);});
