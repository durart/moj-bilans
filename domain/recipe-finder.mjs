import { catalog } from './recipe-book.mjs';
import { BASIC_FOODS } from '../produkty-podstawowe.mjs';

export const ingredientCategories = Object.freeze([
  ['dairy','Nabiał i jajka'], ['meat','Mięso i wędliny'], ['fish','Ryby'],
  ['vegetables','Warzywa'], ['fruit','Owoce'], ['bread','Pieczywo'],
  ['grains','Ryż, kasze i makarony'], ['legumes','Rośliny strączkowe'],
  ['pantry','Tłuszcze, dodatki i przetwory'], ['other','Pozostałe']
].map(([id,name])=>Object.freeze({id,name})));

const categoryIds = {
  dairy: ['base:egg','base:milk-20','base:skyr','base:cottage','base:quark-lean','polish-staple:feta','polish-staple:kefir','polish-staple:mozzarella','polish-staple:yogurt-natural'],
  meat: ['base:chicken-raw','base:chicken-cooked','base:turkey-raw','polish-staple:ham-chicken','polish-staple:turkey-ground'],
  fish: ['base:salmon','base:tuna-water','polish-staple:cod-baked','polish-staple:mackerel-smoked'],
  vegetables: ['base:potato-boiled','base:potato-raw','polish-staple:mushrooms'],
  bread: ['base:bread-rye','base:roll-wheat'],
  grains: ['base:buckwheat-cooked','base:oats','base:pasta-dry','base:rice-white-dry','polish-staple:muesli'],
  legumes: ['polish-staple:beans-white','polish-staple:beans-red','polish-staple:chickpeas','polish-staple:lentils-red','polish-staple:tofu'],
  pantry: ['base:butter','base:oil-olive','base:oil-rapeseed','polish-staple:broth-veg','polish-staple:honey','polish-staple:mustard','polish-staple:passata','polish-staple:peanut-butter','polish-staple:walnuts']
};
const categoryById = new Map(Object.entries(categoryIds).flatMap(([category,ids])=>ids.map(id=>[id,category])));
const compareName = new Intl.Collator('pl',{sensitivity:'base'}).compare;
const normalize = value => String(value ?? '').toLocaleLowerCase('pl').normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ł','l').trim();
const categoryFor = id => categoryById.get(id) ?? (id.startsWith('fruit:')?'fruit':id.startsWith('veg:')?'vegetables':'other');

const foodById = new Map(BASIC_FOODS.map(food=>[food.id,food]));
const usedIngredients = new Map(catalog.flatMap(recipe=>recipe.ingredients.map(item=>[item.productId,item])));
export const ingredientOptions = Object.freeze([...usedIngredients].map(([id,item])=>Object.freeze({
  id, name:item.name, category:categoryFor(id),
  aliases:Object.freeze([...(foodById.get(id)?.aliases ?? [])])
})).sort((a,b)=>compareName(a.name,b.name)||a.id.localeCompare(b.id)));
const validIds = new Set(ingredientOptions.map(item=>item.id));

export function validateSelection(ids) {
  return Array.isArray(ids)?[...new Set(ids.filter(id=>typeof id==='string'&&validIds.has(id)))]:[];
}

export function searchIngredients(query='',category='all') {
  const tokens=normalize(query).split(/\s+/).filter(Boolean);
  return ingredientOptions.filter(item=>(category==='all'||item.category===category)&&
    tokens.every(token=>[item.name,...item.aliases].some(label=>normalize(label).includes(token))));
}

export function matchRecipes(ids,{recipes=catalog,maxMissing=Infinity}={}) {
  const selected=new Set(validateSelection(ids));
  if(!selected.size||!(maxMissing===Infinity||(Number.isInteger(maxMissing)&&maxMissing>=0)))return [];
  const matches=[];
  for(const recipe of recipes){
    const unique=new Map(recipe.ingredients.map(item=>[item.productId,item]));
    if(!unique.size)continue;
    const missing=[...unique.values()].filter(item=>!selected.has(item.productId));
    const matchedCount=unique.size-missing.length;
    if(!matchedCount||missing.length>maxMissing)continue;
    matches.push({recipe,matchedCount,totalCount:unique.size,missing,
      percent:Math.floor(100*matchedCount/unique.size)});
  }
  return matches.sort((a,b)=>b.matchedCount*a.totalCount-a.matchedCount*b.totalCount||
    a.missing.length-b.missing.length||b.matchedCount-a.matchedCount||
    compareName(a.recipe.name,b.recipe.name)||a.recipe.id.localeCompare(b.recipe.id));
}
