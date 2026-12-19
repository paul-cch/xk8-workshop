import {N, STAGE_LABEL, pct, fold, t} from '../i18n.js';
import {maintenance} from './maintenance.js';
import {cameraMenu, createFrame, createSheet, TITLES} from '../ui/frame.js';
import {searchWorkshop} from './search.js';
import {diagnostics} from './diagnosis.js';
import {runPanel} from './run.js';
import {handsFree} from '../ui/handsfree.js';
import {APP_NAME} from '../brand.js';
import {mount as feedback} from '../ui/feedback.js';
import {firstNotice} from '../ui/pages.js';
import {dialog, fill, h, range, toggle, toast} from '../ui/widgets.js';
import {garagePath} from './routes.js';
import {edition, groupsFor, partsFor, partLabel, systemLabel, parentPart, partQuery, vehicleSpec} from './catalogue.js';
import {chooser} from './chooser.js';
import {button, linkRow, resources} from './resources.js';
import {createViewer} from './viewer.js';

const tabs = {parts: N('Parts'), run: N('Run it'), jobs: N('Jobs|garage tab'), diagnose: N('Diagnose'),
  tutorials: N('Tutorials'), specs: N('Specs'), service: N('Service'), list: N('List')};
const sections = {explore: ['parts', 'specs'], run: ['run'], jobs: ['jobs', 'tutorials'], diagnose: ['diagnose'], plan: ['service', 'list']};
const views = {hero: N('Whole car'), side: N('Side'), front: N('Front'), rear: N('Rear'), top: N('Top'), under: N('Under')};
const notice = N('Independent owner guide. The 3D model is illustrative. Check the manufacturer’s instructions for your exact car before working on it. Stop if a task is unsafe or unfamiliar.');

