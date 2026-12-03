import test from 'node:test';
import assert from 'node:assert/strict';
import { catalog } from '../domain/recipe-book.mjs';
import { ingredientOptions, ingredientCategories, validateSelection, searchIngredients, matchRecipes } from '../domain/recipe-finder.mjs';

test('complete catalog and unique classified ingredients',()=>{
  assert.equal(catalog.length,1012);
  const ids=new Set(catalog.flatMap(r=>r.ingredients.map(i=>i.productId)));
  assert.deepEqual(new Set(ingredientOptions.map(i=>i.id)),ids);
  assert.equal(ingredientOptions.length,ids.size);
  assert.ok(ingredientOptions.every(i=>ingredientCategories.some(c=>c.id===i.category)&&i.category!=='other'));
});
test('search aliases and accent-insensitive names across categories',()=>{
  assert.ok(searchIngredients('jajka','dairy').some(i=>i.id==='base:egg'));
  assert.ok(searchIngredients('jablko').some(i=>i.id==='fruit:apple'));
  assert.equal(searchIngredients('jajka','fish').length,0);
  assert.equal(searchIngredients('not-a-food').length,0);
});
test('selection accepts only known IDs and deduplicates',()=>{
  assert.deepEqual(validateSelection(['base:egg','base:egg','unknown',null,{}]),['base:egg']);
  assert.deepEqual(validateSelection('base:egg'),[]);
});
test('full match, partial match and no penalty for extra ingredients',()=>{
  const recipe=catalog.find(r=>r.id==='banana-oats');
  const ids=recipe.ingredients.map(i=>i.productId);
  const result=matchRecipes([...ids,'base:egg'],{recipes:[recipe]})[0];
  assert.equal(result.percent,100);
  assert.equal(result.missing.length,0);
  const partial=matchRecipes(ids.slice(0,1),{recipes:[recipe]})[0];
  assert.equal(partial.matchedCount,1);
  assert.equal(partial.percent,33);
  assert.equal(partial.missing.length,2);
  assert.deepEqual(matchRecipes(['base:egg'],{recipes:[recipe]}),[]);
  assert.deepEqual(matchRecipes([]),[]);
});
test('maximum missing and duplicates do not inflate match',()=>{
  const recipe=catalog.find(r=>r.id==='banana-oats');
  const ids=recipe.ingredients.map(i=>i.productId);
  const duplicate={...recipe,ingredients:[...recipe.ingredients,recipe.ingredients[0]]};
  assert.equal(matchRecipes([ids[0]],{recipes:[duplicate]})[0].totalCount,3);
  assert.deepEqual(matchRecipes([ids[0]],{recipes:[recipe],maxMissing:1}),[]);
  assert.equal(matchRecipes([ids[0]],{recipes:[recipe],maxMissing:2}).length,1);
  assert.deepEqual(matchRecipes(ids,{maxMissing:-1}),[]);
});
test('every ranked result has positive overlap and nonincreasing ratio',()=>{
  const rows=matchRecipes(['base:egg','base:milk-20','fruit:banana']);
  assert.ok(rows.length>0);
  for(let i=0;i<rows.length;i++){
    assert.ok(rows[i].matchedCount>0);
    if(i>0)assert.ok(rows[i-1].matchedCount*rows[i].totalCount>=rows[i].matchedCount*rows[i-1].totalCount);
  }
  assert.deepEqual(rows.map(r=>r.recipe.id),matchRecipes(['fruit:banana','base:milk-20','base:egg']).map(r=>r.recipe.id));
});

test('new skillet recipes match all ingredients and expose raw vegetables',()=>{
 for(const id of ["shakshuka-classic","menemen-turkish","shakshuka-green","eggs-white-beans-tomato","tortilla-spanish-potato","omelette-zucchini-onion"]){
  const recipe=catalog.find(r=>r.id===id);assert.ok(recipe,id);
  const ids=recipe.ingredients.map(i=>i.productId);
  const result=matchRecipes(ids,{maxMissing:0}).find(row=>row.recipe.id===id);assert.ok(result,id);assert.equal(result.percent,100);assert.deepEqual(result.missing,[]);
 }
 for(const [name,id] of [['cebula','veg:onion'],['papryka','veg:pepper-red'],['czosnek','veg:garlic'],['cukinia','veg:zucchini'],['szpinak','veg:spinach']])assert.ok(searchIngredients(name,'vegetables').some(i=>i.id===id),id);
});

test('one-pot lunches match complete ingredients and classify red beans',()=>{
 assert.ok(searchIngredients('fasola czerwona','legumes').some(i=>i.id==='polish-staple:beans-red'));
 assert.ok(searchIngredients('groszek','vegetables').some(i=>i.id==='veg:peas'));
 for(const id of ["one-pot-turkey-chili","one-pot-chicken-rice-peas","one-pot-tuna-pasta-zucchini","one-pot-chicken-leczo","one-pot-white-bean-spinach","one-pot-salmon-potato-spinach"]){
  const recipe=catalog.find(r=>r.id===id);assert.ok(recipe,id);
  const result=matchRecipes(recipe.ingredients.map(i=>i.productId),{maxMissing:0}).find(row=>row.recipe.id===id);
  assert.ok(result,id);assert.equal(result.percent,100);assert.deepEqual(result.missing,[]);
 }
});
