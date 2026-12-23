import {dayOf, fmtDate, N, num, t, today} from '../i18n.js';
import {shareCard} from '../mobile.js';
import {dialog, h, fill, seg, toast} from '../ui/widgets.js';
import {words} from './catalogue.js';
import {serviceKey} from './routes.js';
import {dueFor, mileage, readVin, reference, serviceTasks, validDay} from './intervals.js';

const markets = {in: N('India'), us: N('United States'), ca: N('Canada|market'), uk: N('United Kingdom'), other: N('Other market')};
const vinErrors = {
  type: N('This VIN does not match the supported model. Check the vehicle and the selected workshop.'),
  market: N('The frame number year lookup covers the Indian market only.'),
  format: N('Enter all 17 characters. VINs do not use I, O or Q.'),
  digit: N('The US check digit or serial number does not match. Check the VIN and market.'),
  manual: N('For this MINI market, select the model year from the car’s paperwork.'),
  year: N('The encoded year falls outside this workshop. Check the market and model.'),
};
const stateNames = {todo: N('Unchecked'), ok: N('Checked'), flag: N('Follow up')};
const action = (label, onclick, opts = {}) => h('button.btn', {type: 'button', onclick, ...opts}, label);
const hint = (...content) => h('p.g-hint', content);
const field = (label, input) => h('label', [label, input]);
const numeric = (input) => input.value === '' ? null : Number(input.value);
const distance = (value, pack) => pack?.plan.distanceUnit === 'km' ? num(value) + ' km' : t('{n} miles', {n: num(value)});
const odometer = (pack) => pack.plan.distanceUnit === 'km' ? t('Odometer in kilometres') : t('Odometer in miles');
const object = (x) => x && typeof x === 'object' && !Array.isArray(x);

function source(pack, key) {
  const ref = reference(pack, key);
  return h('a.g-source', {href: ref.url, target: '_blank', rel: 'noopener noreferrer'}, ref.title + ' ↗');
}

function dateInput(value, disabled, oninput, max) {
  return h('input', {type: 'date', value: validDay(value) ? value : '', max, disabled, oninput});
}

function mileInput(value, disabled, oninput) {
  return h('input', {type: 'number', min: 0, max: Number.MAX_SAFE_INTEGER, step: 1, inputmode: 'numeric',
    value: mileage(value) ? String(value) : '', disabled, oninput});
}

function summary(due, pack) {
  const lines = [];
  if (due.noHistory) lines.push(t('Check first'));
  if (due.date) lines.push(t('Due by {date}', {date: fmtDate(dayOf(due.date))}));
  if (mileage(due.miles)) lines.push(t('Check at {miles}', {miles: distance(due.miles, pack)}));
  if (due.invalid) lines.push(t('Update the current mileage. It is below this service reading.'));
  if (due.remaining > 0) lines.push(t('{miles} left', {miles: distance(due.remaining, pack)}));
  if (due.remaining < 0) lines.push(t('{miles} past the checkpoint', {miles: distance(-due.remaining, pack)}));
  return [due.due && t('Due now'), ...lines].filter(Boolean).join(' · ');
}

function interval(task) {
  if (task.reason === 'scope' && !task.preview) return t('Use the interval in your own handbook.');
  if (!task.customInterval) return words(task.interval);
  const rule = task.rule;
  if (rule.indicator && rule.years === 1) return words(task.interval);
  if (rule.indicator) return t('Follow the service indicator.');
  if (rule.years) return rule.years === 1 ? t('Every year') : t('Every {n} years', {n: rule.years});
  return rule.first ? t('At {first}, then every {step}', {first: distance(rule.first), step: distance(rule.miles)})
    : t('Every {step}', {step: distance(rule.miles)});
}

