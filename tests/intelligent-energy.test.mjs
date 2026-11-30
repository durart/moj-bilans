import test from 'node:test';
import assert from 'node:assert/strict';
import '../domain/energy-balance.js';
import '../historia-statystyki.js';
import '../np-body-25.js';
import '../domain/diary-format.js';
import '../domain/diary-state.js';
import '../backup-validation.js';
const E=globalThis.MojBilansEnergy,H=globalThis.MojBilansHistory,B=globalThis.NPBody25,F=globalThis.MojBilansDiaryFormat,V=globalThis.MojBilansBackup;
const date='2026-11-29',today='2026-11-30';
const entry=(d=date,kcal=2300)=>({id:d,name:'Fixture',date:d,meal:'lunch',grams:100,nutrients:{kcal,protein:160,carbs:240,fat:75}});
const burn=(d=date,active=500)=>({date:d,restingKcal:2318,activeKcal:active,source:'manual'});
const days=Array.from({length:28},(_,i)=>new Date(Date.UTC(2026,10,2+i)).toISOString().slice(0,10));
const entries=days.map(d=>entry(d));
const history=H.historySummary(entries,days[0],days.at(-1));
const weights=days.filter((_,i)=>i%3===0).map((d,i)=>({date:d,kg:100-i*.15}));
const stable=weights.map(w=>({...w,kg:100}));
const fixture={entries:[entry()],custom:[],recent:[],dayConfirmations:[date]};
const cases=[
['confirm date',()=>assert.deepEqual(E.setConfirmation([],fixture.entries,date,true,today),[date])],
['unconfirm',()=>assert.deepEqual(E.setConfirmation([date],fixture.entries,date,false,today),[])],
['empty day rejected',()=>assert.throws(()=>E.setConfirmation([],[],date,true,today))],
['future day rejected',()=>assert.throws(()=>E.setConfirmation([],[entry('2026-12-01')],'2026-12-01',true,today))],
['duplicate confirmation rejected',()=>assert.throws(()=>E.validateConfirmations([date,date],fixture.entries))],
['bad calendar date rejected',()=>assert.throws(()=>E.validateConfirmations(['2026-02-30'],fixture.entries))],
['non-array rejected',()=>assert.throws(()=>E.validateConfirmations({},fixture.entries))],
['missing kcal rejected',()=>assert.throws(()=>E.validateConfirmations([date],[entry(date,null)]))],
['missing date rejected',()=>assert.throws(()=>E.validateConfirmations(['2026-11-28'],fixture.entries))],
['confirmation survives unrelated mutation',()=>{const draft=structuredClone(fixture);draft.water=[];E.invalidateConfirmations(fixture,draft);assert.deepEqual(draft.dayConfirmations,[date]);}],
['edit invalidates',()=>{const draft=structuredClone(fixture);draft.entries[0].grams=200;E.invalidateConfirmations(fixture,draft);assert.deepEqual(draft.dayConfirmations,[]);}],
['delete invalidates',()=>{const draft=structuredClone(fixture);draft.entries=[];E.invalidateConfirmations(fixture,draft);assert.deepEqual(draft.dayConfirmations,[]);}],
['copy to confirmed date invalidates',()=>{const draft=structuredClone(fixture);draft.entries.push({...entry(),id:'copy'});E.invalidateConfirmations(fixture,draft);assert.deepEqual(draft.dayConfirmations,[]);}],
['change other date preserves',()=>{const draft=structuredClone(fixture);draft.entries.push(entry('2026-11-28'));E.invalidateConfirmations(fixture,draft);assert.deepEqual(draft.dayConfirmations,[date]);}],
['legacy snapshot remains v6',()=>assert.equal(F.snapshot({entries:[]}).version,6)],
['new snapshot v7',()=>assert.equal(F.snapshot(fixture).version,7)],
['v7 round trip',()=>assert.deepEqual(V.validate(JSON.parse(V.serialize(F.snapshot(fixture)))).dayConfirmations,[date])],
['v6 with confirmations rejected',()=>assert.throws(()=>V.validate({...F.snapshot(fixture),version:6}))],
['state initialization preserves confirmations',()=>assert.deepEqual(globalThis.MojBilansDiaryState.initialize(fixture,{},()=>today,Number.isFinite).dayConfirmations,[date])],
['legacy initialization has no confirmations',()=>assert.equal(globalThis.MojBilansDiaryState.initialize({}, {},()=>today,Number.isFinite).dayConfirmations,undefined)],
['last full week Monday',()=>assert.deepEqual(H.periodRange('lastWeek',new Date(2026,10,30,12)),{from:'2026-11-23',to:'2026-11-29'})],
['last full week Sunday',()=>assert.deepEqual(H.periodRange('lastWeek',new Date(2026,10,29,12)),{from:'2026-11-16',to:'2026-11-22'})],
['year boundary week',()=>assert.deepEqual(H.periodRange('lastWeek',new Date(2027,0,4,12)),{from:'2026-12-28',to:'2027-01-03'})],
['DST range 7',()=>{const r=H.periodRange('7d',new Date(2026,2,31,12));assert.equal(H.dateCount(r.from,r.to),7);}],
['28 range',()=>{const r=H.periodRange('28d',new Date(2026,10,29,12));assert.equal(H.dateCount(r.from,r.to),28);}],
['90 range',()=>{const r=H.periodRange('90d',new Date(2026,10,29,12));assert.equal(H.dateCount(r.from,r.to),90);}],
['legacy 30 range',()=>{const r=H.periodRange('30d',new Date(2026,10,29,12));assert.equal(H.dateCount(r.from,r.to),30);}],
['recorded but unconfirmed pair',()=>{const r=E.report([burn()],history,[],today);assert.equal(r.recorded.totalBalance,-518);assert.equal(r.confirmed.totalBalance,null);}],
['confirmed pair',()=>{const r=E.report([burn()],history,[date],today);assert.equal(r.confirmed.totalBalance,-518);assert.equal(r.coverage.confirmedPairs,1);}],
['missing expenditure',()=>{const r=E.report([],history,days,today);assert.equal(r.coverage.missingBurn,28);assert.equal(r.confirmed.totalBalance,null);}],
['missing intake',()=>{const r=E.report([burn()],H.historySummary([],date,date),[],today);assert.equal(r.coverage.missingIntake,1);assert.equal(r.recorded.totalBalance,null);}],
['zero active valid',()=>assert.equal(E.report([burn(date,0)],history,[date],today).confirmed.totalBalance,-18)],
['surplus',()=>assert.equal(E.report([burn()],H.historySummary([entry(date,3000)],date,date),[date],today).confirmed.totalBalance,182)],
['all paired sum',()=>assert.equal(E.report(days.map(d=>burn(d)),history,days,today).confirmed.totalBalance,-518*28)],
['paired denominator',()=>{const r=E.report([burn()],history,days,today);assert.equal(r.confirmed.averageEaten,2300);assert.equal(r.coverage.confirmedCount,28);assert.equal(r.coverage.confirmedPairs,1);}],
['future intake excluded',()=>assert.equal(E.report([burn('2026-12-01')],H.historySummary([entry('2026-12-01')],'2026-12-01','2026-12-01'),['2026-12-01'],today).confirmed.totalBalance,null)],
['no weights',()=>assert.equal(B.periodProgress([],days[0],date,90).delta,null)],
['one weight',()=>assert.equal(B.periodProgress(weights.slice(0,1),days[0],date,90).delta,null)],
['short span',()=>assert.equal(B.periodProgress(weights.slice(0,3),days[0],date,90).delta,null)],
['existing EMA reused',()=>assert.equal(B.periodProgress(weights,days[0],date,90).last.trend,B.smoothing(weights).at(-1).trend)],
['negative weight direction',()=>assert.ok(B.periodProgress(weights,days[0],date,90).weeklyRate<0)],
['positive weight direction',()=>assert.ok(B.periodProgress(weights.map((w,i)=>({...w,kg:90+i})),days[0],date,100).weeklyRate>0)],
['stable weight direction',()=>assert.equal(B.periodProgress(stable,days[0],date,100).weeklyRate,0)],
['no future weight',()=>assert.equal(B.periodProgress([...weights,{date:'2026-12-01',kg:200}],days[0],date,90).last.date,date)],
['duplicate date normalization',()=>assert.equal(B.periodProgress([...weights,weights[0]],days[0],date,90).count,weights.length)],
['TDEE full data stable',()=>assert.equal(E.estimateTdee(history,days,stable,today).value,2300)],
['TDEE losing weight',()=>assert.ok(E.estimateTdee(history,days,weights,today).value>2300)],
['TDEE gaining weight',()=>assert.ok(E.estimateTdee(history,days,weights.map((w,i)=>({...w,kg:100+i*.15})),today).value<2300)],
['TDEE missing confirmation',()=>assert.equal(E.estimateTdee(history,days.slice(1),weights,today).value,null)],
['TDEE only 24 confirmed',()=>assert.equal(E.estimateTdee(history,days.slice(4),weights,today).reason,'intake')],
['TDEE missing weights',()=>assert.equal(E.estimateTdee(history,days,weights.slice(0,7),today).reason,'weights')],
['TDEE clustered weights',()=>assert.equal(E.estimateTdee(history,days,days.slice(0,8).map(d=>({date:d,kg:100})),today).reason,'weights')],
['TDEE rapid change rejected',()=>assert.equal(E.estimateTdee(history,days,weights.map((w,i)=>({...w,kg:100+i*2})),today).reason,'unstable')],
['TDEE noisy data rejected',()=>assert.equal(E.estimateTdee(history,days,weights.map((w,i)=>({...w,kg:100+(i%2?4:-4)})),today).reason,'unstable')],
['TDEE wrong period',()=>assert.equal(E.estimateTdee(history,days,weights,'2026-12-01').reason,'period')],
['TDEE range contains value',()=>{const r=E.estimateTdee(history,days,weights,today);assert.ok(r.low<=r.value&&r.high>=r.value);}],
['TDEE no goal mutation',()=>{const original=JSON.stringify(history);E.estimateTdee(history,days,weights,today);assert.equal(JSON.stringify(history),original);}],
['context remaining signed',()=>assert.equal(E.nutritionContext(history.days[0],{kcal:2200},date,true,null,null).remaining.kcal,-100)],
['context missing macro not zero',()=>{const h=H.historySummary([{...entry(),nutrients:{kcal:100,protein:null,carbs:5,fat:2}}],date,date);assert.equal(E.nutritionContext(h.days[0],{protein:160},date,false,null,null).remaining.protein,null);}],
['context empty diary is recorded zero',()=>assert.equal(E.nutritionContext(undefined,{kcal:2300},date,false,null,null).consumed.kcal,0)],
['context empty diary not confirmed',()=>assert.equal(E.nutritionContext(undefined,{kcal:2300},date,false,null,null).confirmed,false)],
['context missing target',()=>assert.equal(E.nutritionContext(undefined,{},date,false,null,null).remaining.kcal,null)],
['context frozen',()=>assert.ok(Object.isFrozen(E.nutritionContext(undefined,{kcal:2300},date,false,null,null).remaining))],
['context no hard-coded goals',()=>assert.equal(E.nutritionContext(undefined,{kcal:1800},date,false,null,null).remaining.kcal,1800)]
];
for(const [name,fn] of cases)test(name,fn);