export async function mountGarage(app) {
  const {pack, store} = app;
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
  root.append(top, dock, viewBar, expand, strip);
  const sheet = createSheet(dock, grip, dockBody, {onSnap: report});
  for (const [mode, [first]] of Object.entries(sections)) modeBtn[mode].dataset.tab = first;
  let viewer = null, cut = false, amount = 0, camera = 'hero';
  let tab = 'parts', item = null, step = 0;
  let page = {};
  const base = '#/garage/' + pack.id + '/';
  const path = () => base + tab + (item ? '/' + item : '') + (step ? '/' + step : '');
  app.ui.path = path;
  app.disclaimer = notice;
  function inspect(id) {
    if (!viewer) return null;
    const label = () => page.lifted ? t('Return part') : t('Separate part');
    const btn = button(label(), () => {
      page.lifted = !page.lifted;
      viewer.lift(id, page.lifted);
      camera = 'focus';
      markCamera();
      btn.setAttribute('aria-pressed', String(page.lifted));
      fill(btn, label());
    }, 'btn', {'aria-pressed': String(!!page.lifted), dataset: {lift: id}});
    return btn;
  }
  const service = await maintenance(app, go);
  const content = await resources(app, go, inspect, service.scope);
  const deviceDark = matchMedia('(prefers-color-scheme: dark)');
  function theme() {
    const s = store.get();
    const dark = s.theme === 'dark' || (s.theme === 'auto' && deviceDark.matches);
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.classList.toggle('garage', s.garage);
    viewer?.setDark(dark && !s.garage);
  }
  function choose() {
    dialog({title: t('Your car'), className: 'g-switch', body: [chooser(app), h('p.g-hint',
      t('Each car keeps its own progress, shopping list and service records.'))]});
  }
  window.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) {
      e.preventDefault();
      app.ui.openSearch();
    }
  });
  function report() {
    strip.textContent = sheet.snap === 'peek' ? t('Back to the text') : t('See the car');
    if (!viewer) return;
    if (step) dockTitle.textContent = !wide.matches && sheet.snap === 'full' && store.get().garage ? t('See the car') : t(TITLES.jobs);
    const stacked = document.documentElement.classList.contains('layout-stacked');
    const side = wide.matches && !stacked && !dock.hidden;
    const under = dock.hidden ? 0 : wide.matches ? (stacked ? dock.offsetHeight : 0) : Math.min(sheet.h, sheet.half);
    const insets = {top: top.offsetHeight, right: side ? dock.offsetWidth : 0, left: 0,
      bottom: under + (wide.matches ? 0 : modes.offsetHeight) + (viewBar.offsetHeight ? viewBar.offsetHeight + 14 : 0)};
    viewer.setInsets(insets);
  }
  function entryHeight() {
    if (!viewer) return 'full';
    return step || tab === 'parts' || tab === 'run' || (tab === 'jobs' && item) ? 'half' : 'full';
  }
  function layout() {
    const html = document.documentElement, rail = wide.matches;
    const enteringSheet = !rail && html.classList.contains('layout-rail');
    frame.place(rail, !!viewer);
    html.classList.toggle('job-step', !!step);
    html.classList.toggle('in-step', !rail && !!step);
    strip.hidden = !viewer || rail || !step;
    expand.hidden = !viewer || !!step;
    expand.setAttribute('aria-expanded', String(dock.hidden));
    expand.setAttribute('aria-label', dock.hidden ? t('Show workshop') : t('Enlarge model'));
    root.classList.toggle('g-big', dock.hidden);
    if (!rail) sheet.measure(modes.offsetHeight, top.offsetHeight, grip.offsetHeight + 76,
      step ? Math.max(120, innerHeight * 0.25) : null);
    if (enteringSheet) sheet.to(entryHeight());
    else report();
  }
  function cameras() {
    viewBar.querySelectorAll('[data-camera]').forEach((node) => node.remove());
    const options = item && (tab === 'parts' || tab === 'jobs') ? {...views, focus: N('Close-up')} : views;
    viewBar.setAttribute('aria-label', t('Camera views'));
    openViews(false);
    for (const [id, label] of Object.entries(options)) {
      viewBar.append(button(t(label), () => {
        camera = id;
        viewer.view(id);
        markCamera();
        openViews(false);
      }, 'view', {dataset: {camera: id}}));
    }
    markCamera();
  }
  function markCamera() {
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
  function list() {
    if (tab === 'service') return service.show(page);
    if (tab === 'diagnose') return diagnostics(pack, go, item);
    if (tab === 'run') return runPanel(pack, viewer, content.source, page);
    if (tab === 'list') return content.list();
    if (tab === 'specs') return [service.scope() && h('p.g-hint', service.scope()), content.specList(item)];
    if (tab === 'tutorials') return content.tutorialList(item);
    if (tab === 'jobs') {
      const job = pack.jobs.find((j) => j.id === item);
      if (job) return content.jobDetail(job, step);
      return content.jobList();
    }
    if (item) return content.partDetail(item);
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
          const parent = parentPart(id);
          const extra = id === parent ? null : systemLabel(pack, parent);
          return linkRow(partLabel(pack, id), extra, () => go('parts', id), {part: id});
        })];
      });
      fill(results, rows.length ? rows : h('p', t('No matches')));
    }
    update();
    return [h('h2', edition(pack)), input, h('p.g-hint', viewer
      ? t('Rotate the model or pick a part to see related jobs and tutorials. Positions are illustrative.')
      : t('Pick a part to see related jobs and tutorials.')), results];
  }
  function paint() {
    const mode = Object.keys(sections).find((key) => sections[key].includes(tab));
    frame.paint();
    frame.langs.set(store.get().lang);
    document.title = [pack.name, pack.series].join(' · ') + ' — ' + APP_NAME;
    stage.setAttribute('aria-label', t(STAGE_LABEL));
    fill(carBtn, h('b', pack.name), h('span', pack.series + ' · ' + pack.years));
    for (const [key, b] of Object.entries(modeBtn)) b.setAttribute('aria-current', key === mode ? 'page' : 'false');
    dockTitle.textContent = t(TITLES[mode]);
    sheet.say();
    panel.setAttribute('aria-label', t(tabs[tab]));
    const links = sections[mode];
    const nav = !step && links.length > 1 && h('div.seg.seg-wide.g-sections', {role: 'group', 'aria-label': t(TITLES[mode])},
      links.map((id, i) => button(t(tabs[id]), () => go(id), '',
        {'aria-pressed': String(tab === id), dataset: i ? {tab: id} : {}})));
    cameras();
    fill(panel, controls(), nav, list());
    layout();
    panel.scrollTop = 0;
  }
  // Changing settings is not navigation. Keep the rig, history and active page intact.
  function repaint(_, changed) {
    if (!changed.has('lang') && !['specs', 'parts', 'jobs'].includes(tab)) return;
    const top = panel.scrollTop;
    const filter = panel.querySelector('.g-filters [aria-pressed=true], .g-diag-filters [aria-pressed=true]')?.dataset.v;
    const search = panel.querySelector('.g-search');
    const expanded = [...panel.querySelectorAll('details.g-box')].map((el) => el.open);
    paint();
    if (filter) panel.querySelector(`[data-v="${filter}"][aria-pressed=false]`)?.click();
    const input = panel.querySelector('.g-search');
    if (input && search && search.value !== search.defaultValue) {
      input.value = search.value;
      input.dispatchEvent(new Event('input'));
    }
    panel.querySelectorAll('details.g-box').forEach((el, i) => { el.open = !!expanded[i]; });
    panel.scrollTop = top;
  }
  function go(next, id = null, push = true, stepNumber = 0) {
    if (tab === 'run') viewer?.run(0);
    if (handsFree.on && (!stepNumber || next !== 'jobs' || item !== id)) handsFree.toggle(false);
    dock.hidden = false;
    page = {};
    tab = Object.hasOwn(tabs, next) ? next : 'parts';
    const job = tab === 'jobs' && pack.jobs.find((j) => j.id === id);
    const part = tab === 'parts' && partIds.includes(id) ? id : null;
    const selectable = {specs: [pack.torques, pack.fluids, pack.numbers], tutorials: [pack.tutorials, pack.manuals],
      diagnose: [pack.diagnosis.symptoms, pack.diagnostics]};
    const detail = id && selectable[tab]?.some((rows) => rows.some((r) => (r.code ?? r.id) === id));
    item = job?.id ?? part ?? (detail ? id : null);
    step = job && Number.isInteger(+stepNumber) && +stepNumber > 0 && +stepNumber <= job.steps.length ? +stepNumber : 0;
    if (push && location.hash !== path()) history.pushState({withinWorkshop: true}, '', path());
    camera = job || part ? 'focus' : 'hero';
    if (step || tab === 'run') {
      amount = 0;
      cut = false;
      viewer?.explode(0);
      viewer?.cutaway(false);
    }
    viewer?.select(step ? job.steps[step - 1].part : job?.part ?? part);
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
      });
    }
    catch (error) { console.error(error); }
  }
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
