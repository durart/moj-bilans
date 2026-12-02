import test from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCE_FOODS } from '../owoce-warzywa.mjs';
import { BASIC_FOODS } from '../produkty-podstawowe.mjs';
import { searchBasicFoods, createFoodSearcher } from '../wyszukiwarka.mjs';
test('expanded catalog has unique IDs and complete values',()=>{assert.equal(PRODUCE_FOODS.filter(x=>x.category==='veg').length,100);assert.equal(new Set(BASIC_FOODS.map(x=>x.id)).size,BASIC_FOODS.length);for(const x of PRODUCE_FOODS){assert.ok(x.isEstimate);for(const k of ['kcal','protein','fat','carbs','fiber'])assert.ok(Number.isFinite(x[k])&&x[k]>=0);}});
test('generic vegetables remain available with store filters',()=>{for(const store of ['all','biedronka','lidl','kaufland','carrefour','auchan','zabka'])for(const [query,id] of [['cebula','veg:onion'],['baklazan','veg:eggplant'],['czosnek','veg:garlic'],['bob','veg:fava-boiled']])assert.ok(searchBasicFoods(query,30,store).some(x=>x.id===id),store+' '+query);});
test('offline search retains generic vegetables',async()=>{const searcher=createFoodSearcher({fetchFn:()=>{throw Error('network');},storage:{getItem:()=>null,setItem:()=>{}}});const result=await searcher.search('cebula',{online:false,store:'lidl'});assert.ok(result.items.some(x=>x.id==='veg:onion'));});
