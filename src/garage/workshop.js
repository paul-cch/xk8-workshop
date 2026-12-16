import {N, STAGE_LABEL, fold, t} from '../i18n.js';
import {maintenance} from './maintenance.js';
import {icon} from '../ui/jobs.js';
import {searchWorkshop} from './search.js';
import {diagnostics} from './diagnosis.js';
import {runPanel} from './run.js';
import {handsFree} from '../ui/handsfree.js';
import {APP_NAME} from '../brand.js';
import {connectFeedback} from '../ui/feedback.js';
import {firstNotice, openPrivacy} from '../ui/pages.js';
import {GEAR, dialog, fill, h, seg, toast} from '../ui/widgets.js';
import {garagePath} from './routes.js';
import {edition, groupsFor, partsFor, partLabel, systemLabel, parentPart, partQuery, vehicleSpec} from './catalogue.js';
import {chooser} from './chooser.js';
import {button, linkRow, resources} from './resources.js';
import {createViewer} from './viewer.js';

const tabs = {parts: N('Parts'), run: N('Run it'), jobs: N('Jobs|garage tab'), diagnose: N('Diagnose'),
  tutorials: N('Tutorials'), specs: N('Specs'), service: N('Service'), list: N('List')};
const views = {hero: N('Overview'), front: N('Front'), side: N('Side'), rear: N('Rear'), top: N('Above'), under: N('Below')};
const notice = N('Independent owner guide. The 3D model is illustrative. Check the manufacturer’s instructions for your exact car before working on it. Stop if a task is unsafe or unfamiliar.');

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
  const groups = groupsFor(pack), partIds = partsFor(pack);
  const root = document.getElementById('ui');
  const stage = document.getElementById('stage');
  const bar = h('header.g-bar'), tools = h('div.g-controls'), nav = h('nav.g-tabs');
  const panel = h('section.g-scroll', {tabIndex: -1});
  const picture = h('div.g-picture', stage);
  const sheet = h('div.g-sheet', [nav, panel]);
  const frame = h('main.g-frame', [h('div.g-studio', [bar, picture, tools]), sheet]);
  root.append(frame);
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
  const search = () => searchWorkshop(pack, go);
  window.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) {
      e.preventDefault();
      search();
    }
  });
  function controls() {
    const title = [pack.name, pack.series].join(' · ');
    document.title = title + ' — ' + APP_NAME;
    stage.setAttribute('aria-label', t(STAGE_LABEL));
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
      {'aria-label': t('Your car') + ' · ' + title}),
      button(icon('search'), search, 'g-open-search', {'aria-label': t('Search this car')}), expand, options);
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
        viewer.explode(0);
        viewer.cutaway(false);
        viewer.view(camera);
        controls();
        tools.querySelector('.g-reset').focus({preventScroll: true});
      }, 'g-reset', {'aria-label': t('Reset view'), title: t('Reset view')}));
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
    controls();
    fill(nav, Object.entries(tabs).map(([id, name]) => button(t(name), () => go(id), '',
      {'aria-current': tab === id ? 'page' : null, dataset: {tab: id}})));
    panel.setAttribute('aria-label', t(tabs[tab]));
    fill(panel, list());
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
    sheet.hidden = false;
    frame.classList.remove('g-big');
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
  frame.classList.toggle('g-flat', !viewer);
  picture.hidden = !viewer;
  stage.hidden = !viewer;
  theme();
  deviceDark.addEventListener('change', theme);
  store.subscribe(theme, ['theme', 'garage']);
  store.subscribe(repaint, ['lang', 'units']);
  window.addEventListener('pagehide', () => { if (handsFree.on) handsFree.toggle(false); });
  store.subscribe((s) => { if (s.notice) toast(s.notice); }, ['notice']);
  window.addEventListener('hashchange', restore);
  connectFeedback(app);
  restore();
  firstNotice(app);
}
