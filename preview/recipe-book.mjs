import { catalog, filterRecipes, findRecipe, portion } from './domain/recipe-book.mjs';
const byId=id=>document.getElementById(id);
const el=(tag,text,className)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(className)n.className=className;return n;};
const nf=new Intl.NumberFormat('pl-PL',{maximumFractionDigits:1});
const categories={breakfast:'Śniadanie',lunch:'Obiad',dinner:'Kolacja'};
const categoryIcons={breakfast:'🍳',lunch:'🍲',dinner:'🥗'};
function categoryNode(recipe){return el('span',categoryIcons[recipe.category]+' '+categories[recipe.category],'rb-category');}
const levels={easy:'Łatwy',medium:'Średni'};
let shown=24,selected=null;
function filtered(){return filterRecipes({category:byId('recipeBookCategory').value,minutes:Number(byId('recipeBookTime').value),difficulty:byId('recipeBookDifficulty').value});}
function photoNode(recipe){
  if(!recipe.photo)return null;
  const image=el('img');image.src='./'+recipe.photo.path;image.alt=recipe.name+(recipe.photo.origin==='ai-generated'?' — ilustracja wygenerowana przez AI':'');image.loading='lazy';image.decoding='async';
  image.addEventListener('error',()=>{image.replaceWith(el('p','Zdjęcie niedostępne offline.','help'));},{once:true});
  return image;
}
function list(){
  const rows=filtered(),host=byId('recipeBookList');host.replaceChildren();
  byId('recipeBookCount').textContent=rows.length+' przepisów z '+catalog.length+' dostępnych';
  for(const r of rows.slice(0,shown)){
    const p=portion(r,1),button=el('button',undefined,'rb-card');button.type='button';
    const image=photoNode(r);if(image){button.append(image);if(r.photo.origin==='ai-generated')button.append(el('small',r.photo.label));}
    button.append(categoryNode(r),el('strong',r.name),el('span',categories[r.category]+' · '+r.minutes+' min · '+levels[r.difficulty]),el('span',Math.round(p.totals.kcal)+' kcal / porcja · orientacyjnie'));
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
  const host=byId('recipeBookPhotoStatus');host.replaceChildren();
  const image=photoNode(r);if(image)host.append(image,el('small',r.photo.origin==='ai-generated'?r.photo.label+' · '+r.photo.provider+' · '+r.photo.model+' · '+r.photo.source+' · '+r.photo.changes:'Zdjęcie poglądowe. Fot.: '+r.photo.author+' · '+r.photo.license+' · '+r.photo.source+' · '+r.photo.licenseUrl+' · '+r.photo.changes));
  else host.append(categoryNode(r));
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
  const items=byId('recipeBookIngredients');items.replaceChildren();selected.ingredients.forEach(i=>items.append(el('li',i.name+' — '+nf.format(i.grams*servings/selected.servings)+' '+(i.productId.startsWith('base:milk-')?'ml':'g'))));
  byId('recipeBookDate').textContent='Do dziennika: '+(globalThis.MojBilansRecipes?.getDate()??'—');
}
function back(){selected=null;byId('recipeBookDetails').hidden=true;byId('recipeBookResults').hidden=false;byId('recipeBookCategory').focus();}
for(const id of ['recipeBookCategory','recipeBookTime','recipeBookDifficulty'])byId(id).addEventListener('change',()=>{shown=24;list();});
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
list();
