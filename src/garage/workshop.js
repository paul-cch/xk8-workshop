import {N, STAGE_LABEL, fold, pct, t} from '../i18n.js';
import {converted} from './reference.js';
import {classicFrame} from './classic.js';
import {shareCard} from '../mobile.js';
import {maintenance} from './maintenance.js';
import {icon} from '../ui/jobs.js';
import {searchWorkshop} from './search.js';
import {diagnostics} from './diagnosis.js';
import {runPanel} from './run.js';
import {handsFree} from '../ui/handsfree.js';
import {videoDock} from '../ui/tutorials.js';
import {APP_NAME} from '../brand.js';
import {connectFeedback} from '../ui/feedback.js';
import {firstNotice, openPrivacy} from '../ui/pages.js';
import {GEAR, dialog, fill, h, range, seg, toast, toggle} from '../ui/widgets.js';
import {garagePath} from './routes.js';
import {edition, groupsFor, partsFor, partLabel, systemLabel, parentPart, partQuery, vehicleSpec, words} from './catalogue.js';
import {chooser} from './chooser.js';
import {button, linkRow, resources} from './resources.js';
import {createViewer} from './viewer.js';

const tabs = {parts: N('Parts'), run: N('Run it'), jobs: N('Jobs|garage tab'), diagnose: N('Diagnose'),
  tutorials: N('Tutorials'), specs: N('Specs'), service: N('Service'), list: N('List')};
const views = {hero: N('Overview'), front: N('Front'), side: N('Side'), rear: N('Rear'), top: N('Above'), under: N('Below')};
const notice = N('Independent owner guide. The 3D model is illustrative. Check the manufacturer’s instructions for your exact vehicle before working on it. Stop if a task is unsafe or unfamiliar.');

