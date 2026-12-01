import './recipes.js';
import { BASIC_FOODS } from '../produkty-podstawowe.mjs';
import { RECIPE_DRAFTS } from '../data/recipe-book-pilot.mjs';
const keys=['kcal','protein','fat','carbs'];
const categories=['breakfast','lunch','dinner'];
const difficulties=['easy','medium'];
const foodMap=new Map(BASIC_FOODS.map(p=>[p.id,p]));
const validNumber=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
export function validPhoto(photo,id){
  const licenses={'CC0-1.0':'https://creativecommons.org/publicdomain/zero/1.0/','CC-BY-4.0':'https://creativecommons.org/licenses/by/4.0/','CC-BY-SA-4.0':'https://creativecommons.org/licenses/by-sa/4.0/','CC-BY-2.0':'https://creativecommons.org/licenses/by/2.0/','CC-BY-SA-3.0':'https://creativecommons.org/licenses/by-sa/3.0/'};
  if(photo?.origin==='ai-generated'){
    return /^[-a-z0-9]{1,60}$/.test(id)&&photo.path==='assets/recipes/'+id+'.webp'&&
      photo.label==='Ilustracja wygenerowana przez AI'&&photo.review==='verified'&&
      photo.rightsReview==='verified'&&typeof photo.provider==='string'&&photo.provider.trim().length>0&&photo.provider.length<=100&&
      typeof photo.model==='string'&&photo.model.trim().length>0&&photo.model.length<=100&&
      typeof photo.source==='string'&&/^https:\/\/[^\s]+$/.test(photo.source)&&
      typeof photo.author==='string'&&photo.author.trim().length>0&&photo.author.length<=300&&
      typeof photo.changes==='string'&&photo.changes.trim().length>0&&
      typeof photo.sha256==='string'&&/^[a-f0-9]{64}$/.test(photo.sha256)&&
      !Object.hasOwn(photo,'license')&&!Object.hasOwn(photo,'licenseUrl');
  }
  if(photo?.origin!==undefined&&photo.origin!=='licensed')return false;
  return !!photo&&photo.path==='assets/recipes/'+id+'.webp'&&Object.hasOwn(licenses,photo.license)&&photo.licenseUrl===licenses[photo.license]&&
    typeof photo.author==='string'&&photo.author.trim().length>0&&photo.author.length<=300&&
    typeof photo.source==='string'&&/^https:\/\/[^\s]+$/.test(photo.source)&&
    typeof photo.changes==='string'&&photo.changes.trim().length>0&&typeof photo.sha256==='string'&&/^[a-f0-9]{64}$/.test(photo.sha256)&&photo.review==='verified';
}
export function resolveRecipe(record){
  if(!record||typeof record.id!=='string'||!/^[-a-z0-9]{1,60}$/.test(record.id)||
    typeof record.name!=='string'||!record.name.trim()||record.name.length>100||
    !categories.includes(record.category)||!difficulties.includes(record.difficulty)||
    !Number.isInteger(record.minutes)||!validNumber(record.minutes,1,1440)||
    !Number.isInteger(record.servings)||!validNumber(record.servings,1,100)||
    !validNumber(record.yieldGrams,1,100000)||!Array.isArray(record.ingredients)||!record.ingredients.length||
    record.ingredients.length>100||!Array.isArray(record.instructions)||!record.instructions.length||
    record.instructions.some(x=>typeof x!=='string'||!x.trim()||x.length>2000))return null;
  const ingredients=[];
  for(const item of record.ingredients){
    const food=foodMap.get(item?.productId);
    if(!food||!validNumber(item.grams,0.1,100000)||!keys.every(k=>validNumber(food[k],0,10000)))return null;
    ingredients.push(Object.freeze({productId:item.productId,name:food.name,grams:item.grams,...Object.fromEntries(keys.map(k=>[k,food[k]]))}));
  }
  if(record.photo!==null&&!validPhoto(record.photo,record.id))return null;
  const resolved={...record,ingredients:Object.freeze(ingredients),instructions:Object.freeze([...record.instructions]),photo:record.photo?Object.freeze({...record.photo}):null};
  if(!globalThis.MojBilansRecipesDomain.validateRecipes([resolved]).length)return null;
  return Object.freeze(resolved);
}
export function buildCatalog(records){
  const ids=new Set(),names=new Set(),result=[];
  for(const raw of records){
    const r=resolveRecipe(raw),name=r?.name.normalize('NFC').trim().toLocaleLowerCase('pl');
    if(!r||ids.has(r.id)||names.has(name))throw Error('Invalid or duplicate recipe: '+String(raw?.id));
    ids.add(r.id);names.add(name);result.push(r);
  }
  return Object.freeze(result);
}
const catalog=buildCatalog(RECIPE_DRAFTS);
export function filterRecipes({category='all',minutes=0,difficulty='all'}={}){
  if(!['all',...categories].includes(category)||!['all',...difficulties].includes(difficulty)||
    ![0,10,15,30,45,60].includes(minutes))return [];
  return catalog.filter(r=>(category==='all'||r.category===category)&&(!minutes||r.minutes<=minutes)&&(difficulty==='all'||r.difficulty===difficulty));
}
export function findRecipe(id){return catalog.find(r=>r.id===id)??null;}
export function portion(recipe,servings){
  if(!recipe||!validNumber(servings,0.5,4)||!Number.isInteger(servings*2))return null;
  const grams=recipe.yieldGrams/recipe.servings*servings;
  if(!validNumber(grams,0.1,100000))return null;
  const per100=globalThis.MojBilansRecipesDomain.nutrientsPer100(recipe);
  const totals=Object.fromEntries(keys.map(k=>[k,per100[k]*grams/100]));
  return Object.freeze({grams,nutrients:Object.freeze(per100),totals:Object.freeze(totals)});
}
globalThis.MojBilansRecipeBook=Object.freeze({findRecipe,portion});
export {catalog};