// Only pass the selected model year on to the user-editable profile.
function vehicleFields(pack, data, disabled) {
  const spec = pack.plan.vin;
  const result = h('div', {role: 'status'});
  const vin = h('input', {type: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false',
    maxlength: 25, oninput: () => fill(result), disabled, onkeydown: (e) => {
      if (e.key !== 'Enter' || e.isComposing) return;
      e.preventDefault();
      lookup.click();
    }});
  const year = h('select', {name: 'year', disabled, onchange: () => fill(result)}, [
    h('option', {value: ''}, t('Unknown')), spec.years.map((y) => h('option', {value: String(y), selected: y === data.year}, String(y)))]);
  const market = h('select', {name: 'market', disabled, onchange: () => fill(result)}, [
    h('option', {value: ''}, t('Unknown')), Object.entries(markets).filter(([key]) =>
      pack.id === 'c5' ? ['in', 'other'].includes(key) : key !== 'in').map(([id, label]) =>
      h('option', {value: id, selected: id === data.market}, t(label)))]);
  const lookup = action(t('Check VIN'), () => {
    if (!market.value) { fill(result, hint(t('Choose the original market first.'))); return; }
    const v = readVin(pack, vin.value, market.value);
    if (v.error) { fill(result, hint(t(vinErrors[v.error]))); return; }
    year.value = String(v.year);
    const details = [t('Model year {year}', {year: v.year})];
    if (v.plant) details.push(v.plant);
    fill(result, h('strong', details.join(' · ')),
      spec.yearOnly ? hint(t('Only the year code was checked. Confirm the Classic 500 EFI model and rear drum brake on the motorcycle.'))
        : v.engine ? hint(t('The standard rear-drive coupé catalogue lists {code}. Confirm the fitted engine, body and drive.', {code: v.engine}))
        : hint(t('Confirm the Cooper hatch and fitted engine in the vehicle documents.')),
      source(pack, v.src), v.engine && source(pack, spec.engineSource), v.src !== 'vin' && source(pack, 'vin'));
    vin.value = '';
  }, {disabled, dataset: {vin: 'check'}});
  return {market, year, nodes: [field(t('Original market'), market), field(t('Model year'), year),
    h('details.g-wide', [h('summary', t('Read year from VIN')), hint(t('Checked on this device. The VIN is never saved or sent.')),
      field(t('Vehicle identification number'), vin), lookup, result])], read: () => ({market: market.value, year: numeric(year)})};
}

async function pdf(pack, title, rows) {
  try {
    await shareCard(h('article.ws-card', [h('h1', [pack.name, ' · ', title]), h('p', [pack.series, ' · ', fmtDate(dayOf(today()))]), rows]));
  } catch { toast(t('Could not share the job card.')); }
}

function identity(profile, pack) {
  return [profile.year, Object.hasOwn(markets, profile.market) && t(markets[profile.market]),
    mileage(profile.miles) && distance(profile.miles, pack)].filter(Boolean).join(' · ');
}

