import { ingredientCategories, ingredientOptions, searchIngredients, validateSelection } from '../domain/recipe-finder.mjs';

export function initRecipeFinder({onFind,onReset}) {
  const get=id=>document.getElementById(id);
  const key=location.pathname.includes('/preview/')?'moj-bilans-preview-recipe-finder-v1':'moj-bilans-recipe-finder-v1';
  const byId=new Map(ingredientOptions.map(item=>[item.id,item]));
  let selection=[];
  try { selection=validateSelection(JSON.parse(localStorage.getItem(key)??'[]')); } catch { /* Optional selection must not block recipes. */ }
  const category=get('recipeFinderCategory'),query=get('recipeFinderSearch'),options=get('recipeFinderOptions');
  const status=get('recipeFinderStatus');
  for(const item of ingredientCategories){
    if(!ingredientOptions.some(i=>i.category===item.id))continue;
    const option=document.createElement('option');option.value=item.id;option.textContent=item.name;category.append(option);
  }
  function persist(){
    try { localStorage.setItem(key,JSON.stringify(selection)); } catch { /* Keep selection in memory if storage is unavailable. */ }
  }
  function renderSelected(){
    get('recipeFinderSelected').textContent='Wybrane produkty: '+selection.length;
    get('recipeFinderFind').disabled=!selection.length;
    get('recipeFinderClear').disabled=!selection.length;
    const chips=get('recipeFinderChips');chips.replaceChildren();
    for(const id of selection){
      const button=document.createElement('button');button.type='button';button.className='secondary-button rf-chip';
      button.textContent=byId.get(id).name+' ×';button.setAttribute('aria-label','Usuń: '+byId.get(id).name);
      button.addEventListener('click',()=>{setSelected(id,false);renderOptions();});chips.append(button);
    }
  }
  function setSelected(id,checked){
    selection=validateSelection(checked?[...selection,id]:selection.filter(value=>value!==id));persist();renderSelected();
    if(!get('recipeFinderFilters').hidden){
      status.hidden=false;status.textContent='Zmieniono produkty. Naciśnij „Znajdź przepisy”, aby odświeżyć wyniki.';
    }
    if(!selection.length)resetResults();
  }
  function renderOptions(){
    options.replaceChildren();
    const rows=searchIngredients(query.value,category.value);
    for(const item of rows){
      const label=document.createElement('label');label.className='rf-option';
      const input=document.createElement('input');input.type='checkbox';input.value=item.id;input.checked=selection.includes(item.id);
      input.addEventListener('change',()=>setSelected(item.id,input.checked));
      const name=document.createElement('span');name.textContent=item.name;
      label.append(input,name);options.append(label);
    }
    if(!rows.length){const message=document.createElement('p');message.textContent='Brak produktów dla tego wyszukiwania.';options.append(message);}
  }
  function resetResults(){
    get('recipeFinderFilters').hidden=true;status.hidden=true;status.textContent='';
    get('recipeFinderMissing').value='all';get('recipeFinderKcal').value='0';onReset();
  }
  category.addEventListener('change',renderOptions);query.addEventListener('input',renderOptions);
  get('recipeFinderFind').addEventListener('click',()=>{
    if(!selection.length)return;
    get('recipeFinderFilters').hidden=false;status.hidden=true;status.textContent='';
    onFind([...selection]);get('recipeFinderPanel').open=false;get('recipeBookCount').focus();
  });
  get('recipeFinderClear').addEventListener('click',()=>{
    selection=[];persist();query.value='';category.value='all';renderOptions();renderSelected();resetResults();
  });
  get('recipeFinderAll').addEventListener('click',resetResults);
  renderOptions();renderSelected();
}
