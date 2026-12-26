// MINI and Porsche link to their original charts. The C5 includes the EFI checks and flash counts offline.
import {fold, t} from '../i18n.js';
import {fill, h, seg} from '../ui/widgets.js';
import {partLabel, words} from './catalogue.js';
import {button, linkRow} from './resources.js';

const normal = (s) => fold(s).replace(/[^a-z0-9]+/g, ' ').trim();
const ignore = new Set(['a', 'an', 'the', 'i', 'my', 'is', 'on', 'ma', 'mon', 'la', 'le', 'les', 'du', 'de', 'des', 'un', 'une', 'ne', 'pas', 'est', 'en', 'je', 'me', 'se', 's', 'l', 'd']);
const search = (text, tokens) => tokens.every((x) => normal(text).includes(x));
const external = (url) => ({href: url, target: '_blank', rel: 'noopener noreferrer'});

export function diagnostics(pack, go, selected) {
  const {groups, codes, symptoms, sources} = pack.diagnosis;
  let limit = 40, mode = 'all';
  const part = (id) => id && linkRow(partLabel(pack, id), t('Parts'), () => go('parts', id), {part: id});
  const job = (id) => {
    if (!id) return null;
    const entry = pack.jobs.find((x) => x.id === id);
    return entry && linkRow(words(entry.title), t('Jobs'), () => go('jobs', id), {job: id});
  };
  const source = (key) => {
    const ref = sources[key] ?? pack.diagnostics.find((x) => x.code === key);
    return h('a.g-source', external(ref.url), [ref.title ?? ref.code, ' ↗']);
  };
  if (pack.id === 'c5') return motorcycle(pack, go, selected, {part, job, source});
  const list = h('div.g-codes'), routes = h('div.g-symptoms');
  const status = h('p.g-hint', {role: 'status'});
  function showRoute(flow, back, selected = null) {
    const title = h('h3', {tabIndex: -1}, words(flow.title));
    fill(routes, button('‹ ' + t('Back to results'), back, 'g-back'), title,
      h('p', words(flow.question)),
      flow.answers.map((x) => button([h('span', words(x.title)), selected === x && ' ✓'], () => showRoute(flow, back, x),
        'g-row', {dataset: {answer: flow.id}, 'aria-pressed': String(selected === x)})),
      selected && [h('p.g-diagnosis', {role: 'status'}, words(selected.action)), part(selected.part), job(selected.job ?? flow.job)],
      h('h3', t('Sources')), flow.src.map(source));
    list.hidden = more.hidden = status.hidden = true;
    title.focus({preventScroll: true});
    (selected ? routes.querySelector('.g-diagnosis') : routes).scrollIntoView({block: 'start'});
  }
  const routeButton = (s) => linkRow(words(s.title), null, ({currentTarget}) => {
    // Restore the same expanded code and keyboard focus after a symptom detour.
    const results = [...routes.children], atEnd = more.hidden;
    showRoute(s, () => {
      fill(routes, results);
      list.hidden = status.hidden = false;
      more.hidden = atEnd;
      currentTarget.focus();
      currentTarget.scrollIntoView({block: 'nearest'});
    });
  }, {symptom: s.id});
  function record(entry, open) {
    const meta = codes[entry.code], group = groups[meta.group];
    const route = symptoms.find((x) => x.id === group.route);
    return h('details.g-dtc', {open, dataset: {code: entry.code}}, [
      h('summary.g-tutorial', [h('strong', entry.code), h('span', words(meta.title))]),
      h('p.g-diagnosis', words(group.advice)), route && routeButton(route),
      part(meta.part ?? group.part), job(group.job),
      h('a.g-source', external(entry.url), [t('Workshop chart'), ' · ', entry.code, ' ↗']),
    ]);
  }
  function update() {
    const query = normal(input.value);
    const compact = query.replaceAll(' ', '');
    const code = /^[pbcu]?[0-9]{1,4}$/.test(compact);
    const tokens = query.split(' ').filter((x) => x && !ignore.has(x));
    const terms = tokens.length || !query ? tokens : [query];
    const flows = mode === 'codes' || code ? [] : symptoms.filter((s) =>
      search([...s.title, s.keywords].join(' '), terms));
    const matches = mode === 'symptoms' ? [] : pack.diagnostics.filter((x) => {
      if (code) return codes[x.code].blink === compact || x.code.toLowerCase().includes(compact);
      const meta = codes[x.code], group = groups[meta.group];
      return search([...meta.title, (meta.part || group.part) && partLabel(pack, meta.part ?? group.part)].join(' '), terms);
    });
    fill(routes, flows.length > 0 && [h('h3', t('Symptoms')), flows.map(routeButton)]);
    fill(status, !flows.length && !matches.length ? t('No match. Check the code or try a shorter symptom.') :
      matches.length > 1 ? t('Showing {n} of {total} codes', {n: Math.min(limit, matches.length), total: matches.length}) : '');
    list.hidden = status.hidden = false;
    fill(list, matches.slice(0, limit).map((x) => record(x, matches.length === 1)));
    more.hidden = limit >= matches.length;
  }
  const input = h('input.g-search', {type: 'search', placeholder: t('Symptom or fault code'),
    'aria-label': t('Symptom or fault code'), oninput: () => { limit = 40; update(); }});
  const filters = seg({label: t('Diagnose'), value: mode, className: 'seg-wide', options: [
    {value: 'all', label: t('All')}, {value: 'symptoms', label: t('Symptoms')}, {value: 'codes', label: t('Codes')},
  ], onChange: (v) => { mode = v; limit = 40; update(); }});
  filters.classList.add('g-diag-filters');
  const more = h('button.btn', {type: 'button', onclick: () => { limit += 40; update(); }}, t('Show more'));
  if (selected && Object.hasOwn(codes, selected)) input.value = selected;
  update();
  const flow = symptoms.find((s) => s.id === selected);
  if (flow) showRoute(flow, update);
  return [h('h2', t('Diagnose')), input, filters, h('p.g-hint', t('Charts from {year}. Match the engine, gearbox and controller before using a code. The original charts open online.', {year: pack.referenceYear})), routes, status, list, more];
}

