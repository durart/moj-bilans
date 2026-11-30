// Shared, deterministic meal assessment. No storage, network or target mutation.
(() => {
  'use strict';
  const keys=Object.freeze(['kcal','protein','carbs','fat']);
  const allergens=Object.freeze(['gluten','crustaceans','eggs','fish','peanuts','soy','milk','nuts','celery','mustard','sesame','sulphites','lupin','molluscs']);
  const known=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0;
  const normalize=value=>String(value??'').normalize('NFC').trim().toLocaleLowerCase('pl').replace(/\s+/g,' ');
  const validPortion=scale=>typeof scale==='number'&&Number.isFinite(scale)&&scale>=0.5&&scale<=1.5;
  function advice(context){
    if(!context)return [{code:'unavailable',text:'Dane niedostępne. Sprawdź stan dziennika.'}];
    const r=context.remaining, messages=[];
    if(context.confirmed)return [{code:'confirmed',text:'Dzień potwierdzony. To podsumowanie zapisów, nie zalecenie dalszego jedzenia.'}];
    if(!context.loggedItems)return [{code:'empty',text:'Nie zapisano jeszcze posiłków. Możesz przejrzeć własne przepisy; zapis nie odzwierciedla całego dnia.'}];
    if(!keys.every(k=>known(context.consumed[k])&&Number.isFinite(r[k])))messages.push({code:'partial',text:'Część wartości odżywczych lub celów jest nieznana. Uzupełnij dane; nie zakładamy zera.'});
    if(context.quality?.estimatedEntries||context.quality?.unverifiedRecipeEntries)messages.push({code:'estimated',text:'W dzienniku są dane orientacyjne lub starsze przepisy o niepotwierdzonej kompletności. Wynik jest przybliżony.'});
    if(Number.isFinite(r.kcal)&&r.kcal<=0)messages.push({code:'goal',text:r.kcal===0?'Zapisane kalorie odpowiadają celowi.':'Zapisane kalorie przekraczają cel. Nie ma potrzeby kompensowania tego głodówką ani dodatkowym wysiłkiem.'});
    else if(Number.isFinite(r.kcal)&&Number.isFinite(r.protein)&&r.protein>0)messages.push({code:'protein',text:'Jeśli planujesz kolejny posiłek, możesz uwzględnić źródło białka. Pozostałe wartości są informacją, nie nakazem jedzenia.'});
    else if(Number.isFinite(r.kcal))messages.push({code:'remaining',text:'Możesz porównać posiłki z zapisanym bilansem. Uwzględnij apetyt i własne potrzeby.'});
    if(Number.isFinite(context.weightTrendKgPerWeek)&&Number.isFinite(context.weightGoalKg)&&Number.isFinite(context.latestTrendKg)){
      const direction=Math.sign(context.weightGoalKg-context.latestTrendKg);
      if(Math.abs(context.weightGoalKg-context.latestTrendKg)>0.5&&Math.abs(context.weightTrendKgPerWeek)>=0.1&&direction!==Math.sign(context.weightTrendKgPerWeek))
        messages.push({code:'trend',text:'Kierunek trendu masy różni się od kierunku celu. Sprawdź historię i ustawienia; nie zmieniamy celu automatycznie.'});
    }
    if(!Number.isFinite(context.estimatedTdee))messages.push({code:'tdee-unavailable',text:'Brak wiarygodnego TDEE z historii. Cele pozostają bez zmian.'});
    return messages;
  }
  // Candidate totals are for a reference portion, not per 100 g.
  function validCandidate(c){
    return !!c&&typeof c.id==='string'&&c.id.length>0&&c.id.length<=600&&
      ['recipe','favorite','recent','catalog'].includes(c.source)&&typeof c.name==='string'&&c.name.trim().length>0&&c.name.length<=220&&
      known(c.grams)&&c.grams>0&&c.grams<=100000&&c.nutrients&&keys.every(k=>c.nutrients[k]===null||known(c.nutrients[k]))&&
      Array.isArray(c.ingredients)&&c.ingredients.length<=100&&c.ingredients.every(i=>i&&typeof i.name==='string'&&i.name.trim()&&i.name.length<=100&&
        (i.id===null||typeof i.id==='string'&&i.id.length<=300))&&
      ['known','unknown'].includes(c.allergenStatus)&&Array.isArray(c.allergens)&&c.allergens.every(a=>allergens.includes(a))&&
      typeof c.signature==='string'&&c.signature.length>0&&c.signature.length<=100000;
  }
  function filterReason(candidate, options={}){
    const excluded=Array.isArray(options.excluded)?options.excluded.map(normalize).filter(Boolean):[];
    const excludedIds=Array.isArray(options.excludedIds)?options.excludedIds:[];
    const allergies=Array.isArray(options.allergies)?options.allergies:[];
    if(allergies.some(a=>!allergens.includes(a)))return 'invalid-allergy';
    if(allergies.length&&(candidate.allergenStatus!=='known'||candidate.allergens.some(a=>allergies.includes(a))))return 'allergy';
    if(excludedIds.length||excluded.length){
      if(!candidate.ingredients.length||candidate.ingredientsComplete!==true)return 'unknown-ingredients';
      if(candidate.ingredients.some(i=>excludedIds.includes(i.id)||excluded.some(x=>normalize(i.name).includes(x))))return 'excluded';
    }
    return null;
  }
  function assess(candidate,context,options={}){
    if(!validCandidate(candidate))return {eligible:false,reason:'invalid-candidate'};
    const scale=options.scale??1;
    if(!validPortion(scale)||candidate.grams*scale>100000)return {eligible:false,reason:'invalid-portion'};
    const reason=filterReason(candidate,options);
    if(reason)return {eligible:false,reason};
    const totals=Object.fromEntries(keys.map(k=>[k,candidate.nutrients[k]===null?null:candidate.nutrients[k]*scale]));
    const remaining=context?.remaining;
    const complete=keys.every(k=>known(totals[k]));
    const reliable=complete&&!candidate.estimated&&!(context?.quality?.estimatedEntries||context?.quality?.unverifiedRecipeEntries);
    let score=null;
    if(context&&!context.confirmed&&context.loggedItems>0&&known(remaining?.kcal)&&remaining.kcal>0&&complete&&
      keys.every(k=>Number.isFinite(remaining[k]))){
      // A reference meal targets part of the remaining budget; smaller is not always better.
      const kcalFit=1-Math.min(1,Math.abs(totals.kcal-remaining.kcal*0.65)/Math.max(remaining.kcal,1));
      const fit=k=>remaining[k]>0?Math.min(1,totals[k]/remaining[k]):0;
      const excess=Math.max(0,totals.kcal-remaining.kcal)/Math.max(remaining.kcal,1);
      const macroExcess=['carbs','fat'].reduce((sum,k)=>sum+Math.max(0,totals[k]-Math.max(0,remaining[k]))/Math.max(context.targets[k]||1,1),0);
      score=Math.round((50*kcalFit+30*fit('protein')+10*fit('carbs')+10*fit('fat')-30*excess-10*macroExcess-(reliable?0:15))*100)/100;
    }
    return {eligible:true,score,totals,grams:candidate.grams*scale,reliable,
      differenceKcal:Number.isFinite(remaining?.kcal)&&known(totals.kcal)?remaining.kcal-totals.kcal:null,
      proteinContribution:Number.isFinite(remaining?.protein)&&remaining.protein>0&&known(totals.protein)?Math.min(remaining.protein,totals.protein):null};
  }
  function rank(candidates,context,options={}){
    if(!Array.isArray(candidates)||!context||context.confirmed)return [];
    const results=[];
    for(const candidate of candidates){
      const assessment=assess(candidate,context,options);
      if(!assessment.eligible)continue;
      results.push({candidate,assessment});
    }
    const sorted=results.sort((a,b)=>(b.assessment.score??-Infinity)-(a.assessment.score??-Infinity)||
      Number(b.assessment.reliable)-Number(a.assessment.reliable)||Number(Boolean(b.candidate.favorite))-Number(Boolean(a.candidate.favorite))||
      a.candidate.id.localeCompare(b.candidate.id));
    const seen=new Set();
    return sorted.filter(({candidate})=>{if(seen.has(candidate.signature))return false;seen.add(candidate.signature);return true;});
  }
  globalThis.MojBilansNutritionAssistant=Object.freeze({version:1,keys,allergens,known,normalize,validPortion,validCandidate,advice,assess,rank});
})();
