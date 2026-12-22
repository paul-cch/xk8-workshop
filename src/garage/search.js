// One local index for the selected car. No typed text is saved or sent to a search service.
import {fold, t} from '../i18n.js';
import {dialog, fill, h} from '../ui/widgets.js';
import {partsFor, partLabel, partQuery, words} from './catalogue.js';
import {linkRow} from './resources.js';
import {bikeMatches} from './diagnosis.js';

export function searchWorkshop(pack, go) {
  const entries = [];
  const index = (kind, name, open, more = '', code = '', diagnostic = '') =>
    entries.push({kind, name, open, diagnostic, search: fold(name + ' ' + more), key: partQuery(code)});
  for (const id of partsFor(pack)) index(t('Parts'), partLabel(pack, id), () => go('parts', id));
  for (const j of pack.jobs) index(t('Jobs'), words(j.title), () => go('jobs', j.id), j.tools.map((tool) => words(tool.text)).join(' '));
  const {codes, symptoms} = pack.diagnosis;
  for (const x of symptoms) index(t('Symptoms'), words(x.title), () => go('diagnose', x.id), x.keywords, '', x.id);
  for (const [code, row] of Object.entries(codes)) {
    index(t('Diagnose'), code + ' · ' + words(row.title), () => go('diagnose', code), row.blink ?? '', code, code);
  }
  const labels = {torques: t('Tightening torques'), fluids: t('Fluids'), numbers: t('Part numbers')};
  for (const [key, title] of Object.entries(labels)) for (const x of pack[key]) {
    index(title, words(x.title) + ' · ' + words(x.value), () => go('specs', x.id), '', key === 'numbers' ? words(x.value) : '');
  }
  for (const x of [...pack.tutorials, ...pack.manuals]) {
    index(t('Tutorials'), words(x.title), () => go('tutorials', x.id), x.by || '');
  }
  const title = t('Search this vehicle');
  const results = h('div.g-hits');
  const field = h('input.g-search', {type: 'search', 'aria-label': title, oninput: search,
    placeholder: t('Jobs, parts, codes and specifications')});
  const modal = dialog({title: title + ' · ' + pack.series, className: 'g-find', body: [field, results]});
  function search() {
    const q = fold(field.value).trim();
    if (!q) return fill(results);
    const term = partQuery(q), tokens = q.split(/\s+/);
    const bike = pack.id === 'c5' && bikeMatches(pack, q);
    const diagnostic = bike && new Set([...bike.flows.map((s) => s.id), ...bike.matches]);
    const score = (e) => diagnostic && diagnostic.has(e.diagnostic) ? 4 : e.key && e.key === term ? 3 : e.search.startsWith(q) ? 2 : 1;
    const matches = entries.filter((e) => diagnostic && e.diagnostic ? diagnostic.has(e.diagnostic) :
      (term && e.key.includes(term)) || tokens.every((s) => e.search.includes(s)));
    matches.sort((a, b) => score(b) - score(a));
    let end = 0;
    const show = () => {
      end += 30;
      fill(results, !matches.length && h('p', {role: 'status'}, t('No matches')),
        matches.slice(0, end).map((e) => linkRow(e.name, e.kind, () => { modal.close(); e.open(); })),
        end < matches.length && h('button.btn', {type: 'button', onclick: show}, t('Show more')));
    };
    show();
  }
  field.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    if (e.key === 'Enter') results.querySelector('button')?.click();
    if (e.key === 'ArrowDown') results.querySelector('button')?.focus();
  });
  field.focus();
}