function settings(app) {
  const {store} = app;
  const current = store.get();
  const d = dialog({title: t('Settings'), className: 'g-settings', body: [
    seg({label: t('Language'), value: current.lang, className: 'seg-wide', options: [
      {value: 'en', label: 'English'}, {value: 'fr', label: 'Français'},
    ], onChange: async (lang) => { await app.setLang(lang); d.close(); }}),
    seg({label: t('Torque units'), value: current.units, className: 'seg-wide', options: [
      {value: 'nm', label: 'Nm'}, {value: 'lbft', label: 'lb ft'},
    ], onChange: (units) => store.set({units})}),
    seg({label: t('Appearance'), value: current.theme, className: 'seg-wide', options: [
      {value: 'auto', label: t('Auto|appearance')}, {value: 'light', label: t('Light|appearance')}, {value: 'dark', label: t('Dark|appearance')},
    ], onChange: (theme) => store.set({theme})}),
    button(current.garage ? t('Turn large text off') : t('Turn large text on'), () => { store.set({garage: !current.garage}); d.close(); }, 'btn'),
    button(t('Privacy'), () => { d.close(); openPrivacy(app); }, 'btn'),
    button(t('Send feedback'), () => { d.close(); app.ui.feedback(); }, 'btn'),
    h('p.g-hint', t(notice)),
  ]});
}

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
  const bar = h('header.g-bar'), tools = h('div.g-controls'), nav = h('nav.g-tabs');
  const panel = h('section.g-scroll', {tabIndex: -1});
  const picture = h('div.g-picture', stage);
  const sheet = h('div.g-sheet', [nav, panel]);
  const studio = h('div.g-studio', [bar, picture, tools]);
  const frame = bike ? root : h('main.g-frame', [studio, sheet]);
  if (!bike) root.append(frame);
  else root.append(studio);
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
    classic?.film(false);
    bar.inert = picture.inert = tools.inert = false;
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
    bar.inert = picture.inert = tools.inert = true;
    studio.append(dock);
    classic?.film(true);
    if (from.matches(':focus-visible')) close.focus({preventScroll: true});
  }
  function inspect(id) {
    if (!viewer) return null;
    function focus() {
      viewer.select(id, page.lifted, page.isolated);
      camera = 'focus';
      classic?.mark(camera);
      const view = tools.querySelector('.g-view');
      if (view) view.value = camera;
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
  const search = () => searchWorkshop(pack, go);
  app.ui.openSearch = search;
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && player && !document.querySelector('dialog[open]')) player.querySelector('.tut-close').click();
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) {
      e.preventDefault();
      search();
    }
  });
  function controls() {
    const title = [pack.name, pack.series].join(' · ');
    document.title = title + ' — ' + APP_NAME;
    stage.setAttribute('aria-label', t(STAGE_LABEL));
    if (bike) return;
    const options = button(null, () => settings(app), 'g-options', {'aria-label': t('Settings'), title: t('Settings')});
    options.innerHTML = GEAR;
    frame.classList.toggle('g-guided', !!step);
    if (step) {
      fill(bar, options);
      fill(tools);
      return;
    }
    const expand = viewer && button(h('span', {'aria-hidden': 'true'}), () => {
      sheet.hidden = !sheet.hidden;
      frame.classList.toggle('g-big', sheet.hidden);
      controls();
      bar.querySelector('.g-expand').focus({preventScroll: true});
    }, 'g-expand', {'aria-label': sheet.hidden ? t('Show workshop') : t('Enlarge model'), 'aria-expanded': String(sheet.hidden)});
    fill(bar, button([h('strong', pack.name + ' ▾'), h('small', [pack.series, ' · ', pack.years])], choose, 'g-car',
      {'aria-label': t('Your vehicle') + ' · ' + title}),
      button(icon('search'), search, 'g-open-search', {'aria-label': t('Search this vehicle')}), expand, options);
    if (!viewer) {
      fill(tools, h('p.g-hint', t('3D is unavailable on this device. You can still use all the lists and checklists.')));
      return;
    }
    const cameras = item && (tab === 'parts' || tab === 'jobs') ? {...views, focus: N('Close-up')} : views;
    const view = h('select.g-view', {'aria-label': t('Camera view'), onchange: (e) => {
      camera = e.target.value;
      viewer.view(camera);
    }}, Object.entries(cameras).map(([id, name]) => h('option', {value: id, selected: camera === id}, t(name))));
    const toggle = button(t('Cutaway'), (e) => {
      cut = !cut;
      viewer.cutaway(cut);
      e.currentTarget.setAttribute('aria-pressed', String(cut));
    }, 'g-cut', {'aria-pressed': String(cut)});
    const slider = h('input', {type: 'range', min: 0, max: 100, value: amount, oninput: (e) => {
      amount = Number(e.target.value);
      viewer.explode(amount / 100);
    }});
    fill(tools, view, toggle, h('label.g-explode', [t('Explode'), slider]),
      button('↺', () => {
        cut = false;
        amount = 0;
        camera = 'hero';
        if (page.isolated) {
          page.isolated = false;
          viewer.select(item, page.lifted);
          panel.querySelector('[data-isolate]').setAttribute('aria-pressed', 'false');
        }
        if (layers.size) {
          layers.clear();
          viewer.layers(layers);
          panel.querySelectorAll('.g-layers .seg').forEach((el) => el.set('show'));
        }
        viewer.explode(0);
        viewer.cutaway(false);
        viewer.view(camera);
        controls();
        tools.querySelector('.g-reset').focus({preventScroll: true});
      }, 'g-reset', {'aria-label': t('Reset view'), title: t('Reset view')}));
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
      classic.mark(camera);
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
    controls();
    if (!bike) fill(nav, Object.entries(tabs).map(([id, name]) => button(t(name), () => go(id), '',
      {'aria-current': tab === id ? 'page' : null, dataset: {tab: id}})));
    panel.setAttribute('aria-label', t(tabs[tab]));
    fill(panel, lookup && item && tab !== 'jobs' && carryOn(lookup), list());
    panel.scrollTop = 0;
    classic?.paint(tab, item, step, tabs, camera, navigate, isolate);
  }
  // Changing settings is not navigation. Keep the rig, history and active page intact.
  function repaint(_, changed) {
    if (changed.has('lang')) closeFilm();
    if (!changed.has('lang') && !['specs', 'parts', 'jobs'].includes(tab)) return;
    const top = (panel.querySelector('.ws-scroll') ?? panel).scrollTop;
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
    (panel.querySelector('.ws-scroll') ?? panel).scrollTop = top;
  }
  function go(next, id = null, push = true, stepNumber = 0, initial = {}) {
    if (next !== 'jobs' || tab !== 'jobs' || item !== id) closeFilm();
    if (tab === 'run') viewer?.run(0);
    if (handsFree.on && (!stepNumber || next !== 'jobs' || item !== id)) handsFree.toggle(false);
    sheet.hidden = false;
    frame.classList.remove('g-big');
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
  if (bike) classic = classicFrame({app, root, studio, picture, panel, bar, nav, tools, viewer, go, choose, search,
    settings: () => settings(app), setCamera(name) {
      if (page.isolated && name !== 'focus') isolate.click();
      camera = name;
      viewer.view(name);
    }});
  frame.classList.toggle('g-flat', !viewer);
  picture.hidden = !viewer;
  stage.hidden = !viewer;
  theme();
  deviceDark.addEventListener('change', theme);
  store.subscribe(theme, ['theme', 'garage']);
  store.subscribe(repaint, ['lang', 'units']);
  window.addEventListener('pagehide', () => { closeFilm(); if (handsFree.on) handsFree.toggle(false); });
  store.subscribe((s) => { if (s.notice) toast(s.notice); }, ['notice']);
  window.addEventListener('hashchange', restore);
  connectFeedback(app);
  restore();
  firstNotice(app);
}