function schedule({pack, read, write, disabled, go, page}) {
  const initial = page.profile ?? read().profile ?? {};
  const fields = vehicleFields(pack, initial, disabled);
  const miles = mileInput(initial.miles, disabled);
  const annual = mileInput(initial.annual, disabled);
  const early = h('input', {type: 'checkbox', checked: !!initial.early, disabled});
  const earlyLabel = h('div.g-wide', [h('label.g-check', [early,
    t('My handbook matches the 1999 schedule with a 12,000-mile first service.')]), pack.id === '996' && source(pack, 'p-early')]);
  const annualLabel = field(t('Miles per year'), annual);
  function options() {
    earlyLabel.hidden = fields.market.value !== 'uk';
    annualLabel.hidden = !['us', 'ca'].includes(fields.market.value);
  }
  fields.market.addEventListener('change', options);
  options();
  const tasksRoot = h('div'), notices = h('div.g-reminders', {role: 'status'});
  const display = h('summary');
  const save = h('button.btn', {disabled, type: 'submit'}, t('Save profile'));
  const profileDraft = () => ({...fields.read(), miles: numeric(miles), annual: numeric(annual),
    early: !earlyLabel.hidden && early.checked});
  const profileBox = h('details.g-profile', {open: page.profileOpen}, [display, h('form.g-fields', {onsubmit: async (e) => {
    e.preventDefault();
    const profile = profileDraft();
    save.disabled = true;
    if (await write((prev) => ({...prev, profile}))) {
      profileBox.open = false;
      draw();
      toast(t('Saved'));
    }
    save.disabled = false;
  }}, [fields.nodes, field(odometer(pack), miles), pack.id === '996' && [annualLabel, earlyLabel], save])]);

  function draw() {
    const profile = read().profile ?? {};
    const tasks = serviceTasks(pack, profile);
    const projections = new Map();
    fill(display, t('Vehicle profile'), identity(profile, pack) && h('small', identity(profile, pack)));
    function refresh() {
      const due = [];
      for (const task of tasks) {
        const next = dueFor(task, read()[task.id], profile, today(), read());
        const {when, form} = projections.get(task.id);
        fill(when, summary(next, pack));
        when.hidden = next.unknown && !next.invalid;
        when.classList.toggle('is-due', next.due);
        if (next.due) due.push(action(words(task.title), () => {
          form.scrollIntoView({block: 'start'});
          form.querySelector('input')?.focus({preventScroll: true});
        }));
      }
      fill(notices, due.length > 0 && [h('h3', t('Due now')), due]);
    }
    function report() {
      return pdf(pack, t('Service record'), [h('p', identity(profile, pack)), tasks.map((task) => {
        const entry = read()[task.id] ?? {};
        const saved = [validDay(entry.date) && fmtDate(dayOf(entry.date)), mileage(entry.miles) && distance(entry.miles, pack)].filter(Boolean);
        return [h('h2', words(task.title)), h('p', saved.length ? saved.join(' · ') : t('No service recorded')),
          h('p', interval(task)), h('p', summary(dueFor(task, entry, profile, today(), read()), pack)),
          (task.rule || task.preview) && h('p', reference(pack, task.src).title)];
      })]);
    }
    const scope = tasks.some((task) => task.reason === 'scope');
    fill(tasksRoot, !profile.year || !profile.market ? [hint(t('Set the year and original market for automatic reminders.')), hint(words(pack.serviceScope))] :
      scope ? hint(t('Some intervals are missing for this vehicle. Add deadlines from its handbook below.')) : hint(words(pack.serviceScope)),
    hint(t('Mileage checkpoints follow the published schedule. Check the service history for work completed early.')),
    notices, action(t('Share service record'), report, {dataset: {report: 'service'}}),
    tasks.map((task) => {
      const saved = page.tasks.get(task.id) ?? read()[task.id] ?? {};
      const status = h('span', {role: 'status'});
      const when = h('p.g-due');
      const draft = () => ({date: date.value, miles: numeric(reading), by: by.value, at: numeric(at)});
      const changed = () => {
        fill(status);
        page.tasks.set(task.id, draft());
      };
      const date = dateInput(saved.date, disabled, changed, today());
      const reading = mileInput(saved.miles, disabled, changed);
      const by = dateInput(saved.by, disabled, changed);
      const at = mileInput(saved.at, disabled, changed);
      const submit = h('button.btn', {type: 'submit', disabled}, t('Save'));
      const edit = h('details.g-wide', {open: !!saved.by || mileage(saved.at)}, [
        h('summary', t('Handbook reminder')), hint(t('Add a date or a mileage limit. The earliest reminder applies.')),
        h('div.g-fields', [field(t('Due date'), by), field(t('Due at mileage'), at)])]);
      const form = h('form.g-service', {dataset: {task: task.id}, onsubmit: async (e) => {
        e.preventDefault();
        if (disabled || submit.disabled || !form.reportValidity()) return;
        const entry = draft();
        submit.disabled = true;
        if (await write((prev) => ({...prev, [task.id]: entry}))) {
          refresh();
          fill(status, t('Saved'));
        }
        submit.disabled = false;
      }}, [h('h3', words(task.title)), h('p', interval(task)), when,
        field(t('Last completed'), date), field(odometer(pack), reading), edit, submit, status,
        (task.rule || task.preview) && source(pack, task.src),
        (pack.plan.jobs[task.id] ?? []).map((id) => {
          const job = pack.jobs.find((j) => j.id === id);
          return action(words(job.title) + ' ›', () => go('jobs', id), {dataset: {job: id}});
        })]);
      projections.set(task.id, {when, form});
      return form;
    }), scope && h('details', [h('summary', t('Reference schedule')), hint(words(pack.serviceScope)), source(pack, 'service-book')]));
    refresh();
  }
  draw();
  page.captureProfile = () => {
    page.profileOpen = profileBox.open;
    page.profile = profileDraft();
  };
  return [profileBox, tasksRoot];
}

