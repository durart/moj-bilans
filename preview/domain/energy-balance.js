(() => {
  'use strict';
  function validDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + 'T12:00:00Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }
  const validKcal = value => typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 20000;
  function validate(rows) {
    if (!Array.isArray(rows) || rows.length > 20000) throw Error('Nieprawidłowe dane spalania.');
    const dates = new Set();
    for (const row of rows) {
      if (!row || !validDate(row.date) || !validKcal(row.restingKcal) || row.restingKcal === 0 ||
          !validKcal(row.activeKcal) || row.source !== 'manual' || dates.has(row.date)) {
        throw Error('Nieprawidłowy lub powielony wpis spalania.');
      }
      dates.add(row.date);
    }
    return rows;
  }
  function upsert(rows, record) {
    validate(rows);
    validate([record]);
    return [...rows.filter(row => row.date !== record.date), {...record}].sort((a,b) => a.date.localeCompare(b.date));
  }
  function summarize(rows, intakeByDate, from, to) {
    validate(rows);
    if (!validDate(from) || !validDate(to) || from > to) throw Error('Nieprawidłowy zakres dat.');
    const selected = rows.filter(row => row.date >= from && row.date <= to);
    const days = selected.map(row => {
      const burned = row.restingKcal + row.activeKcal;
      const intake = Object.hasOwn(intakeByDate, row.date) ? intakeByDate[row.date] : null;
      const eaten = typeof intake === 'number' && Number.isFinite(intake) && intake >= 0 ? intake : null;
      return {...row, burned, eaten, balance: eaten === null ? null : eaten - burned};
    });
    const complete = days.filter(row => row.balance !== null);
    const average = (items, key) => items.length ? items.reduce((sum,row) => sum + row[key],0) / items.length : null;
    return {
      days, recordedDays: days.length, completeDays: complete.length,
      periodDays: Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1,
      averageResting: average(days,'restingKcal'), averageActive: average(days,'activeKcal'),
      averageBurned: average(complete,'burned'), averageEaten: average(complete,'eaten'),
      averageBalance: average(complete,'balance'),
      totalBalance: complete.length ? complete.reduce((sum,row) => sum + row.balance,0) : null
    };
  }
  // Confirmation is explicit and applies only to the recorded food entries for a date.
  function validateConfirmations(dates, entries) {
    if (!Array.isArray(dates) || dates.length > 20000 || new Set(dates).size !== dates.length) throw Error('Nieprawidłowe potwierdzenia dni.');
    const eligible = new Set(entries.filter(e => validDate(e.date) && e.nutrients?.kcal != null).map(e => e.date));
    const incomplete = new Set(entries.filter(e => e.nutrients?.kcal == null).map(e => e.date));
    if (dates.some(d => !validDate(d) || !eligible.has(d) || incomplete.has(d))) throw Error('Nieprawidłowe potwierdzenie dnia.');
    return dates;
  }
  function invalidateConfirmations(previous, draft) {
    if (!draft.dayConfirmations?.length) return;
    const dates = new Set(draft.dayConfirmations);
    const group = entries => {
      const byDate = new Map();
      for (const entry of entries) if (dates.has(entry.date)) {
        if (!byDate.has(entry.date)) byDate.set(entry.date, []);
        byDate.get(entry.date).push(JSON.stringify(entry));
      }
      return byDate;
    };
    const before = group(previous.entries), after = group(draft.entries);
    draft.dayConfirmations = draft.dayConfirmations.filter(d => JSON.stringify(before.get(d)) === JSON.stringify(after.get(d)));
  }
  function setConfirmation(dates, entries, date, confirmed, today) {
    if (!validDate(date) || (confirmed && date > today)) throw Error('Nie można potwierdzić przyszłego dnia.');
    const next = [...new Set([...(dates ?? []).filter(d => d !== date), ...(confirmed ? [date] : [])])].sort();
    return validateConfirmations(next, entries);
  }
  function report(rows, history, confirmations = [], today) {
    const confirmedDates = new Set(confirmations);
    const intake = Object.fromEntries(history.days.filter(d => d.kcalComplete && d.date <= today).map(d => [d.date, d.totals.kcal]));
    const confirmedIntake = Object.fromEntries(Object.entries(intake).filter(([date]) => confirmedDates.has(date)));
    const recorded = summarize(rows, intake, history.from, history.to);
    const confirmed = summarize(rows, confirmedIntake, history.from, history.to);
    const confirmedCount = Object.keys(confirmedIntake).length;
    const loggedCount = history.days.length;
    return {
      from: history.from, to: history.to, recorded, confirmed,
      coverage: {periodDays: recorded.periodDays, loggedCount, confirmedCount, recordedPairs: recorded.completeDays,
        confirmedPairs: confirmed.completeDays, unconfirmedCount: loggedCount-confirmedCount, missingIntake: recorded.periodDays - loggedCount,
        missingBurn: recorded.periodDays - recorded.recordedDays},
      days: recorded.days.map(d => ({...d, confirmed: Object.hasOwn(confirmedIntake,d.date)}))
    };
  }
  // A retrospective, deliberately conservative energy-equivalent heuristic, not a metabolic measurement.
  function estimateTdee(history, confirmations, normalizedWeights, today) {
    const unavailable = reason => ({value:null, low:null, high:null, reason, method:'historical-energy-equivalent-v1'});
    const dayMs=86400000;
    if (!validDate(today) || Date.parse(history.to)!==Date.parse(today)-dayMs ||
        history.rangeDays!==28 || Date.parse(history.to)-Date.parse(history.from)!==27*dayMs) return unavailable('period');
    const confirmed=new Set(confirmations ?? []);
    const days=history.days.filter(d=>d.kcalComplete && confirmed.has(d.date) && d.date>=history.from && d.date<=history.to);
    // A missing intake day is not an unbiased sample; do not impute it.
    if(days.length!==28 || new Set(days.map(d=>d.date)).size!==28 ||
       days.some(d=>!Number.isFinite(d.totals.kcal)||d.totals.kcal<=0)) return unavailable('intake');
    const weights=normalizedWeights.filter(w=>w.date>=history.from&&w.date<=history.to);
    const x=weights.map(w=>(Date.parse(w.date)-Date.parse(history.from))/dayMs);
    if(weights.length<8 || x[0]>3 || x.at(-1)<24 || x.at(-1)-x[0]<21 ||
      x.some((v,i)=>i>0&&v-x[i-1]>7)) return unavailable('weights');
    const mean=values=>values.reduce((sum,v)=>sum+v,0)/values.length;
    const kg=weights.map(w=>w.kg), mx=mean(x), my=mean(kg);
    const denominator=x.reduce((s,v)=>s+(v-mx)**2,0);
    const slope=x.reduce((s,v,i)=>s+(v-mx)*(kg[i]-my),0)/denominator;
    const residual=Math.sqrt(mean(x.map((v,i)=>(kg[i]-(my+slope*(v-mx)))**2)));
    if(!Number.isFinite(slope)||Math.abs(slope)*7>my*.01||residual>1) return unavailable('unstable');
    const intake=mean(days.map(d=>d.totals.kcal));
    const estimate=intake-7700*slope;
    // Sensitivity to tissue-energy assumption and noisy weight, not a confidence interval.
    const margin=Math.max(200, 2000*Math.abs(slope)+7700*residual/Math.max(21,x.at(-1)-x[0]));
    if(estimate-margin<1000 || estimate+margin>6500 || margin>600) return unavailable('uncertain');
    const rounded=Math.round(estimate/50)*50;
    return {value:rounded,low:Math.floor((estimate-margin)/50)*50,high:Math.ceil((estimate+margin)/50)*50,
      reason:null,method:'historical-energy-equivalent-v1',days:28,measurements:weights.length};
  }
  function nutritionContext(historyDay, goals, date, confirmed, trend, estimate, weightGoal) {
    const keys=['kcal','protein','carbs','fat'];
    const targets={}, consumed={}, remaining={}, complete={};
    for(const key of keys){
      const target=Number(goals?.[key]);
      targets[key]=Number.isFinite(target)&&target>0?target:null;
      complete[key]=historyDay ? historyDay.complete?.[key]===true : true;
      consumed[key]=complete[key]?(historyDay?.totals[key]??0):null;
      remaining[key]=targets[key]===null||consumed[key]===null?null:targets[key]-consumed[key];
    }
    return Object.freeze({version:1,date,loggedItems:historyDay?.items??0,confirmed:!!confirmed,
      targets:Object.freeze(targets),consumed:Object.freeze(consumed),remaining:Object.freeze(remaining),
      complete:Object.freeze(complete),weightTrendKgPerWeek:trend?.weeklyRate??null,
      weightGoalKg:Number.isFinite(weightGoal)?weightGoal:null, estimatedTdee:estimate?.value??null});
  }
  globalThis.MojBilansEnergy = Object.freeze({ validDate, validate, upsert, summarize, validateConfirmations, invalidateConfirmations, setConfirmation, report, estimateTdee, nutritionContext });
})();
