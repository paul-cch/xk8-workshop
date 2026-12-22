import {icon, stepFooter} from '../ui/jobs.js';
import {handsFree} from '../ui/handsfree.js';
import {filmLength, stepVideoLabel, videoUrlAt} from '../ui/tutorials.js';
import {reference} from './reference.js';
import {supplies} from './supplies.js';
import {N, t, fold, isFrench} from '../i18n.js';
import {shareCard} from '../mobile.js';
import {fill, h, seg, toast} from '../ui/widgets.js';
import {checkKey, edition, partLabel, words, parentPart, childrenFor, systemLabel} from './catalogue.js';

const fields = {
  layout: N('Layout'), displacement: N('Displacement'), cylinders: N('Cylinders'), power: N('Power'),
  tyres: N('Example tyre size'), length: N('Length'), width: N('Width without mirrors'),
  pressure: N('Tyre pressure, front / rear'), torque: N('Peak torque'), brakes: N('Brakes'), battery: N('Battery'),
  saddle: N('Saddle height'), clearance: N('Ground clearance'), links: N('Chain length'), chain: N('Drive chain'),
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

export async function resources(app, go, inspect, scope, playFilm) {
  const {pack, storage} = app;
  const bike = pack.id === 'c5';
  const {jobs, tutorials, specs} = pack;
  const label = (part) => partLabel(pack, part);
  const titleLine = () => [pack.name, pack.series, pack.years].join(' · ');
  const key = checkKey(pack.id);
  const checked = new Set();
  let canWrite = true;
  // The first IDs match the old zero-based keys, but stay attached to their step when it moves.
  const stepId = (job, i) => job.id + '/' + job.steps[i].id;
  try {
    const saved = JSON.parse(await storage.getItem(key) ?? '[]');
    if (!Array.isArray(saved) || !saved.every((id) => typeof id === 'string')) canWrite = false;
    else for (const id of saved) checked.add(id);
  } catch { canWrite = false; } // Never replace unread progress with an empty set.
  const progress = (job) => job.steps.filter((_, i) => checked.has(stepId(job, i))).length + ' / ' + job.steps.length;
  const source = (record) => {
    const ref = pack.sources[record.src];
    return h('a.g-source', away(ref.url), [record.conf && [t(levels[record.conf]), ' · '], ref.title, ' ↗']);
  };
  const shopping = await supplies(app);
  const referenceBook = reference(app, go, source, shopping);
  const jobRow = (job) => linkRow(words(job.title), progress(job), () => go('jobs', job.id), {job: job.id});
  const tutorial = (item) => h('a.g-tutorial', {...away(item.url), dataset: {kind: item.kind},
    onclick: film(item) && playFilm ? (e) => playFilm(e, item) : null}, [
    h('span.g-by', [(film(item) ? t('Video') : t('Guide')), ' · ',
      item.seconds ? t('{source}, {length}', {source: item.by, length: filmLength(item.seconds)}) : item.by]),
    h('strong', [film(item) && playFilm && '▶ ', words(item.title), !(film(item) && playFilm) && ' ↗']), h('span', words(item.note)),
  ]);
  const refs = (job) => job.tutorials.map((id) => tutorials.find((x) => x.id === id));
  function stepVideo({cues}, media) {
    if (!cues) return null;
    const clips = media.filter((r) => film(r) && Number.isInteger(cues[r.id]));
    const item = (isFrench() && clips.find((r) => r.lang === 'fr')) || clips[0];
    if (!item) return null;
    const at = cues[item.id];
    return h('div.tut-step', [
      h('a.tut-go', {...away(videoUrlAt(item.url, at)), dataset: {fk: 'watch-step'},
        onclick: playFilm && ((e) => playFilm(e, item, at))}, stepVideoLabel(item.by, at)),
      hint(words(item.note)),
    ]);
  }
  const online = () => hint(t('Videos and original guides open online. Check the year and equipment shown against your vehicle.'));
  function card(job) {
    const ref = pack.sources[job.src];
    return h('article.ws-card', [
      h('h1', [pack.name, ' · ', words(job.title)]), h('p', [titleLine(), ' · ', edition(pack)]),
      scope() && h('p', scope()), h('h2', [t('Checklist'), ' · ', progress(job)]),
      h('ol', job.steps.map((step, i) => h('li', [(checked.has(stepId(job, i)) ? '[x] ' : '[  ] '), words(step.text)]))),
      job.tools.length > 0 && [h('h2', t('Tools')), h('ul', job.tools.map((x) => h('li', words(x.text))))],
      h('h2', t('Sources')), jobSources(job).map((x) => {
        const item = pack.sources[x.src];
        return h('p', [item.title, ' · ', item.url]);
      }),
      refs(job).filter((r) => r.url !== ref.url).map((r) => h('p', [words(r.title), ' · ', r.url])),
      h('h2', t('Before you start')), h('p', t(app.disclaimer)),
    ]);
  }
  function checklist(job, i, status, tick = false) {
    const id = stepId(job, i);
    return h(tick ? 'label.g-step.ws-tick' : 'label.g-step', [
      h('input', {type: 'checkbox', 'aria-label': tick && t('Step done'), dataset: tick ? {fk: 'tick'} : {}, disabled: !canWrite, checked: checked.has(id), onchange: async (e) => {
        if (!canWrite) return;
        const box = e.target, done = box.checked;
        if (done) checked.add(id); else checked.delete(id);
        status.textContent = progress(job);
        try { await storage.setItem(key, JSON.stringify([...checked])); }
        catch {
          if (checked.has(id) === done) {
            if (done) checked.delete(id); else checked.add(id);
            box.checked = !done;
            status.textContent = progress(job);
          }
          toast(t('Progress could not be saved on this device.'));
        }
      }}), h('span', tick ? t('Done') : words(job.steps[i].text)),
    ]);
  }
  const jobSources = (job) => [job, ...(job.relatedSources ?? []).map((src) => ({src}))];
  const materials = (job) => job.tools.length > 0 && [h('h3', t('Tools')),
    h('ul.g-kit', job.tools.map((tool) => h('li', words(tool.text)))), shopping.tools(job)];
  const sendCard = async (job) => {
    try { await shareCard(card(job)); } catch { toast(t('Could not share the job card.')); }
  };
  function finish(job, status) {
    const last = job.steps.length - 1;
    const missing = job.steps.map((_, i) => i).filter((i) => !checked.has(stepId(job, i)));
    const related = jobs.filter((other) => other !== job && parentPart(other.part, pack) === parentPart(job.part, pack));
    return [button('‹ ' + words(job.title), () => go('jobs', job.id), 'g-back'),
      h('h2', t('Check it worked')), h('p.ws-steptext', words(job.steps[last].text)), jobSources(job).map(source),
      h('div.g-tools', [h('h3', t('Checklist')), status]),
      missing.map((i) => linkRow(words(job.steps[i].text), i + 1, () => go('jobs', job.id, true, i + 1))),
      h('div.g-actions', [
        button(t('Back'), () => go('jobs', job.id, true, last + 1), 'btn', {dataset: {fk: 'prev'}}),
        button(t('All jobs'), () => go('jobs'), 'g-primary', {dataset: {fk: 'finish'}})]),
      button(t('Share PDF'), () => sendCard(job), 'btn', {dataset: {fk: 'pdf'}}),
      related.length > 0 && [h('h3', t('Related jobs')), related.map(jobRow)]];
  }
  function guided(job, i, status, warnings) {
    const id = job.steps[i].part, step = checklist(job, i, status, bike), last = job.steps.length - 1;
    const media = refs(job);
    const clip = job.steps[i].tutorial;
    if (clip) media.sort((a, b) => Number(b.id === clip) - Number(a.id === clip));
    const show = (n) => go('jobs', job.id, true, n + 1);
    const say = () => words(job.steps[i].text);
    const voice = button(t('Hands-free'), () => handsFree.toggle(), 'btn', {'aria-pressed': String(handsFree.on)});
    const next = () => {
      if (i < last) show(i + 1);
      else if (bike) go('jobs', job.id, true, 'finish');
    };
    handsFree.use({
      back: () => { if (i) show(i - 1); },
      next, repeat: () => handsFree.say(say()),
      done: () => { const box = step.querySelector('input'); if (!box.checked) box.click(); },
      torque: () => handsFree.say(/\bNm\b/.test(say()) ? say() : t('Check the tightening sequence and source in Specs.')),
      changed: () => voice.setAttribute('aria-pressed', String(handsFree.on)),
    });
    handsFree.read([pack.id, job.id, i, isFrench()].join('/'), say());
    if (bike) {
      const labelStep = t('Step {n} of {total}', {n: i + 1, total: last + 1});
      const here = {aboutKind: 'step', about: job.title[0] + ' > ' + (i + 1) + ' > ' + id,
        label: t('{job}, step {n}', {job: words(job.title), n: i + 1})};
      voice.dataset.fk = 'handsfree';
      voice.classList.add('ws-handsfree');
      voice.prepend(icon('mic'));
      const body = h('div.ws-scroll', [
        h('div.ws-stephead', [
          h('button.ws-back.g-back', {onclick: () => go('jobs', job.id)}, [icon('left'), h('span', words(job.title))]),
          h('p.ws-stepcount', {'aria-live': 'polite'}, labelStep)]),
        warnings, h('h2.ws-steptitle', label(id)), h('p.ws-steptext', say()), stepVideo(job.steps[i], media),
        h('div.ws-actions', [inspect(id), voice, button(t('Look something up'), () => app.ui.openSearch(), 'btn'),
          button(t('Share PDF'), () => sendCard(job), 'btn', {dataset: {fk: 'pdf'}})]),
        linkRow(label(id), t('Parts'), () => go('parts', id), {part: id}),
        referenceBook.related(id), materials(job), jobSources(job).map(source),
        media.length > 0 && [h('h3', t('Tutorials')), online(), media.map(tutorial)],
        h('button.link.fb-here', {onclick: () => app.ui.feedback(here)}, t('Something wrong here?')),
      ]);
      return h('div.ws', [body, stepFooter({tick: step, first: !i, last: i === last, back: () => show(i - 1), next})]);
    }
    return [
      button('‹ ' + words(job.title), () => go('jobs', job.id), 'g-back'),
      h('div.g-tools', [h('strong', t('Step {n} of {total}', {n: i + 1, total: last + 1})), status]),
      step,
      h('div.g-actions', [button(t('Previous step'), () => show(i - 1), 'btn', {disabled: !i}),
        button(i === last ? t('Checklist') : t('Next step'), i === last ? () => go('jobs', job.id) : next,
          'g-primary', {dataset: {fk: 'next'}})]),
      h('div.g-actions', [voice, inspect(id)]),
      stepVideo(job.steps[i], media),
      linkRow(label(id), t('Parts'), () => go('parts', id), {part: id}),
      referenceBook.related(id), materials(job), jobSources(job).map(source),
      media.length > 0 && [h('h3', t('Tutorials')), online(), media.map(tutorial)],
    ];
  }
  function jobDetail(job, step, final, lastStep) {
    const status = h('span.g-progress', {role: 'status'}, progress(job));
    const readError = !canWrite && h('p.g-hint', {role: 'status'}, t('Could not load progress. Reopen the app to edit this checklist.'));
    const mismatch = scope() && hint(scope());
    if (final) return finish(job, status);
    if (step) {
      const warnings = [readError, mismatch];
      const guide = guided(job, step - 1, status, warnings);
      return bike ? guide : [warnings, guide];
    }
    const first = job.steps.findIndex((_, i) => !checked.has(stepId(job, i)));
    const at = bike && first !== -1 && job.steps[lastStep - 1] && !checked.has(stepId(job, lastStep - 1))
      ? lastStep : Math.max(first, 0) + 1;
    const start = bike && first === -1 ? t('Check it worked') : bike && (at > 1 || lastStep)
      ? t('Resume at step {n} of {total}', {n: at, total: job.steps.length}) : first > 0 ? t('Resume job') : t('Start the job');
    return [button('‹ ' + t('Jobs'), () => go('jobs'), 'g-back'), heading(words(job.title)), readError, mismatch,
      h('div.g-tools', [status, button(t('Share PDF'), () => sendCard(job), 'g-action', {dataset: {fk: 'pdf'}})]),
      button(start, () => go('jobs', job.id, true, bike && first === -1 ? 'finish' : at), 'g-primary', {dataset: {fk: 'start'}}),
      materials(job), h('ol.g-checks', job.steps.map((_, i) => h('li', [checklist(job, i, status),
        button(label(job.steps[i].part) + ' ›', () => go('jobs', job.id, true, i + 1), 'g-part-step')]))),
      jobSources(job).map(source), linkRow(label(job.part), t('Parts'), () => go('parts', job.part), {part: job.part}),
      refs(job).length > 0 && [h('h3', t('Tutorials')), online(), refs(job).map(tutorial)]];
  }

  function jobList() {
    const rows = h('div');
    const input = h('input.g-search', {type: 'search', placeholder: t('Search jobs'), 'aria-label': t('Search jobs'), oninput: update});
    function update() {
      const q = fold(input.value).trim();
      const hits = jobs.filter((j) => fold([words(j.title), label(j.part), ...j.steps.map((s) => label(s.part)), ...j.tools.map((tool) => words(tool.text))].join(' ')).includes(q));
      fill(rows, hits.length ? hits.map(jobRow) : hint(t('No matches')));
    }
    update();
    return [heading(t('Jobs')), input, hint(t(app.disclaimer)), rows];
  }
  function tutorialList(selected) {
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
    const hit = selected && [...tutorials, ...pack.manuals].find((x) => x.id === selected);
    if (hit) input.value = words(hit.title);
    update();
    return [heading(t('Tutorials')), input, filters, count, online(), results];
  }
  function partDetail(id) {
    const parent = parentPart(id, pack), children = childrenFor(pack, id);
    const relatedJobs = jobs.filter((job) => job.part === id || job.steps.some((step) => step.part === id) || parentPart(job.part, pack) === id);
    const related = tutorials.filter((x) => x.part === id || x.part === parent);
    const manuals = pack.manuals.filter((x) => x.part === id || x.part === parent);
    const codes = Object.entries(pack.diagnosis.codes).filter(([, entry]) => entry.part === id);
    const symptoms = pack.diagnosis.symptoms.filter((x) => x.answers.some((answer) => answer.part === id));
    const tasks = pack.service.filter((x) => x.part === id);
    const note = pack.parts?.[id]?.note;
    const mode = parent === 'c5-engine' ? 'engine' : ['c5-chain', 'c5-gearbox'].includes(parent) ? 'drive'
      : ['c5-front-wheel', 'c5-rear-wheel', 'c5-fork', 'c5-swingarm', 'c5-handlebar'].includes(parent) ? 'chassis' : null;
    const lift = inspect(id);
    const identity = bike ? [
      h('button.back.g-back', {onclick: () => go('parts')}, t('All parts')),
      h('div.part-head', {dataset: {peek: ''}}, [
        h('p.part-sys', systemLabel(pack, parent)), h('h2.part-title', label(id))]),
      note && h('p.part-lead.prose', {'aria-label': t('What it does')}, words(note.text)),
      lift && h('div.g-actions', [lift, mode && h('button.btn', {onclick: () => go('run', null, true, 0,
        {mode, running: mode !== 'chassis', gear: 1, cut: true})}, t('Show me how it works'))]),
      note && source(note),
    ] : [button('‹ ' + t('Parts'), () => go('parts'), 'g-back'), heading(label(id)),
      note && h('p.g-hint', [words(note.text), source(note)]), lift];
    return [identity,
      parent !== id && linkRow(systemLabel(pack, parent), t('Assembly'), () => go('parts', parent)),
      referenceBook.related(id),
      children.length > 0 && h('details.g-box', [h('summary', [t('Parts'), ' · ', children.length]),
        children.map((child) => linkRow(label(child), null, () => go('parts', child), {part: child}))]),
      relatedJobs.length > 0 && [h('h3', t('Jobs')), relatedJobs.map(jobRow)],
      tasks.length > 0 && [h('h3', t('Service')), tasks.map((x) => h('details.g-box', [
        h('summary', words(x.title)), h('p', words(x.interval)), source(x)]))],
      (codes.length > 0 || symptoms.length > 0) && [h('h3', t('Diagnose')),
        codes.map(([code, entry]) => linkRow(words(entry.title), code, () => go('diagnose', code))),
        symptoms.map((x) => linkRow(words(x.title), null, () => go('diagnose', x.id)))],
      related.length > 0 && [h('h3', t('Tutorials')), online(), related.map(tutorial)],
      manuals.length > 0 && [h('h3', t('Workshop references')), manuals.map((x) => h('a.g-tutorial', {...away(x.url)}, [h('strong', words(x.title)), h('span', t('Archived {year} workshop reference. Confirm applicability before using the linked instructions.', {year: x.year}))]))],
      !relatedJobs.length && !related.length && !manuals.length && hint(t('This assembly has no dedicated guide yet.'))];
  }
  function specList() {
    return [hint(pack.id === 'c5' ? edition(pack) : pack.id === 'r50' ? t('{year} US hatchback', {year: pack.referenceYear})
      : t('{year} rear-wheel-drive coupé', {year: pack.referenceYear})),
      h('dl', specs.map((s) => h('div.g-fact', [
        h('dt', pack.id === 'c5' && s.key === 'width' ? t('Width') : t(fields[s.key])), h('dd', valueFor(s)), h('dd', source(s)),
      ])))];
  }
  return {partDetail, jobDetail, tutorialList, jobList, source, progress,
    isDone: (job) => job.steps.every((_, i) => checked.has(stepId(job, i))),
    list: shopping.list, specList: (id) => referenceBook.catalogue(specList, id)};
}
