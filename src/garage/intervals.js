// Pure planning logic. Values and applicability are kept with their sources in garage-planning.json.
export const reference = (pack, id) => pack.plan.sources[id] ?? pack.sources[id];
export const mileage = (n) => Number.isSafeInteger(n) && n >= 0;
export const validDay = (s) => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) &&
  Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;

function anniversary(day, years) {
  const year = Number(day.slice(0, 4)) + years;
  const next = year + day.slice(4);
  // A service on leap day falls due on the last day of February in ordinary years.
  return validDay(next) ? next : year + '-02-28';
}

// Months on the C5 chart are calendar months. A month-end service may land in a shorter month.
function monthsAfter(day, count) {
  const date = new Date(day);
  const d = date.getUTCDate();
  date.setUTCMonth(date.getUTCMonth() + count, 1);
  const month = date.getUTCMonth();
  date.setUTCDate(d);
  if (date.getUTCMonth() !== month) date.setUTCDate(0);
  return date.toISOString().slice(0, 10);
}

function checkDigit(vin, rules) {
  const sum = [...vin].reduce((s, c, i) => s + (rules.letters[c] ?? Number(c)) * rules.weights[i], 0);
  return String(sum % 11 === 10 ? 'X' : sum % 11);
}

// Do not send, store, include in URLs, or return the VIN. Some non-US MINIs do not encode the year.
export function readVin({id, plan}, raw, market) {
  const v = raw.toUpperCase().replace(/[\s-]/g, '');
  const {vin: spec, vinRules: rules} = plan;
  if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(v)) return {error: 'format'};
  if (!v.startsWith(spec.prefix)) return {error: 'type'};
  if (spec.yearOnly && !plan.coverage.markets.includes(market)) return {error: 'market'};
  if (id === '996' && v.slice(6, 8) + v[11] !== spec.type) return {error: 'type'};
  if (market === 'us') {
    if (!/^\d{5}$/.test(v.slice(-5)) || checkDigit(v, rules) !== v[8]) return {error: 'digit'};
    if (id === 'r50' && v.slice(3, 7) !== spec.type) return {error: 'type'};
  } else if (id === 'r50') {
    return {error: 'manual'};
  }
  const year = rules.years[v[9]];
  if (!spec.years.includes(year) || (id === '996' && market === 'us' && year === 1998)) return {error: 'year'};
  const plant = v[10] === spec.plant && (!spec.documents || spec.documents[year]) ? spec.plantName : null;
  return {year, src: spec.documents?.[year] ?? spec.src, plant, engine: spec.cylinderCodes?.[year]};
}

// A Canadian or European car should never silently inherit the US maintenance booklet.
// Allow an explicit handbook reminder when the published rules don't cover its equipment.
export function serviceTasks(pack, profile = {}) {
  const {rules, coverage, early, otherYears} = pack.plan;
  const {year, market, annual} = profile;
  const applicable = coverage.markets.includes(market) && coverage.years.includes(year);
  const local = market === 'uk' && profile.early && year && early;
  const alternate = market === 'us' && otherYears?.[year];
  return Object.entries(rules).flatMap(([id, rule]) => {
    if ((rule.uk && market !== 'uk') || (year && (year < rule.since || year > rule.until))) return [];
    const task = pack.service.find((x) => x.id === id) ?? rule;
    const spec = applicable || rule.uk ? rule : local?.[id] || alternate?.[id];
    const low = spec?.low && (!mileage(annual) || annual >= coverage.lowMiles);
    return [{...task, id, preview: !year || !market, rule: low ? null : spec, reason: low ? 'annual' : !spec ? 'scope' : '',
      customInterval: !!spec && spec !== rule, src: spec?.src ?? rule.src}];
  });
}

export function dueFor(task, record = {}, profile = {}, now, records = {}) {
  const {rule} = task;
  const dates = [], distances = [];
  if (validDay(record.by)) dates.push(record.by);
  if (mileage(record.at)) distances.push(record.at);
  // A completed Carrera major service includes an oil and filter change.
  const major = task.id === 'low-mileage-oil' && records.major?.date;
  const day = validDay(major) && (!validDay(record.date) || major > record.date) ? major : record.date;
  if (rule?.years && validDay(day)) dates.push(anniversary(day, rule.years));
  // The saved odometer keys predate metric workshops. Each vehicle keeps its own
  // readings and uses one unit throughout, including manual reminders and PDFs.
  const noHistory = !!(rule?.miles || rule?.km) && !mileage(record.miles) && mileage(profile.miles);
  if (rule?.months && validDay(day)) dates.push(monthsAfter(day, rule.months));
  if (rule?.km && (noHistory || mileage(record.miles))) {
    // The running-in visit is additional. Subsequent milestones are multiples of
    // the published interval from zero, not from the running-in visit.
    const reading = noHistory ? profile.miles : record.miles;
    const next = noHistory ? Math.ceil(reading / rule.km) : Math.floor(reading / rule.km) + 1;
    distances.push(noHistory && reading <= rule.firstKm ? rule.firstKm : Math.max(1, next) * rule.km);
  } else if (noHistory) {
    const first = rule.first ?? rule.miles;
    const jump = Math.max(0, Math.ceil((profile.miles - first) / rule.miles));
    distances.push(first + jump * rule.miles);
  } else if (rule?.miles && mileage(record.miles)) {
    const first = rule.first ?? rule.miles;
    // Factory schedules have fixed milestones. Early work may cover an upcoming visit,
    // so label the next published milestone as a checkpoint, not a proof of missing work.
    const jump = Math.max(0, Math.floor((record.miles - first) / rule.miles) + 1);
    distances.push(first + jump * rule.miles);
  }
  const date = dates.sort()[0], miles = distances.length ? Math.min(...distances) : null;
  const invalid = mileage(profile.miles) && mileage(record.miles) && record.miles > profile.miles;
  const remaining = mileage(miles) && mileage(profile.miles) && !invalid ? miles - profile.miles : null;
  const due = !!(date && date <= now) || (remaining !== null && remaining <= 0);
  return {date, miles, remaining, due, invalid, noHistory, unknown: !date && miles === null};
}
