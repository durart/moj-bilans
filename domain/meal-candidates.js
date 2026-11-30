// Normalize existing recipes and saved meals into the shared reference-portion contract.
(() => {
  'use strict';
  const E=globalThis.MojBilansNutritionAssistant;
  const keys=E.keys;
  const known=value=>value!==null&&value!==undefined&&String(value).trim()!==''&&Number.isFinite(Number(value))&&Number(value)>=0;
  const estimated=item=>Boolean(item.isEstimate)||['ean-photo-macro-estimate','estimated-generic','recipe-unverified'].includes(item.verification)||(item.source==='recipe'&&item.verification!=='recipe-explicit-values');
  const nutrients=(rows)=>{
    const total=globalThis.MojBilansNutrition.totalFor(rows);
    return Object.fromEntries(keys.map(k=>[k,rows.every(r=>known(r.nutrients?.[k]))?total[k]:null]));
  };
  function groupSignature(rows){
    return JSON.stringify(rows.map(r=>[globalThis.MojBilansProducts.productKey(r),Number(r.grams),...keys.map(k=>known(r.nutrients?.[k])?Number(r.nutrients[k]):null)]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))));
  }
  function ingredient(item){
    return {id:typeof item.productId==='string'&&item.productId?item.productId:globalThis.MojBilansProducts.productKey(item),name:item.name};
  }
  function group(source,sourceId,name,items,meal){
    if(!Array.isArray(items)||!items.length||items.length>100||items.some(r=>!r||typeof r.name!=='string'||!known(r.grams)||Number(r.grams)<=0))return null;
    const c={id:source+':'+sourceId,source,sourceId,name:String(name).slice(0,220),meal,
      grams:items.reduce((s,r)=>s+Number(r.grams),0),nutrients:nutrients(items),ingredients:items.map(ingredient),
      ingredientsComplete:items.every(i=>i.source!=='recipe'),allergenStatus:'unknown',allergens:[],
      estimated:items.some(estimated),favorite:source==='favorite',signature:groupSignature(items)};
    return E.validCandidate(c)?c:null;
  }
  function recipeCandidate(recipe){
    if(!globalThis.MojBilansRecipesDomain.validateRecipes([recipe]).length)return null;
    const grams=Math.min(200,Number(recipe.yieldGrams));
    const per100=globalThis.MojBilansRecipesDomain.nutrientsPer100(recipe);
    const c={id:'recipe:'+recipe.id,source:'recipe',sourceId:recipe.id,name:recipe.name,
      grams,nutrients:Object.fromEntries(keys.map(k=>[k,known(per100[k])?per100[k]*grams/100:null])),
      ingredients:recipe.ingredients.map(ingredient),ingredientsComplete:true,allergenStatus:'unknown',allergens:[],
      estimated:recipe.verification!=='recipe-explicit-values'||recipe.ingredients.some(estimated),favorite:!!recipe.favorite,
      signature:JSON.stringify(['recipe',Number(recipe.yieldGrams),grams,groupSignature(recipe.ingredients.map(i=>({...i,nutrients:i})))])};
    return E.validCandidate(c)?c:null;
  }
  function collect(recipes,favorites,entries,recent,mealLabels){
    const candidates=[];
    for(const recipe of recipes??[]){const c=recipeCandidate(recipe);if(c)candidates.push(c);}
    for(const fav of favorites??[]){const c=group('favorite',fav.id,fav.name,fav.items,fav.meal);if(c)candidates.push(c);}
    for(const meal of recent?.meals??[]){
      const rows=entries.filter(e=>e.date===meal.date&&e.meal===meal.meal);
      const c=group('recent',meal.date+':'+meal.meal,(mealLabels[meal.meal]??'Posiłek')+' — '+meal.items.slice(0,3).join(', '),rows,meal.meal);
      if(c)candidates.push(c);
    }
    return candidates;
  }
  // Contract for 3.4.1: catalog recipes use the existing recipe arithmetic and
  // explicit ingredient identities. Ingredient availability is a separate concern.
  function catalogCandidate(record){
    if(!record||typeof record.id!=='string'||!/^[-a-z0-9_]{1,80}$/.test(record.id)||
       !['breakfast','lunch','dinner','snack','dessert','smoothie'].includes(record.category)||
       !Number.isInteger(record.minutes)||record.minutes<1||record.minutes>1440||
       !Number.isInteger(record.servings)||record.servings<1||record.servings>100||
       !Array.isArray(record.instructions)||!record.instructions.length||record.instructions.length>30||
       record.instructions.some(s=>typeof s!=='string'||!s.trim()||s.length>2000)||
       typeof record.image!=='string'||record.image!=='assets/recipes/'+record.id+'.webp'||
       !Array.isArray(record.ingredients)||!record.ingredients.length||
       record.ingredients.some(i=>!i||typeof i.productId!=='string'||!i.productId.trim()||i.productId.length>300||
         !known(i.grams)||Number(i.grams)<=0||!keys.every(k=>known(i[k])))||
       !['known','unknown'].includes(record.allergenStatus)||!Array.isArray(record.allergens)||
       record.allergens.some(a=>!E.allergens.includes(a)))return null;
    const candidate=recipeCandidate({...record,verification:'recipe-explicit-values'});
    if(!candidate)return null;
    const grams=Number(record.yieldGrams)/record.servings;
    if(!Number.isFinite(grams)||grams<=0||grams>100000)return null;
    const per100=globalThis.MojBilansRecipesDomain.nutrientsPer100(record);
    const result={...candidate,id:'catalog:'+record.id,source:'catalog',grams,
      nutrients:Object.fromEntries(keys.map(k=>[k,per100[k]*grams/100])),
      allergenStatus:record.allergenStatus,allergens:[...new Set(record.allergens)],
      estimated:true,signature:JSON.stringify(['catalog-recipe',record.id,grams,candidate.signature])};
    return E.validCandidate(result)?result:null;
  }
  function evaluateCatalog(records,context,options={}){
    if(!Array.isArray(records))return [];
    return E.rank(records.map(catalogCandidate).filter(Boolean),context,options);
  }
  globalThis.MojBilansMealCandidates=Object.freeze({version:1,collect,group,recipeCandidate,catalogCandidate,evaluateCatalog});
})();
