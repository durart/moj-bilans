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
    if (!validDate(date) || date > today) throw Error('Nie można potwierdzić przyszłego dnia.');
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
        confirmedPairs: confirmed.completeDays, missingIntake: recorded.periodDays - loggedCount,
        missingBurn: recorded.periodDays - recorded.recordedDays},
      days: recorded.days.map(d => ({...d, confirmed: Object.hasOwn(confirmedIntake,d.date)}))
    };
  }
  globalThis.MojBilansEnergy = Object.freeze({ validDate, validate, upsert, summarize, validateConfirmations, invalidateConfirmations, setConfirmation, report });
})();
