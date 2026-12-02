import { catalog, filterRecipes, findRecipe, portion } from './domain/recipe-book.mjs';
import { matchRecipes } from './domain/recipe-finder.mjs';
import { initRecipeFinder } from './ui/recipe-finder.mjs';
const byId=id=>document.getElementById(id);
const el=(tag,text,className)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(className)n.className=className;return n;};
const nf=new Intl.NumberFormat('pl-PL',{maximumFractionDigits:1});
const categories={breakfast:'Śniadanie',lunch:'Obiad',dinner:'Kolacja'};
const categoryIcons={breakfast:'🍳',lunch:'🍲',dinner:'🥗'};
function categoryNode(recipe){return el('span',categoryIcons[recipe.category]+' '+categories[recipe.category],'rb-category');}
const levels={easy:'Łatwy',medium:'Średni'};
let shown=24,selected=null,finderIds=null;
function filtered(){return filterRecipes({category:byId('recipeBookCategory').value,minutes:Number(byId('recipeBookTime').value),difficulty:byId('recipeBookDifficulty').value});}
function list(){
  const recipes=filtered(),host=byId('recipeBookList');host.replaceChildren();
  const maxMissing=byId('recipeFinderMissing').value,maxKcal=Number(byId('recipeFinderKcal').value);
  const rows=finderIds===null?recipes.map(recipe=>({recipe})):
    matchRecipes(finderIds,{recipes,maxMissing:maxMissing==='all'?Infinity:Number(maxMissing)})
      .filter(({recipe})=>!maxKcal||portion(recipe,1).totals.kcal<=maxKcal);
  byId('recipeBookCount').textContent=rows.length+(finderIds===null?' przepisów z '+catalog.length+' dostępnych':' dopasowanych przepisów');
  for(const row of rows.slice(0,shown)){
    const r=row.recipe;
    const p=portion(r,1),button=el('button',undefined,'rb-card');button.type='button';
    button.append(categoryNode(r),el('strong',r.name),el('span',categories[r.category]+' · '+r.minutes+' min · '+levels[r.difficulty]),el('span',Math.round(p.totals.kcal)+' kcal / porcja · orientacyjnie'));
    if(finderIds!==null){
      button.append(el('strong',row.percent+'% dopasowania · '+row.matchedCount+'/'+row.totalCount+' składników','rf-match'),
        el('span',row.missing.length?'Brakuje: '+row.missing.map(item=>item.name).join(', '):'Masz wszystkie rodzaje składników'));
    }
    button.addEventListener('click',()=>detail(r.id));host.append(button);
  }
  if(!rows.length)host.append(el('p','Brak przepisów dla wybranych filtrów.'));
  byId('recipeBookMore').hidden=rows.length<=shown;
}
function detail(id){
  const r=findRecipe(id);if(!r)return;selected=r;
  byId('recipeBookResults').hidden=true;byId('recipeBookDetails').hidden=false;
  byId('recipeBookName').textContent=r.name;
  byId('recipeBookMeta').textContent=categories[r.category]+' · '+r.minutes+' min · '+levels[r.difficulty];
  byId('recipeBookCategoryLabel').replaceChildren(categoryNode(r));
  byId('recipeBookStatus').textContent='';
  byId('recipeBookServings').value='1';
  byId('recipeBookMeal').value=r.category;
  const steps=byId('recipeBookSteps');steps.replaceChildren();r.instructions.forEach(s=>steps.append(el('li',s)));
  updatePortion();byId('recipeBookBack').focus();
}
function updatePortion(){
  if(!selected)return;
  const servings=Number(byId('recipeBookServings').value),p=portion(selected,servings);
  byId('recipeBookAdd').disabled=!p;
  if(!p){byId('recipeBookTotals').textContent='Wprowadź poprawną liczbę porcji.';byId('recipeBookIngredients').replaceChildren();return;}
  byId('recipeBookTotals').textContent=Math.round(p.totals.kcal)+' kcal · B '+nf.format(p.totals.protein)+' g · W '+nf.format(p.totals.carbs)+' g · T '+nf.format(p.totals.fat)+' g';
  const items=byId('recipeBookIngredients');items.replaceChildren();selected.ingredients.forEach(i=>items.append(el('li',i.name+' — '+nf.format(i.grams*servings/selected.servings)+' '+i.unit+(finderIds!==null&&!finderIds.includes(i.productId)?' · Brakuje':''))));
  byId('recipeBookDate').textContent='Do dziennika: '+(globalThis.MojBilansRecipes?.getDate()??'—');
}
function back(){selected=null;byId('recipeBookDetails').hidden=true;byId('recipeBookResults').hidden=false;byId('recipeBookCategory').focus();}
for(const id of ['recipeBookCategory','recipeBookTime','recipeBookDifficulty','recipeFinderMissing','recipeFinderKcal'])byId(id).addEventListener('change',()=>{shown=24;list();});
byId('recipeBookMore').addEventListener('click',()=>{shown+=24;list();});
byId('recipeBookBack').addEventListener('click',back);
byId('recipeBookServings').addEventListener('change',updatePortion);
document.querySelector('[data-page="recipes"]').addEventListener('click',()=>{if(selected)updatePortion();});
byId('recipeBookAdd').addEventListener('click',()=>{
  if(!selected)return;
  const servings=Number(byId('recipeBookServings').value),meal=byId('recipeBookMeal').value,date=globalThis.MojBilansRecipes.getDate(),p=portion(selected,servings);
  if(!p||!confirm('Dodać '+selected.name+' — '+nf.format(servings)+' porcji do dziennika ('+date+')? Wartości są orientacyjne.'))return;
  const ok=globalThis.MojBilansRecipes.addCatalogPortion({id:selected.id,servings,meal,date});
  byId('recipeBookStatus').textContent=ok?'Dodano porcję do dziennika.':'Nie zapisano porcji. Sprawdź datę i dostęp do zapisu.';
});
initRecipeFinder({onFind:ids=>{finderIds=ids;shown=24;list();},onReset:()=>{finderIds=null;shown=24;list();}});
list();
