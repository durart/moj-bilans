import test from 'node:test';
import assert from 'node:assert/strict';
import '../domain/nutrition.js';
import '../domain/products.js';
import '../domain/recipes.js';
import '../domain/energy-balance.js';
import '../backup-validation.js';
import '../domain/nutrition-assistant.js';
import '../domain/meal-candidates.js';
const E=globalThis.MojBilansNutritionAssistant,C=globalThis.MojBilansMealCandidates,V=globalThis.MojBilansBackup;
const today='2026-11-30',tomorrow='2026-12-01';
const targets={kcal:2300,protein:160,carbs:240,fat:75};
const consumed={kcal:1650,protein:112,carbs:165,fat:60};
const context={date:today,loggedItems:4,confirmed:false,targets,consumed,remaining:{kcal:650,protein:48,carbs:75,fat:15},quality:{}};
const candidate={id:'favorite:one',source:'favorite',sourceId:'one',name:'Meal',grams:300,nutrients:{kcal:450,protein:40,carbs:45,fat:10},ingredients:[{id:'p:one',name:'Kurczak'}],ingredientsComplete:true,allergenStatus:'unknown',allergens:[],estimated:false,signature:'one'};
const patch=(p={})=>({...candidate,...p});
const assess=(c=candidate,ctx=context,options={})=>E.assess(c,ctx,options);
const has=(ctx,code)=>E.advice(ctx).some(m=>m.code===code);
const entry=(date=today)=>({id:'entry-'+date,name:'Test',date,meal:'lunch',grams:100,nutrients:{kcal:120,protein:0,carbs:20,fat:3}});
const backup={app:'MojBilans',version:7,entries:[entry()],custom:[],recent:[],dayConfirmations:[today]};
const catalog={id:'test-meal',name:'Test meal',category:'lunch',minutes:15,servings:2,yieldGrams:400,instructions:['Prepare.'],image:'assets/recipes/test-meal.webp',allergenStatus:'known',allergens:['milk'],ingredients:[{productId:'catalog:rice',name:'Rice',grams:200,kcal:120,protein:2,carbs:25,fat:0}]};
const cases=[
['unavailable advice',()=>assert.ok(has(null,'unavailable'))],
['empty diary',()=>assert.ok(has({...context,loggedItems:0},'empty'))],
['confirmed summary only',()=>assert.deepEqual(E.advice({...context,confirmed:true}).map(x=>x.code),['confirmed'])],
['protein advice',()=>assert.ok(has(context,'protein'))],
['goal exactly reached',()=>assert.ok(has({...context,remaining:{...context.remaining,kcal:0}},'goal'))],
['goal exceeded no compensation',()=>assert.match(E.advice({...context,remaining:{...context.remaining,kcal:-50}}).find(m=>m.code==='goal').text,/Nie ma potrzeby kompensowania/)],
['missing macro warning',()=>assert.ok(has({...context,consumed:{...consumed,protein:null}},'partial'))],
['estimated entry warning',()=>assert.ok(has({...context,quality:{estimatedEntries:1}},'estimated'))],
['legacy recipe warning',()=>assert.ok(has({...context,quality:{unverifiedRecipeEntries:1}},'estimated'))],
['no historical TDEE',()=>assert.ok(has(context,'tdee-unavailable'))],
['available TDEE',()=>assert.ok(!has({...context,estimatedTdee:2500},'tdee-unavailable'))],
['trend opposite reduction',()=>assert.ok(has({...context,latestTrendKg:100,weightGoalKg:90,weightTrendKgPerWeek:0.3},'trend'))],
['trend opposite gain',()=>assert.ok(has({...context,latestTrendKg:90,weightGoalKg:100,weightTrendKgPerWeek:-0.3},'trend'))],
['trend aligned',()=>assert.ok(!has({...context,latestTrendKg:100,weightGoalKg:90,weightTrendKgPerWeek:-0.3},'trend'))],
['trend noise suppressed',()=>assert.ok(!has({...context,latestTrendKg:100,weightGoalKg:90,weightTrendKgPerWeek:0.01},'trend'))],
['valid candidate',()=>assert.equal(E.validCandidate(candidate),true)],
['invalid source',()=>assert.equal(E.validCandidate(patch({source:'fake'})),false)],
['invalid id',()=>assert.equal(E.validCandidate(patch({id:''})),false)],
['invalid grams',()=>assert.equal(E.validCandidate(patch({grams:0})),false)],
['invalid nutrient',()=>assert.equal(E.validCandidate(patch({nutrients:{...candidate.nutrients,fat:-1}})),false)],
['zero nutrient valid',()=>assert.equal(E.validCandidate(patch({nutrients:{...candidate.nutrients,fat:0}})),true)],
['unknown nutrient valid',()=>assert.equal(E.validCandidate(patch({nutrients:{...candidate.nutrients,fat:null}})),true)],
['missing nutrient invalid',()=>assert.equal(E.validCandidate(patch({nutrients:{kcal:10}})),false)],
['invalid allergen',()=>assert.equal(E.validCandidate(patch({allergens:['fake']})),false)],
['base portion',()=>assert.deepEqual(assess().totals,candidate.nutrients)],
['half portion',()=>assert.equal(assess(candidate,context,{scale:0.5}).totals.kcal,225)],
['larger portion',()=>assert.equal(assess(candidate,context,{scale:1.5}).grams,450)],
['portion rejected below range',()=>assert.equal(assess(candidate,context,{scale:0.49}).eligible,false)],
['portion rejected above range',()=>assert.equal(assess(candidate,context,{scale:2}).eligible,false)],
['portion string rejected',()=>assert.equal(assess(candidate,context,{scale:'1'}).eligible,false)],
['remaining energy',()=>assert.equal(assess().differenceKcal,200)],
['protein contribution',()=>assert.equal(assess().proteinContribution,40)],
['unknown stays null',()=>assert.equal(assess(patch({nutrients:{...candidate.nutrients,protein:null}})).totals.protein,null)],
['partial candidate no score',()=>assert.equal(assess(patch({nutrients:{...candidate.nutrients,protein:null}})).score,null)],
['partial context no score',()=>assert.equal(assess(candidate,{...context,remaining:{...context.remaining,fat:null}}).score,null)],
['empty context no score',()=>assert.equal(assess(candidate,{...context,loggedItems:0}).score,null)],
['confirmed context no score',()=>assert.equal(assess(candidate,{...context,confirmed:true}).score,null)],
['over target no score',()=>assert.equal(assess(candidate,{...context,remaining:{...context.remaining,kcal:-1}}).score,null)],
['score not lowest calories',()=>assert.ok(assess().score>assess(patch({nutrients:{kcal:1,protein:0,carbs:0,fat:0}})).score)],
['estimate less reliable',()=>assert.equal(assess(patch({estimated:true})).reliable,false)],
['estimate score penalty',()=>assert.ok(assess(patch({estimated:true})).score<assess().score)],
['estimated diary reliability',()=>assert.equal(assess(candidate,{...context,quality:{estimatedEntries:1}}).reliable,false)],
['exclusion normalizes case',()=>assert.equal(assess(candidate,context,{excluded:[' KURCZAK ']}).eligible,false)],
['exclude stable ingredient id',()=>assert.equal(assess(candidate,context,{excludedIds:['p:one']}).eligible,false)],
['exclude unknown ingredients',()=>assert.equal(assess(patch({ingredientsComplete:false}),context,{excluded:['cebula']}).eligible,false)],
['other name passes',()=>assert.equal(assess(candidate,context,{excluded:['cebula']}).eligible,true)],
['unknown allergen rejected',()=>assert.equal(assess(candidate,context,{allergies:['milk']}).eligible,false)],
['known matching allergen rejected',()=>assert.equal(assess(patch({allergenStatus:'known',allergens:['milk']}),context,{allergies:['milk']}).eligible,false)],
['known other allergen allowed by declaration',()=>assert.equal(assess(patch({allergenStatus:'known',allergens:['milk']}),context,{allergies:['eggs']}).eligible,true)],
['invalid allergy fails closed',()=>assert.equal(assess(candidate,context,{allergies:['fake']}).eligible,false)],
['confirmed no ranked meals',()=>assert.deepEqual(E.rank([candidate],{...context,confirmed:true}),[])],
['dedup signature',()=>assert.equal(E.rank([candidate,patch({id:'recent:one',source:'recent'})],context).length,1)],
['dedup keeps reliable',()=>assert.equal(E.rank([patch({id:'favorite:bad',estimated:true}),candidate],context)[0].candidate.id,candidate.id)],
['deterministic tie',()=>assert.equal(E.rank([patch({id:'favorite:z',signature:'z'}),candidate],context)[0].candidate.id,candidate.id)],
['no mutation',()=>{const before=JSON.stringify([candidate,context]);E.rank([candidate],context);assert.equal(JSON.stringify([candidate,context]),before);}],
['group existing arithmetic',()=>assert.equal(C.group('favorite','f','Meal',[entry()],'lunch').nutrients.kcal,120)],
['group unknown macros retained',()=>assert.equal(C.group('favorite','f','Meal',[{...entry(),nutrients:{...entry().nutrients,protein:null}}],'lunch').nutrients.protein,null)],
['group known zero retained',()=>assert.equal(C.group('favorite','f','Meal',[entry()],'lunch').nutrients.protein,0)],
['empty group rejected',()=>assert.equal(C.group('favorite','f','Meal',[],'lunch'),null)],
['catalog contract valid',()=>assert.equal(C.catalogCandidate(catalog).source,'catalog')],
['catalog correct portion',()=>assert.equal(C.catalogCandidate(catalog).grams,200)],
['catalog existing arithmetic',()=>assert.equal(C.catalogCandidate(catalog).nutrients.kcal,120)],
['catalog explicit ingredient id',()=>assert.equal(C.catalogCandidate(catalog).ingredients[0].id,'catalog:rice')],
['catalog remote image rejected',()=>assert.equal(C.catalogCandidate({...catalog,image:'https://example.com/image.webp'}),null)],
['catalog traversal rejected',()=>assert.equal(C.catalogCandidate({...catalog,id:'../bad'}),null)],
['catalog missing id rejected',()=>assert.equal(C.catalogCandidate({...catalog,ingredients:[{...catalog.ingredients[0],productId:null}]}),null)],
['catalog missing macro rejected',()=>assert.equal(C.catalogCandidate({...catalog,ingredients:[{...catalog.ingredients[0],protein:null}]}),null)],
['catalog boolean nutrient rejected',()=>assert.equal(C.catalogCandidate({...catalog,ingredients:[{...catalog.ingredients[0],protein:false}]}),null)],
['catalog numeric string nutrient rejected',()=>assert.equal(C.catalogCandidate({...catalog,ingredients:[{...catalog.ingredients[0],kcal:'120'}]}),null)],
['catalog missing instruction rejected',()=>assert.equal(C.catalogCandidate({...catalog,instructions:[]}),null)],
['catalog zero servings rejected',()=>assert.equal(C.catalogCandidate({...catalog,servings:0}),null)],
['catalog shared evaluator',()=>assert.equal(C.evaluateCatalog([catalog],context).length,1)],
['catalog allergen filter',()=>assert.equal(C.evaluateCatalog([catalog],context,{allergies:['milk']}).length,0)],
['v7 valid',()=>assert.equal(V.validateImport(backup,today),backup)],
['v7 missing array rejected',()=>{const x={...backup};delete x.dayConfirmations;assert.throws(()=>V.validateImport(x,today));}],
['v7 empty array valid',()=>assert.doesNotThrow(()=>V.validateImport({...backup,dayConfirmations:[]},today))],
['future matching confirmation rejected',()=>assert.throws(()=>V.validateImport({...backup,entries:[entry(tomorrow)],dayConfirmations:[tomorrow]},today))],
['legacy stored future remains readable',()=>assert.doesNotThrow(()=>V.validate({...backup,entries:[entry(tomorrow)],dayConfirmations:[tomorrow]}))],
['v6 legacy valid',()=>{const x={...backup,version:6};delete x.dayConfirmations;assert.doesNotThrow(()=>V.validateImport(x,today));}],
['invalid device date rejected',()=>assert.throws(()=>V.validateImport(backup,'2026-02-30'))],
['remove legacy future confirmation explicitly',()=>assert.deepEqual(globalThis.MojBilansEnergy.setConfirmation([tomorrow],[entry(tomorrow)],tomorrow,false,today),[])]
];
for(const [name,fn] of cases)test(name,fn);