// Two digits on this ECU are long and short flash counts, never a substring of a P-code.
const fillers = new Set(['bike', 'motorcycle', 'moto', 'plus', 'will', 'not', 'does', 'do', 'it', 't', 'et', 'and', 'the', 'a', 'avec', 'sur', 'au']);
export function bikeMatches(pack, value) {
  const {symptoms, codes} = pack.diagnosis;
  const query = normal(value).replace(/^(?:dtc|code|mil) /, '');
  const flash = query.match(/^(\d) longs?(?: flashes| clignotements)? (?:and |et )?(\d) (?:shorts?|courts?)(?: flashes| clignotements)?$/);
  const compact = flash ? flash[1] + flash[2] : query.replaceAll(' ', '');
  const numeric = /^p?\d{1,4}$/.test(compact);
  const tokens = query.split(' ').filter((x) => x && !ignore.has(x) && !fillers.has(x));
  const terms = tokens.length || !query ? tokens : [query];
  const flows = numeric ? [] : symptoms.filter((flow) => search([flow.keywords, ...flow.title, ...flow.question,
    ...flow.answers.flatMap((a) => [...a.title, ...a.cause, ...pack.parts[a.part].name])].join(' '), terms));
  const matches = Object.keys(codes).filter((id) => {
    const row = codes[id];
    if (/^\d{1,2}$/.test(compact)) return row.blink.startsWith(compact);
    if (numeric) return id.toLowerCase().startsWith(compact) || id.slice(1).startsWith(compact) || id.slice(2) === compact;
    return search([...row.title, ...pack.parts[row.part].name, row.part.slice(3)].join(' '), terms);
  });
  return {flows, matches};
}

// Keep the checks in this session when the rider visits a job or inspects a part in 3D.
const dismissed = new Set(), solved = new Map();
const lastSearch = {query: '', mode: 'all'};
const urgencyWord = (level) => level === 'stop' ? t('Stop|urgency') : t('Soon');
const band = (level, message) => h('div.ws-band.ws-band--' + level, {role: level === 'stop' ? 'alert' : null},
  [h('span.ws-band-word', urgencyWord(level)), h('div', h('p', words(message)))]);

