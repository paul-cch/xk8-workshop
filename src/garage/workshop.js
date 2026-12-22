import {N, STAGE_LABEL, pct, fold, t} from '../i18n.js';
import {converted} from './reference.js';
import {angles, classicTools} from './classic.js';
import {shareCard} from '../mobile.js';
import {icon} from '../ui/jobs.js';
import {videoDock} from '../ui/tutorials.js';
import {maintenance} from './maintenance.js';
import {cameraMenu, createFrame, createSheet, TITLES} from '../ui/frame.js';
import {searchWorkshop} from './search.js';
import {diagnostics} from './diagnosis.js';
import {runPanel} from './run.js';
import {handsFree} from '../ui/handsfree.js';
import {APP_NAME} from '../brand.js';
import {mount as feedback} from '../ui/feedback.js';
import {firstNotice} from '../ui/pages.js';
import {dialog, fill, h, range, seg, toggle, toast} from '../ui/widgets.js';
import {garagePath} from './routes.js';
import {edition, groupsFor, partsFor, partLabel, systemLabel, parentPart, partQuery, vehicleSpec, words} from './catalogue.js';
import {chooser} from './chooser.js';
import {button, linkRow, resources} from './resources.js';
import {createViewer} from './viewer.js';

const tabs = {parts: N('Parts'), run: N('Run it'), jobs: N('Jobs|garage tab'), diagnose: N('Diagnose'),
  tutorials: N('Tutorials'), specs: N('Specs'), service: N('Service'), list: N('List')};
const sections = {explore: ['parts', 'specs'], run: ['run'], jobs: ['jobs', 'tutorials'], diagnose: ['diagnose'], plan: ['service', 'list']};
const views = {hero: N('Whole car'), side: N('Side'), front: N('Front'), rear: N('Rear'), top: N('Top'), under: N('Under')};
const notice = N('Independent owner guide. The 3D model is illustrative. Check the manufacturer’s instructions for your exact vehicle before working on it. Stop if a task is unsafe or unfamiliar.');

