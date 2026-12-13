// Each code keeps its own workshop chart. Only the short description and triage are local.
import {fold, t} from '../i18n.js';
import {fill, h, seg} from '../ui/widgets.js';
import {partLabel, words} from './catalogue.js';
import {button, linkRow} from './resources.js';
import mini from '../../data/r50-diagnosis.json' with {type: 'json'};
import porsche from '../../data/996-diagnosis.json' with {type: 'json'};

export const diagnosisFor = (pack) => pack.id === '996' ? porsche : mini;
const normal = (s) => fold(s).replace(/[^a-z0-9]+/g, ' ').trim();
const ignore = new Set(['a', 'an', 'the', 'i', 'my', 'is', 'on', 'ma', 'mon', 'la', 'le', 'les', 'du', 'de', 'des', 'un', 'une', 'ne', 'pas', 'est', 'en', 'je', 'me', 'se', 's', 'l', 'd']);
const search = (text, tokens) => tokens.every((x) => normal(text).includes(x));
const external = (url) => ({href: url, target: '_blank', rel: 'noopener noreferrer'});

export function diagnostics(pack, go, selected) {
  const {groups, codes, symptoms, sources} = diagnosisFor(pack);
  let limit = 40, mode = 'all';
  const list = h('div.g-codes'), routes = h('div.g-symptoms');
  const status = h('p.g-hint', {role: 'status'});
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
      if (code) return x.code.toLowerCase().includes(compact);
      const meta = codes[x.code], group = groups[meta.group];
      return search([...meta.title, group.part && partLabel(pack, meta.part ?? group.part)].join(' '), terms);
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
