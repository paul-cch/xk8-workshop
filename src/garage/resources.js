import {N, t, fold, isFrench} from '../i18n.js';
import {shareCard} from '../mobile.js';
import {fill, h, seg, toast} from '../ui/widgets.js';
import {checkKey, edition, partLabel, words} from './catalogue.js';

const fields = {
  layout: N('Layout'), displacement: N('Displacement'), cylinders: N('Cylinders'), power: N('Power'),
  tyres: N('Example tyre size'), length: N('Length'), width: N('Width without mirrors'),
  height: N('Height'), wheelbase: N('Wheelbase'), track: N('Front track'),
};
const levels = {official: N('Manufacturer'), specialist: N('Specialist'), community: N('Community')};
const away = (href) => ({href, target: '_blank', rel: 'noopener noreferrer'});
const film = (item) => item.kind === 'video';
const heading = (title) => h('h2', title);
const hint = (body) => h('p.g-hint', body);
export const button = (label, onclick, cls = '', attrs = {}) => h('button', {type: 'button', class: cls, onclick, ...attrs}, label);
export const linkRow = (title, info, onClick, data) => button([h('span', title), info && h('small', info),
  h('span.g-chevron', {'aria-hidden': 'true'}, '›')], onClick, 'g-row', {dataset: data});

function valueFor({key, value}) {
  if (typeof value !== 'number') return words(value);
  if (key === 'power') return value + ' kW';
  if (key === 'displacement') return value.toLocaleString(isFrench() ? 'fr-FR' : 'en-GB') + ' cm³';
  if (key === 'cylinders') return String(value);
  return Math.round(value * 1000).toLocaleString(isFrench() ? 'fr-FR' : 'en-GB') + ' mm';
}