export async function mountGarage(app) {
  const {pack, store} = app;
  const bike = pack.id === 'c5';
  let classic, resume, lookup, started = false, isolate;
  const resumeKey = 'xk8-workshop-resume-' + pack.id;
  if (bike) {
    try {
      const saved = await app.storage.getItem(resumeKey);
      started = !!saved;
      resume = JSON.parse(saved);
    } catch { /* A damaged bookmark never prevents opening the workshop. */ }
  }
  const groups = groupsFor(pack), partIds = partsFor(pack);
  const root = document.getElementById('ui');
  const stage = document.getElementById('stage');
  app.ui.openCar = choose;
  app.ui.openSearch = () => searchWorkshop(pack, go);
  const frame = createFrame(app, (mode) => go(sections[mode][0]), () => go('parts'));
  const {top, modes, modeBtn, menuBtn, carBtn, dock, dockBody, dockTitle, grip, wide} = frame;
  const panel = h('section.panel.g-scroll', {tabIndex: -1});
  dockBody.append(panel);
  const viewBar = h('div.views', {role: 'group'});
  const openViews = cameraMenu(viewBar);
  const expand = button(h('span', {'aria-hidden': 'true'}), () => {
    dock.hidden = !dock.hidden;
    layout();
  }, 'g-expand');
  const strip = button(null, () => sheet.to(sheet.snap === 'peek' ? 'half' : 'peek'), 'strip-btn');
  root.classList.add('g-frame');
  root.classList.toggle('classic', bike);
  root.append(top, dock, viewBar, expand, strip);
  const sheet = createSheet(dock, grip, dockBody, {onSnap: report});
  for (const [mode, [first]] of Object.entries(sections)) modeBtn[mode].dataset.tab = first;
  let viewer = null, cut = false, amount = 0, camera = 'hero';
  const layers = new Map();
  function layerControls() {
    if (!viewer || !pack.parts) return null;
    return h('details.g-box.g-layers', [h('summary', t('Assembly visibility')),
      partIds.filter((id) => parentPart(id, pack) === id).map((id) => {
        const name = systemLabel(pack, id);
        return [h('h3', name), seg({label: t('{system}: show, fade or hide', {system: name}),
          className: 'seg-wide', value: layers.get(id) ?? 'show',
          options: [{value: 'show', label: t('Show')}, {value: 'ghost', label: t('Fade')}, {value: 'hide', label: t('Hide')}],
          onChange: (mode) => {
            if (mode === 'show') layers.delete(id); else layers.set(id, mode);
            viewer.layers(layers);
            panel.querySelector('.ex-presets .seg')?.set(layers.size ? '' : 'all');
          }})];
      })]);
  }
  let tab = 'parts', item = null, step = 0;
  let page = {};
  const base = '#/garage/' + pack.id + '/';
  const path = () => base + tab + (item ? '/' + item : '') + (step ? '/' + step : page.finish ? '/finish' : '');
  app.ui.path = path;
  app.disclaimer = notice;
  let player;
  function closeFilm() {
    if (!player) return;
    player.remove();
    player = null;
    classic.film(false);
    top.inert = stage.inert = viewBar.inert = false;
    layout();
    if (!wide.matches) sheet.to(entryHeight());
  }
  function playFilm(event, film, at = 0) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (navigator.onLine === false) return toast(t('Videos need a connection. The written steps still work.'));
    closeFilm();
    const from = event.currentTarget;
    const {dock, close, seek} = videoDock(film.url, words(film.title), () => {
      closeFilm();
      (from.isConnected ? from : panel).focus({preventScroll: true});
    }, at);
    player = dock;
    player.follow = (step) => seek(step?.cues?.[film.id]);
    top.inert = stage.inert = viewBar.inert = true;
    dock.classList.add('tut-over');
    root.append(dock);
    classic.film(true);
    layout();
    if (!wide.matches) sheet.to('full');
    if (from.matches(':focus-visible')) close.focus({preventScroll: true});
  }
  function inspect(id) {
    if (!viewer) return null;
    function focus() {
      viewer.select(id, page.lifted, page.isolated);
      camera = 'focus';
      markCamera();
    }
    const label = () => page.lifted ? t('Return part') : t('Separate part');
    const btn = button(label(), () => {
      page.lifted = !page.lifted;
      focus();
      btn.setAttribute('aria-pressed', String(page.lifted));
      fill(btn, label());
    }, 'btn', {'aria-pressed': String(!!page.lifted), dataset: {lift: id}});
    if (pack.id !== 'c5' || tab !== 'parts') return btn;
    isolate = button(t('Just this part'), () => {
      page.isolated = !page.isolated;
      isolate.setAttribute('aria-pressed', String(page.isolated));
      focus();
    }, 'btn', {'aria-pressed': String(!!page.isolated), dataset: {isolate: id}});
    return btn;
  }
  async function partCard(id) {
    const note = pack.parts[id].note;
    const rows = [...pack.numbers, ...pack.torques, ...pack.fluids].filter((r) => r.part === id);
    const value = (r) => pack.torques.includes(r) ? converted(words(r.value), store.get().units) : words(r.value);
    const card = h('article.ws-card', [h('h1', partLabel(pack, id)), h('p', [pack.name, ' · ', pack.years, ' · ', edition(pack)]),
      service.scope() && h('p', service.scope()), note && [h('p', words(note.text)), h('p', pack.sources[note.src].title)],
      rows.map((row) => [h('h2', words(row.title)), h('strong', value(row)), row.note && h('p', words(row.note)),
        h('p', pack.sources[row.src].title)]), h('p', t(notice))]);
    try { await shareCard(card); } catch { toast(t('The PDF could not be shared.')); }
  }
  const service = await maintenance(app, go);
  const content = await resources(app, go, inspect, service.scope, bike ? playFilm : null);
  const deviceDark = matchMedia('(prefers-color-scheme: dark)');
  function theme() {
    const s = store.get();
    const dark = s.theme === 'dark' || (s.theme === 'auto' && deviceDark.matches);
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.classList.toggle('garage', s.garage);
    viewer?.setDark(dark && !s.garage);
  }
  function choose() {
    dialog({title: t('Your vehicle'), className: 'g-switch', body: [chooser(app), h('p.g-hint',
      t('Each vehicle keeps its own progress, shopping list and service records.'))]});
  }
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && player && !document.querySelector('dialog[open]')) player.querySelector('.tut-close').click();
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) {
      e.preventDefault();
      app.ui.openSearch();
    }
  });
  function report() {
    document.documentElement.classList.toggle('has-intro', !!classic?.welcome && sheet.snap === 'peek' && !wide.matches);
    const see = bike ? t('See the bike') : t('See the car');
    strip.textContent = sheet.snap === 'peek' ? t('Back to the text') : see;
    if (!viewer) return;
    if (step) dockTitle.textContent = !wide.matches && sheet.snap === 'full' && store.get().garage ? see : t(TITLES.jobs);
    const stacked = document.documentElement.classList.contains('layout-stacked');
    const side = wide.matches && !stacked && !dock.hidden;
    const under = dock.hidden ? 0 : wide.matches ? (stacked ? dock.offsetHeight : 0) : Math.min(sheet.h, sheet.half);
    const insets = {top: top.offsetHeight, right: side ? dock.offsetWidth : 0, left: 0,
      bottom: under + (wide.matches ? 0 : modes.offsetHeight) + (viewBar.offsetHeight ? viewBar.offsetHeight + 14 : 0)};
    viewer.setInsets(insets);
  }
  function entryHeight() {
    if (!viewer || player) return 'full';
    if (bike && tab === 'parts' && !item) return 'peek';
    return step || tab === 'parts' || tab === 'run' || (tab === 'jobs' && item) ? 'half' : 'full';
  }
  function layout() {
    const html = document.documentElement, rail = wide.matches;
    const enteringSheet = !rail && html.classList.contains('layout-rail');
    frame.place(rail, !!viewer);
    html.classList.toggle('job-step', !!step);
    html.classList.toggle('in-step', !rail && !!step);
    classic?.markers(rail);
    viewBar.hidden = !viewer || (bike && (tab === 'run' || !!step || !!player));
    strip.hidden = !viewer || rail || !step || !!player;
    expand.hidden = !viewer || !!step || !!classic?.welcome || !!player;
    expand.setAttribute('aria-expanded', String(dock.hidden));
    expand.setAttribute('aria-label', dock.hidden ? t('Show workshop') : t('Enlarge model'));
    root.classList.toggle('g-big', dock.hidden);
    if (!rail) {
      const row = (classic?.welcome && panel.querySelector('.choices')) || panel.querySelector('[data-peek]');
      const reach = bike && row ? (step ? row.offsetHeight : row.getBoundingClientRect().bottom - panel.getBoundingClientRect().top + panel.scrollTop + 1) : 76;
      const movie = player ? Math.min(innerHeight * .42, innerWidth * .5625 + 52) : 0;
      sheet.measure(modes.offsetHeight, top.offsetHeight + movie, grip.offsetHeight + reach,
        step && !player ? Math.max(120, innerHeight * 0.25) : null);
    }
    if (player) {
      const bottom = rail ? (html.classList.contains('layout-stacked') ? dock.offsetHeight : 0) : modes.offsetHeight + sheet.full;
      player.style.setProperty('--film-bottom', bottom + 'px');
    }
    if (enteringSheet) sheet.to(entryHeight());
    else report();
  }
  function cameras() {
    viewBar.querySelectorAll('[data-camera]').forEach((node) => node.remove());
    const all = bike ? angles : views;
    const options = item && (tab === 'parts' || tab === 'jobs') ? {...all, focus: N('Close-up')} : all;
    viewBar.setAttribute('aria-label', t('Camera views'));
    openViews(false);
    for (const [id, label] of Object.entries(options)) {
      viewBar.append(button(t(label), () => fly(id), 'view', {dataset: {camera: id}}));
    }
    markCamera();
  }
  function fly(id) {
    if (page.isolated && id !== 'focus') isolate.click();
    camera = id;
    viewer.view(id);
    markCamera();
    openViews(false);
  }
  function markCamera() {
    classic?.mark(camera);
    for (const b of viewBar.querySelectorAll('[data-camera]')) b.setAttribute('aria-pressed', String(b.dataset.camera === camera));
  }
  function controls() {
    if (!viewer) return h('p.g-hint', t('3D is unavailable on this device. You can still use all the lists and checklists.'));
    if (step || !['parts', 'jobs'].includes(tab)) return null;
    const reset = h('button.link.ex-reset.g-reset', {type: 'button', onclick: () => {
      amount = 0;
      cut = false;
      camera = 'hero';
      viewer.explode(0);
      viewer.cutaway(false);
      viewer.view(camera);
      slider.set(0);
      xray.setAttribute('aria-pressed', 'false');
      markCamera();
    }}, t('Reset'));
    const slider = range({label: t('Take it apart'), name: 'explode', min: 0, max: 100, value: amount, format: pct,
      onInput: (v) => { amount = v; viewer.explode(v / 100); }});
    const xray = toggle({label: t('See through it'), className: 'tool-xray', on: cut,
      onChange: (on) => { cut = on; viewer.cutaway(on); }});
    return h('div.ex-tools', [slider, h('div.ex-tool-row', [xray, reset])]);
  }
  function carryOn(saved) {
    const job = saved && pack.jobs.find((j) => j.id === saved.id);
    const n = saved?.step;
    if (!job || !Number.isInteger(n) || !job.steps[n - 1] || (saved === resume && content.isDone(job))) return null;
    return h('button.ws-row.ws-row--ink.ex-carry', {onclick: () => go('jobs', job.id, true, n)}, [
      h('span.ws-row-main', [h('strong', t('Carry on: {job}', {job: words(job.title)})),
        h('span', t('Step {n} of {total}', {n, total: job.steps.length}))]), icon('right')]);
  }
  function home() {
    const choices = [
      ['wrong', t("Something's wrong with my bike"), 'diagnose'],
      ['fix', t('I want to fix or service something'), 'jobs'],
      ['how', t('Show me how it works'), 'run', {mode: 'engine', running: true, cut: true, scale: 1 / 40}],
      ['buy', t("I'm thinking of buying one"), 'service', {tab: 'buy'}],
    ];
    const due = service.due();
    const intro = [carryOn(resume), due.length > 0 && h('button.ex-due', {onclick: () => go('service')},
      [t('Due now'), ' · ', words(due[0].title), icon('right')]),
      !started && h('div.choices', {role: 'group', 'aria-label': t('What do you want to do?')},
        choices.filter(([, , target]) => viewer || target !== 'run').map(([what, label, target, initial]) =>
          h('button.choice', {dataset: {what}, onclick: () => go(target, null, true, 0, initial)}, label)))];
    if (!viewer) return [intro, h('p.g-hint', t('3D is unavailable on this device. You can still use all the lists and checklists.'))];
    const groups = partIds.filter((id) => parentPart(id, pack) === id);
    const skins = ['c5-tank', 'c5-seat', 'c5-tool-box'];
    const motor = ['c5-engine', 'c5-gearbox', 'c5-air-box', 'c5-fuel-pump', 'c5-exhaust'];
    const presets = {
      all: [], bare: skins, motor: groups.filter((k) => !motor.includes(k)),
      chassis: [...skins, ...motor, 'c5-battery', 'c5-loom', 'c5-headlight'],
    };
    const current = Object.keys(presets).find((key) => layers.size === presets[key].length && presets[key].every((k) => layers.get(k) === 'hide'));
    function show(key) {
      layers.clear();
      for (const id of presets[key]) layers.set(id, 'hide');
      viewer.layers(layers);
      panel.querySelectorAll('.g-layers .seg').forEach((el, i) => el.set(layers.get(groups[i]) ?? 'show'));
      camera = key === 'motor' ? 'motor' : 'hero';
      viewer.view(camera);
      markCamera();
    }
    const preset = seg({label: t('How much of the bike to show'), value: current, className: 'seg-wide', onChange: show, options: [
      {value: 'all', label: t('Whole bike')}, {value: 'bare', label: t('No body')},
      {value: 'motor', label: t('Engine')}, {value: 'chassis', label: t('Running gear')},
    ]});
    const slider = range({name: 'explode', label: t('Take it apart'), min: 0, max: 1, step: .01, value: amount,
      format: (v) => pct(Math.round(v * 100)), onInput: (v) => { amount = v; viewer.explode(v); }});
    const xray = toggle({label: t('See through it'), className: 'tool-xray', on: cut, onChange: (on) => { cut = on; viewer.cutaway(on); }});
    const reset = h('button.link.ex-reset.g-reset', {onclick: () => {
      amount = 0;
      cut = false;
      xray.set(false);
      slider.set(0);
      preset.set('all');
      viewer.explode(0);
      viewer.cutaway(false);
      show('all');
    }}, t('Reset'));
    return [intro, h('div.ex-show.blk', [h('div.ex-presets', {dataset: {peek: ''}}, preset),
      h('div.ex-tools', [slider, h('div.ex-tool-row', [xray, reset])])]), layerControls()];
  }
  function list() {
    if (tab === 'service') return service.show(page);
    if (tab === 'diagnose') return diagnostics(pack, go, item);
    if (tab === 'run') return runPanel(pack, viewer, content.source, page);
    if (tab === 'list') return content.list();
    if (tab === 'specs') return [service.scope() && h('p.g-hint', service.scope()), content.specList(item)];
    if (tab === 'tutorials') return content.tutorialList(item);
    if (tab === 'jobs') {
      const job = pack.jobs.find((j) => j.id === item);
      if (job) return content.jobDetail(job, step, page.finish, resume?.id === job.id ? resume.step : null);
      return content.jobList();
    }
    if (item) return [content.partDetail(item), bike && [
      button(t('Share PDF'), () => partCard(item), 'btn', {dataset: {fk: 'pdf'}}),
      h('button.link.fb-here', {onclick: () => app.ui.feedback({aboutKind: 'part', about: item,
        label: partLabel(pack, item)})}, t('Something wrong here?'))]];
    const results = h('div');
    const input = h('input.g-search', {type: 'search', placeholder: t('Search parts'), 'aria-label': t('Search parts'), oninput: update});
    function update() {
      const query = fold(input.value).trim();
      const number = partQuery(query);
      const rows = groups.flatMap(([name, ids]) => {
        const matches = ids.filter((id) => fold(partLabel(pack, id)).includes(query) ||
          (number && pack.numbers.some((r) => r.part === id && r.value.some((v) => partQuery(v).includes(number)))));
        if (!matches.length) return [];
        return [h('h3', t(name)), matches.map((id) => {
          const parent = parentPart(id, pack);
          const extra = id === parent ? null : systemLabel(pack, parent);
          return linkRow(partLabel(pack, id), extra, () => go('parts', id), {part: id});
        })];
      });
      fill(results, rows.length ? rows : h('p', t('No matches')));
    }
    update();
    if (bike) return [home(), input, results];
    return [h('h2', edition(pack)), input, h('p.g-hint', viewer
      ? t('Rotate the model or pick a part to see related jobs and tutorials. Positions are illustrative.')
      : t('Pick a part to see related jobs and tutorials.')), layerControls(), results];
  }
  function paint(navigate = true) {
    isolate = null;
    const mode = Object.keys(sections).find((key) => sections[key].includes(tab));
    frame.paint();
    frame.langs.set(store.get().lang);
    document.title = [pack.name, pack.series].join(' · ') + ' — ' + APP_NAME;
    stage.setAttribute('aria-label', t(STAGE_LABEL));
    fill(carBtn, h('b', pack.name), h('span', pack.series + ' · ' + pack.years));
    for (const [key, b] of Object.entries(modeBtn)) b.setAttribute('aria-current', key === mode ? 'page' : 'false');
    const title = bike && mode === 'explore' ? t('The bike') : t(TITLES[mode]);
    dockTitle.textContent = title;
    sheet.say();
    panel.setAttribute('aria-label', t(tabs[tab]));
    const links = sections[mode];
    const nav = !step && links.length > 1 && h('div.seg.seg-wide.g-sections', {role: 'group', 'aria-label': title},
      links.map((id, i) => button(t(tabs[id]), () => go(id), '',
        {'aria-pressed': String(tab === id), dataset: i ? {tab: id} : {}})));
    cameras();
    const body = list();
    if (bike && tab === 'parts' && !item) body.splice(1, 0, nav);
    fill(panel, !bike && controls(), !(bike && tab === 'parts' && !item) && nav,
      lookup && item && tab !== 'jobs' && carryOn(lookup), body);
    classic?.paint(mode, item, navigate, isolate);
    layout();
    panel.scrollTop = 0;
  }
  // Changing settings is not navigation. Keep the rig, history and active page intact.
  function repaint(_, changed) {
    if (changed.has('lang')) closeFilm();
    if (!changed.has('lang') && !['specs', 'parts', 'jobs'].includes(tab)) return;
    const top = panel.scrollTop;
    const filter = panel.querySelector('.g-filters [aria-pressed=true], .g-diag-filters [aria-pressed=true]')?.dataset.v;
    const search = panel.querySelector('.g-search');
    const expanded = [...panel.querySelectorAll('details.g-box')].map((el) => el.open);
    paint(false);
    if (filter) panel.querySelector(`[data-v="${filter}"][aria-pressed=false]`)?.click();
    const input = panel.querySelector('.g-search');
    if (input && search && search.value !== search.defaultValue) {
      input.value = search.value;
      input.dispatchEvent(new Event('input'));
    }
    panel.querySelectorAll('details.g-box').forEach((el, i) => { el.open = !!expanded[i]; });
    panel.scrollTop = top;
  }
  function go(next, id = null, push = true, stepNumber = 0, initial = {}) {
    if (next !== 'jobs' || tab !== 'jobs' || item !== id) closeFilm();
    if (tab === 'run') viewer?.run(0);
    if (handsFree.on && (!stepNumber || next !== 'jobs' || item !== id)) handsFree.toggle(false);
    dock.hidden = false;
    if (bike && step && next !== 'jobs') lookup = {id: item, step};
    if (next === 'jobs' || !id) lookup = null;
    page = initial;
    tab = Object.hasOwn(tabs, next) ? next : 'parts';
    const job = tab === 'jobs' && pack.jobs.find((j) => j.id === id);
    const part = tab === 'parts' && partIds.includes(id) ? id : null;
    const selectable = {specs: [pack.torques, pack.fluids, pack.numbers], tutorials: [pack.tutorials, pack.manuals],
      diagnose: [pack.diagnosis.symptoms, pack.diagnostics]};
    const detail = id && selectable[tab]?.some((rows) => rows.some((r) => (r.code ?? r.id) === id));
    item = job?.id ?? part ?? (detail ? id : null);
    step = job && Number.isInteger(+stepNumber) && +stepNumber > 0 && +stepNumber <= job.steps.length ? +stepNumber : 0;
    page.finish = bike && job && stepNumber === 'finish';
    if (page.finish) closeFilm();
    if (push && location.hash !== path()) history.pushState({withinWorkshop: true}, '', path());
    camera = job || part ? 'focus' : 'hero';
    if (step || tab === 'run') {
      amount = 0;
      cut = false;
      viewer?.explode(0);
      viewer?.cutaway(false);
    }
    const current = step ? job.steps[step - 1] : null;
    if (bike && (current || (!started && (item || tab !== 'parts')))) {
      started = true;
      if (current) resume = {id: item, step};
      app.storage.setItem(resumeKey, JSON.stringify(resume ?? {})).catch(() => toast(t('Progress could not be saved on this device.')));
    }
    player?.follow(current);
    page.lifted = !!current?.lift;
    viewer?.select(current?.part ?? job?.part ?? part, page.lifted);
    paint();
    if (!wide.matches) sheet.to(entryHeight());
    if (push) panel.focus({preventScroll: true});
  }
  function restore() {
    const route = garagePath(location.hash);
    if (location.hash && route?.id !== pack.id) { location.reload(); return; }
    go(route?.tab, route?.item, false, route?.step);
  }
  theme();
  if (!app.noGL) {
    try {
      viewer = createViewer(stage, vehicleSpec(pack), (id) => {
        if (id || (tab === 'parts' && item)) go('parts', id);
      }, () => classic?.stopped());
    }
    catch (error) { console.error(error); }
  }
  if (bike) classic = classicTools({app, root, stage, panel, viewer, go, openViews, fly, viewBar, layout});
  root.classList.toggle('g-flat', !viewer);
  viewBar.hidden = !viewer;
  stage.hidden = !viewer;
  theme();
  deviceDark.addEventListener('change', theme);
  store.subscribe(theme, ['theme', 'garage']);
  store.subscribe(() => layout(), ['garage']);
  store.subscribe(repaint, ['lang', 'units']);
  window.addEventListener('pagehide', () => { if (handsFree.on) handsFree.toggle(false); });
  store.subscribe((s) => { if (s.notice) toast(s.notice); }, ['notice']);
  window.addEventListener('hashchange', restore);
  feedback(app, {top, before: menuBtn, dock: dockBody});
  const observer = new ResizeObserver(layout);
  observer.observe(root);
  observer.observe(top, {box: 'border-box'});
  observer.observe(viewBar);
  panel.addEventListener('focusin', (e) => {
    if (!wide.matches && e.target.matches('input[type=search], textarea')) sheet.to('full');
  });
  restore();
  firstNotice(app);
}