function motorcycle(pack, go, selected, {part, job, source}) {
  const {codes, groups, symptoms, reading, wear} = pack.diagnosis;
  const page = (...items) => [h('div.ws.g-bike-diagnosis', items)];
  const results = h('div.g-symptoms'), list = h('div.g-codes');
  const status = h('p.g-hint', {role: 'status'});
  const sources = (item) => [h('h3', t('Sources')), item.src.map(source)];
  const symptom = (flow) => linkRow(words(flow.title),
    h('span.ws-urg.ws-urg--' + flow.urgency, urgencyWord(flow.urgency)),
    () => go('diagnose', flow.id), {symptom: flow.id});
  const film = (id) => {
    const ref = pack.tutorials.find((x) => x.id === id);
    return linkRow(words(ref.title), t('Video'), () => go('tutorials', id), {tutorial: id});
  };
  function checks(id) {
    const item = pack.jobs.find((j) => j.id === id);
    const videos = item.tutorials.filter((key) => pack.tutorials.some((x) => x.id === key && x.kind === 'video'));
    return [job(id), videos.map(film)];
  }
  function record(code, open) {
    const row = codes[code], group = groups[row.group];
    const related = symptoms.filter((flow) => flow.answers.some((a) => a.codes?.includes(code)));
    return h('details.g-dtc', {open, dataset: {code}}, [
      h('summary.g-tutorial', [h('strong', code), h('span', words(row.title))]),
      band('stop', group.advice),
      h('h3', t('What it means')), h('p.g-diagnosis', words(row.meaning)),
      h('h3', t('How to check')), h('p', words(row.check)), part(row.part), checks(row.job),
      h('h3', t('Faults that mention this code')), related.map(symptom), sources(row),
    ]);
  }
  function detail(flow) {
    const cards = h('div');
    function draw(focus = false) {
      const winner = solved.get(flow), sorted = [...flow.answers];
      const rank = (a) => winner === a ? -1 : Number(dismissed.has(a));
      sorted.sort((a, b) => rank(a) - rank(b));
      fill(cards, sorted.map((a, index) => {
        const out = dismissed.has(a), found = winner === a;
        const mark = button(found ? t('Not it after all') : t('That was it'), () => {
          dismissed.delete(a);
          if (found) solved.delete(flow); else solved.set(flow, a);
          draw(true);
        }, 'btn', {'aria-pressed': String(found)});
        const skip = button(out ? t('Bring it back') : t('Not this'), () => {
          if (out) dismissed.delete(a); else dismissed.add(a);
          if (found) solved.delete(flow);
          draw(true);
        }, 'btn', {'aria-pressed': String(out)});
        return h('details.ws-cause', {open: index === 0 && !out, class: out ? 'is-out' : found ? 'is-it' : ''}, [
          h('summary', {dataset: {answer: flow.id}}, h('h4', [words(a.title), found && ' ✓'])),
          h('p', [h('strong', t('Possible')), ' · ', words(a.cause)]),
          h('p.g-diagnosis', {role: 'status'}, words(a.action)),
          h('div.ws-cause-actions', [mark, skip]), part(a.part), checks(a.job),
          a.codes && h('div.ws-chips', a.codes.map((code) => button(code, () => go('diagnose', code), 'ws-chip'))),
        ]);
      }));
      if (focus) cards.querySelector('summary').focus();
    }
    draw();
    return [button('‹ ' + t('Back to results'), () => go('diagnose'), 'g-back'), h('h2', words(flow.title)),
      band(flow.urgency, flow.risk), h('h3', words(flow.question)), cards, sources(flow)];
  }
  const flow = symptoms.find((s) => s.id === selected);
  if (flow) return page(fill(results, detail(flow)));
  const codePage = selected && Object.hasOwn(codes, selected);
  let mode = codePage ? 'all' : lastSearch.mode;
  const input = h('input.g-search', {type: 'search', placeholder: t('Symptom or fault code'),
    'aria-label': t('Symptom or fault code'), oninput: update,
    onkeydown: (event) => {
      if (event.isComposing) return;
      const first = results.querySelector('[data-symptom]') ?? list.querySelector('summary');
      if (event.key === 'ArrowDown') { event.preventDefault(); first?.focus(); }
      if (event.key === 'Enter' && first) {
        event.preventDefault();
        if (first.dataset.symptom) first.click();
        else { first.parentElement.open = true; first.focus(); }
      }
    }});
  const filters = seg({label: t('Diagnose'), className: 'seg-wide', value: mode, options: [
    {value: 'all', label: t('All')}, {value: 'symptoms', label: t('Symptoms')}, {value: 'codes', label: t('Codes')},
  ], onChange: (v) => { mode = v; update(); }});
  filters.classList.add('g-diag-filters');
  const guide = h('details.g-box', [h('summary', t('How to read the codes')), h('p.g-diagnosis', words(reading.text)),
    film('c5-video-mil'), sources(reading)]);
  const browse = h('div', [
    h('details.g-box', [h('summary', t('By part of the motorcycle')),
      symptoms.flatMap((s) => s.answers.map((a) => linkRow(partLabel(pack, a.part), words(s.title), () => go('diagnose', s.id))))]),
    h('details.g-box', [h('summary', t('Wear items')), wear.parts.map(part), sources(wear)]),
  ]);
  const stop = button(t('Stop now'), () => {
    mode = mode === 'stop' ? 'all' : 'stop';
    filters.set(mode);
    update();
  }, 'ws-chip');
  function update() {
    const found = bikeMatches(pack, input.value);
    const flows = mode === 'codes' ? [] : found.flows.filter((s) => mode !== 'stop' || s.urgency === 'stop');
    const matches = mode === 'all' || mode === 'codes' ? found.matches : [];
    if (!codePage) Object.assign(lastSearch, {query: input.value, mode});
    stop.hidden = mode !== 'stop' && (!!input.value || mode === 'codes');
    stop.setAttribute('aria-pressed', String(mode === 'stop'));
    guide.hidden = mode === 'symptoms' || mode === 'stop';
    browse.hidden = !!input.value || mode !== 'all';
    fill(status, !flows.length && !matches.length ? t('No match. Check the code or try a shorter symptom.') : '');
    fill(results, flows.length > 0 && [h('h3', t('Symptoms')), flows.map(symptom)]);
    fill(list, matches.length > 0 && [h('h3', t('Fault codes')), matches.map((id) => record(id, matches.length === 1))]);
  }
  input.value = codePage ? selected : lastSearch.query;
  update();
  return page(h('h2', t("What's wrong?")), input, filters, h('div.ws-chips', stop), guide, status, results, list, browse);
}
