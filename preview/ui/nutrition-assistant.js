// Session-only assistant UI. DOM text nodes keep imported names out of HTML.
(() => {
  'use strict';
  const E=globalThis.MojBilansNutritionAssistant;
  const get=id=>document.getElementById(id);
  const el=(tag,text,className)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(className)node.className=className;return node;};
  const nf=new Intl.NumberFormat('pl-PL',{maximumFractionDigits:1});
  const fmt=(n,unit)=>Number.isFinite(n)?nf.format(n)+' '+unit:'—';
  let api;
  function options(){
    return {scale:Number(get('assistantScale').value),excluded:get('assistantExcluded').value.split(',').map(s=>s.trim()).filter(Boolean),
      allergies:[...get('assistantAllergies').selectedOptions].map(o=>o.value)};
  }
  function render(){
    if(!api||!get('nutritionAssistant').open)return;
    const info=get('assistantAdvice'),host=get('assistantMeals');
    info.replaceChildren();host.replaceChildren();
    if(!api.isToday()){info.append(el('p','Asystent analizuje wyłącznie dzisiejszy dzień. Wróć do dzisiejszej daty.'));return;}
    const context=api.context();
    for(const message of E.advice(context))info.append(el('p',message.text,'help'));
    if(!context||context.confirmed)return;
    const opts=options(),ranked=E.rank(api.candidates(),context,opts);
    if(!ranked.length){host.append(el('p','Brak pasujących posiłków. Zmień filtry lub dodaj własny przepis. Przy alergii brak deklaracji oznacza brak rekomendacji.','help'));return;}
    for(const {candidate:c,assessment:a} of ranked.slice(0,6)){
      const row=el('article',undefined,'recipe-card');
      row.append(el('strong',c.name),el('p',({recipe:'Własny przepis',favorite:'Ulubiony posiłek',recent:'Ostatnio spożywany'})[c.source]+' · '+fmt(a.grams,'g'),'help'));
      row.append(el('p',[fmt(a.totals.kcal,'kcal'),'B '+fmt(a.totals.protein,'g'),'W '+fmt(a.totals.carbs,'g'),'T '+fmt(a.totals.fat,'g')].join(' · ')));
      if(a.differenceKcal!==null)row.append(el('p',a.differenceKcal>=0?fmt(a.differenceKcal,'kcal')+' do celu według zapisów':fmt(-a.differenceKcal,'kcal')+' ponad cel według zapisów','help'));
      if(a.proteinContribution!==null)row.append(el('p','Pokrycie pozostałego celu białkowego: '+fmt(a.proteinContribution,'g'),'help'));
      row.append(el('p',a.score===null?'Bez punktowej oceny — niepełny kontekst lub cel osiągnięty.':a.reliable?'Dopasowanie do zapisanych celów.':'Dopasowanie orientacyjne — sprawdź wartości.','help'));
      if(!a.reliable)row.append(el('p','Wartości niepełne lub szacunkowe.','help'));
      const add=el('button','Dodaj wybraną porcję','secondary-button wide');add.type='button';
      add.disabled=a.totals.kcal===null;
      add.addEventListener('click',()=>{
        if(!confirm('Dodać '+c.name+' ('+fmt(a.grams,'g')+') do wybranego posiłku dzisiaj? Sprawdź skład i etykiety.'))return;
        const ok=api.add({id:c.id,signature:c.signature,scale:opts.scale,meal:get('assistantMeal').value,options:opts});
        get('assistantStatus').textContent=ok?'Dodano porcję do dziennika.':'Nie zapisano. Sprawdź dane, datę i uprawnienia do zapisu.';
        render();
      });
      row.append(add);host.append(row);
    }
  }
  function bind(config){
    api=config;
    get('nutritionAssistant').addEventListener('toggle',render);
    for(const id of ['assistantScale','assistantExcluded','assistantAllergies'])get(id).addEventListener('change',render);
    get('assistantRefresh').addEventListener('click',render);
  }
  globalThis.MojBilansNutritionAssistantUI=Object.freeze({bind,render});
})();