export async function resources(app, go) {
  const {pack, storage} = app;
  const {jobs, tutorials, specs} = pack;
  const label = (part) => partLabel(pack, part);
  const titleLine = () => [pack.name, pack.series, pack.years].join(' · ');
  const key = checkKey(pack.id);
  const checked = new Set();
  let canWrite = true;
  const stepId = (job, i) => job.id + '/' + i;
  try {
    const saved = JSON.parse(await storage.getItem(key) ?? '[]');
    if (!Array.isArray(saved)) canWrite = false;
    else {
      for (const job of jobs) job.steps.forEach((_, i) => {
        const id = stepId(job, i);
        if (saved.includes(id)) checked.add(id);
      });
    }
  } catch { canWrite = false; } // Never replace unread progress with an empty set.
  const progress = (job) => job.steps.filter((_, i) => checked.has(stepId(job, i))).length + ' / ' + job.steps.length;
  const source = (record) => {
    const ref = pack.sources[record.src];
    return h('a.g-source', away(ref.url), [t(levels[record.conf]), ' · ', ref.title, ' ↗']);
  };
  const jobRow = (job) => linkRow(words(job.title), progress(job), () => go('jobs', job.id), {job: job.id});
  const tutorial = (item) => h('a.g-tutorial', {...away(item.url), dataset: {kind: item.kind}}, [
    h('span.g-by', [(film(item) ? t('Video') : t('Guide')), ' · ', item.by]),
    h('strong', [words(item.title), ' ↗']), h('span', words(item.note)),
  ]);
  const refs = (job) => job.tutorials.map((id) => tutorials.find((x) => x.id === id));
  const online = () => hint(t('Videos and original guides open online. Check the year and equipment shown against your car.'));
  function card(job) {
    const ref = pack.sources[job.src];
    return h('article.ws-card', [
      h('h1', [pack.name, ' · ', words(job.title)]), h('p', [titleLine(), ' · ', edition(pack)]),
      h('h2', [t('Checklist'), ' · ', progress(job)]),
      h('ol', job.steps.map((step, i) => h('li', [(checked.has(stepId(job, i)) ? '[x] ' : '[  ] '), words(step)]))),
      h('h2', t('Sources')), h('p', [ref.title, ' · ', ref.url]),
      refs(job).filter((r) => r.url !== ref.url).map((r) => h('p', [words(r.title), ' · ', r.url])),
      h('h2', t('Before you start')), h('p', t(app.disclaimer)),
    ]);
  }
  function jobDetail(job) {
    const status = h('span.g-progress', {role: 'status'}, progress(job));
    return [button('‹ ' + t('Jobs'), () => go('jobs'), 'g-back'), heading(words(job.title)),
      !canWrite && h('p.g-hint', {role: 'status'}, t('Could not load progress. Reopen the app to edit this checklist.')),
      h('div.g-tools', [status, button(t('Share PDF'), async () => {
        try { await shareCard(card(job)); } catch { toast(t('Could not share the job card.')); }
      }, 'g-action', {dataset: {fk: 'pdf'}})]),
      h('ol', job.steps.map((step, i) => {
        const id = stepId(job, i);
        return h('li', h('label.g-step', [
          h('input', {type: 'checkbox', disabled: !canWrite, checked: checked.has(id), onchange: async (e) => {
            if (!canWrite) return;
            if (e.target.checked) checked.add(id); else checked.delete(id);
            status.textContent = progress(job);
            try { await storage.setItem(key, JSON.stringify([...checked])); }
            catch { toast(t('Progress could not be saved on this device.')); }
          }}), h('span', words(step)),
        ]));
      })),
      source(job), linkRow(label(job.part), t('Parts'), () => go('parts', job.part), {part: job.part}),
      h('h3', t('Tutorials')), online(), refs(job).map(tutorial)];
  }

  function tutorialList() {
    const results = h('div.g-results');
    const count = h('p.g-hint', {role: 'status'});
    let kind = 'all';
    function update() {
      const query = fold(input.value).trim();
      const manualLinks = pack.manuals.map((x) => ({...x, kind: 'manual', by: pack.manualPublisher,
        note: t('Archived {year} workshop reference. Confirm applicability before using the linked instructions.', {year: x.year})}));
      const all = [...tutorials, ...manualLinks];
      const list = all.filter((x) => (kind === 'all' || x.kind === kind) &&
        fold([words(x.title), label(x.part), x.by, words(x.note)].join(' ')).includes(query));
      fill(count, list.length ? String(list.length) : t('No matching tutorials'));
      fill(results, list.map(tutorial));
    }
    const input = h('input.g-search', {type: 'search', placeholder: t('Search tutorials'), 'aria-label': t('Search tutorials'), oninput: update});
    const filters = seg({label: t('Tutorials'), value: kind, className: 'seg-wide', options: [
      {value: 'all', label: t('All')}, {value: 'video', label: t('Videos')}, {value: 'guide', label: t('Guides')}, {value: 'manual', label: t('Workshop references')},
    ], onChange: (v) => { kind = v; update(); }});
    filters.classList.add('g-filters');
    update();
    return [heading(t('Tutorials')), input, filters, count, online(), results];
  }
  function partDetail(id) {
    const relatedJobs = jobs.filter((job) => job.part === id);
    const related = tutorials.filter((x) => x.part === id);
    const manuals = pack.manuals.filter((x) => x.part === id);
    return [button('‹ ' + t('Parts'), () => go('parts'), 'g-back'), heading(label(id)),
      relatedJobs.length > 0 && [h('h3', t('Jobs')), relatedJobs.map(jobRow)],
      related.length > 0 && [h('h3', t('Tutorials')), online(), related.map(tutorial)],
      manuals.length > 0 && [h('h3', t('Workshop references')), manuals.map((x) => h('a.g-tutorial', {...away(x.url)}, [h('strong', words(x.title)), h('span', t('Archived {year} workshop reference. Confirm applicability before using the linked instructions.', {year: x.year}))]))],
      !relatedJobs.length && !related.length && !manuals.length && [hint(t('This assembly has no dedicated guide yet.')),
        linkRow(t('Tutorials'), tutorials.length, () => go('tutorials'))]];
  }
  function specList() {
    return [heading(titleLine()), hint(edition(pack)),
      hint(pack.id === 'r50' ? t('Reference dimensions for the US 2004 hatch. Equipment and dimensions vary by year and market.')
        : t('Reference figures for the rear-wheel-drive Carrera. Check your market and options.')),
      h('dl', specs.map((s) => h('div.g-fact', [
        h('dt', t(fields[s.key])), h('dd', valueFor(s)), h('dd', source(s)),
      ])))];
  }
  return {partDetail, jobDetail, tutorialList, specList, jobRow};
}