function inspection({pack, read, write, disabled, page}) {
  const current = page.inspection ?? read().inspection ?? {};
  const fields = vehicleFields(pack, current, disabled);
  const miles = mileInput(current.miles, disabled);
  const checks = pack.plan.inspection;
  const status = h('p', {role: 'status'});
  const notes = h('textarea', {rows: 3, maxlength: 1500, disabled});
  notes.value = current.notes ?? '';
  const selects = new Map();
  function progress() {
    const values = [...selects.values()].map((el) => el.value);
    fill(status, t('{count} of {total} reviewed · {flag} to follow up', {
      count: values.filter((x) => x !== 'todo').length, total: checks.length, flag: values.filter((x) => x === 'flag').length,
    }));
  }
  const details = checks.map((check) => {
    const input = h('select', {disabled, onchange: progress}, Object.entries(stateNames).map(([id, label]) =>
      h('option', {value: id, selected: current.items?.[check.id] === id}, t(label))));
    selects.set(check.id, input);
    return h('div.g-probe', [field(words(check.title), input), source(pack, check.src)]);
  });
  progress();
  const draft = () => ({...fields.read(), miles: numeric(miles), notes: notes.value,
    items: Object.fromEntries([...selects].map(([key, el]) => [key, el.value]))});
  page.captureInspection = () => { page.inspection = draft(); };
  function report() {
    const car = draft();
    return pdf(pack, t('Buying inspection'), [h('p', identity(car, pack)), h('p', status.textContent),
      h('ol', checks.map((check) => h('li', [h('b', t(stateNames[car.items[check.id]])), ' · ', words(check.title)]))),
      car.notes && h('p', car.notes), h('h2', t('Sources')),
      [...new Set(checks.map((check) => check.src))].map((key) => h('p', reference(pack, key).title))]);
  }
  const saved = h('p', {role: 'status'});
  const save = h('button.btn', {type: 'submit', disabled}, t('Save inspection'));
  const root = h('form.g-buying', {oninput: () => fill(saved), onsubmit: async (e) => {
    e.preventDefault();
    save.disabled = true;
    const edited = draft();
    edited.notes = edited.notes.trim();
    if (await write((prev) => ({...prev, inspection: edited}))) fill(saved, t('Saved'));
    save.disabled = false;
  }}, [hint(t('This report is separate from your own vehicle. Save it before leaving or starting another inspection.')),
    h('div.g-fields', [fields.nodes, field(odometer(pack), miles)]), status, details, field(t('Inspection notes'), notes),
    saved, save, action(t('Share inspection'), report, {dataset: {report: 'inspection'}}),
    action(t('New inspection'), () => {
      const d = dialog({title: t('Clear this inspection?'), body: [hint(t('This removes only the current buying report.')),
        action(t('Clear inspection'), async () => {
          if (await write((prev) => ({...prev, inspection: {}}))) {
            d.close();
            delete page.inspection;
            root.replaceWith(inspection({pack, read, write, disabled, page}));
          }
        })]});
    }, {disabled})]);
  return root;
}

export async function maintenance({pack, storage}, go) {
  const key = serviceKey(pack.id);
  let records = {}, disabled = false, pending = Promise.resolve();
  try {
    const saved = JSON.parse(await storage.getItem(key) ?? '{}');
    if (object(saved) && Object.values(saved).every(object)) records = saved;
    else disabled = true;
  } catch { disabled = true; }

  function write(update) {
    if (disabled) return Promise.resolve(false);
    // Merge each form with the last successful write, even if the previous save is still in flight.
    pending = pending.then(async () => {
      const next = update(records);
      try { await storage.setItem(key, JSON.stringify(next)); records = next; return true; }
      catch { toast(t('Progress could not be saved on this device.')); return false; }
    });
    return pending;
  }
  const current = () => records.profile ?? {};
  function scope() {
    const {year, market} = current();
    if (pack.id === 'c5' && market && !pack.plan.coverage.markets.includes(market)) {
      return t('This guide covers the Indian Classic 500 EFI with a rear drum brake. Check your local handbook before starting.');
    }
    if (!pack.plan.vin.years.includes(year) || year === pack.referenceYear) return '';
    return t('Your car is a {year} model. The workshop reference is for {edition}. Confirm the procedure and parts before starting.',
      {year, edition: pack.referenceYear});
  }
  function show(page) {
    // These drafts live only until navigation. Only an explicit save writes to Preferences.
    page.captureProfile?.();
    page.captureInspection?.();
    page.tasks ??= new Map();
    page.tab ??= 'plan';
    const ctx = {pack, read: () => records, write, disabled, go, page};
    const record = h('div', {hidden: page.tab !== 'plan'}, schedule(ctx));
    const report = h('div', {hidden: page.tab !== 'buy'}, inspection(ctx));
    const tabs = seg({label: t('Service'), className: 'seg-wide', value: page.tab,
      options: [{value: 'plan', label: t('Maintenance')}, {value: 'buy', label: t('Buying inspection')}],
      onChange: (v) => { page.tab = v; record.hidden = v !== 'plan'; report.hidden = v !== 'buy'; }});
    tabs.classList.add('g-planner');
    return [h('h2', t('Service record')), tabs,
    disabled && h('p', {role: 'status'}, t('Could not load service records. Reopen the app to edit them.')),
    record, report];
  }
  const due = () => serviceTasks(pack, current()).filter((task) => dueFor(task, records[task.id], current(), today(), records).due);
  return {show, scope, due};
}
