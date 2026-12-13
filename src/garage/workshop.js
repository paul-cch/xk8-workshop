import {N, STAGE_LABEL, t} from '../i18n.js';
import {maintenance, diagnostics} from './maintenance.js';
import {APP_NAME} from '../brand.js';
import {connectFeedback} from '../ui/feedback.js';
import {firstNotice, openPrivacy} from '../ui/pages.js';
import {GEAR, dialog, fill, h, seg, toast} from '../ui/widgets.js';
import {garagePath} from './routes.js';
import {edition, groups, partIds, partLabel, vehicleSpec} from './catalogue.js';
import {chooser} from './chooser.js';
import {button, linkRow, resources} from './resources.js';
import {createViewer} from './viewer.js';

const tabs = {parts: N('Parts'), jobs: N('Jobs'), tutorials: N('Tutorials'), specs: N('Specs'), diagnose: N('Diagnose'), service: N('Service')};
const views = {hero: N('Overview'), front: N('Front'), side: N('Side'), rear: N('Rear'), top: N('Above'), under: N('Below')};
const notice = N('Independent owner guide. The 3D model is illustrative. Check the manufacturer’s instructions for your exact car before working on it. Stop if a task is unsafe or unfamiliar.');

function settings(app) {
  const {store} = app;
  const current = store.get();
  const d = dialog({title: t('Settings'), className: 'g-settings', body: [
    seg({label: t('Language'), value: current.lang, className: 'seg-wide', options: [
      {value: 'en', label: 'English'}, {value: 'fr', label: 'Français'},
    ], onChange: async (lang) => { await app.setLang(lang); d.close(); }}),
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
  const root = document.getElementById('ui');
  const stage = document.getElementById('stage');
  const bar = h('header.g-bar'), tools = h('div.g-controls'), nav = h('nav.g-tabs');
  const panel = h('section.g-scroll', {tabIndex: -1});
  const picture = h('div.g-picture', stage);
  const sheet = h('div.g-sheet', [nav, panel]);
  const frame = h('main.g-frame', [h('div.g-studio', [bar, picture, tools]), sheet]);
  root.append(frame);
  let viewer = null, cut = false, amount = 0, camera = 'hero';
  let tab = 'parts', item = null;
  const base = '#/garage/' + pack.id + '/';
  const path = () => base + tab + (item ? '/' + item : '');
  app.ui.path = path;
  app.disclaimer = notice;
  const content = await resources(app, go);
  const service = await maintenance(app);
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
      t('Each car keeps its own progress. VIN lookup, torque tables and driving simulation are available for the Jaguar.'))]});
  }
  function controls() {
    const title = [pack.name, pack.series].join(' · ');
    document.title = title + ' — ' + APP_NAME;
    stage.setAttribute('aria-label', t(STAGE_LABEL));
    const options = button(null, () => settings(app), 'g-options', {'aria-label': t('Settings'), title: t('Settings')});
    options.innerHTML = GEAR;
    const expand = viewer && button(h('span', {'aria-hidden': 'true'}), () => {
      sheet.hidden = !sheet.hidden;
      frame.classList.toggle('g-big', sheet.hidden);
      controls();
      bar.querySelector('.g-expand').focus({preventScroll: true});
    }, 'g-expand', {'aria-label': sheet.hidden ? t('Show workshop') : t('Enlarge model'), 'aria-expanded': String(sheet.hidden)});
    fill(bar, button([h('strong', pack.name + ' ▾'), h('small', [pack.series, ' · ', pack.years])], choose, 'g-car',
      {'aria-label': t('Your car') + ' · ' + title}), expand, options);
    if (!viewer) {
      fill(tools, h('p.g-hint', t('3D is unavailable on this device. You can still use all the lists and checklists.')));
      return;
    }
    const cameras = item ? {...views, focus: N('Close-up')} : views;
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
    if (tab === 'service') return service();
    if (tab === 'diagnose') return diagnostics(pack);
    if (tab === 'specs') return content.specList();
    if (tab === 'tutorials') return content.tutorialList();
    if (tab === 'jobs') {
      const job = pack.jobs.find((j) => j.id === item);
      if (job) return content.jobDetail(job);
      return [h('h2', t('Jobs')), h('p.g-hint', t(notice)), pack.jobs.map(content.jobRow)];
    }
    if (item) return content.partDetail(item);
    return [h('h2', edition(pack)), h('p.g-hint', viewer
      ? t('Rotate the model or pick a part to see related jobs and tutorials. Positions are illustrative.')
      : t('Pick a part to see related jobs and tutorials.')),
    groups.map(([name, ids]) => [h('h3', t(name)), ids.map((id) => {
      const count = pack.tutorials.filter((x) => x.part === id).length;
      return linkRow(partLabel(pack, id), count ? t('Guides and videos · {n}', {n: count}) : null, () => go('parts', id), {part: id});
    })])];
  }
  function paint() {
    controls();
    fill(nav, Object.entries(tabs).map(([id, name]) => button(t(name), () => go(id), '',
      {'aria-current': tab === id ? 'page' : null, dataset: {tab: id}})));
    panel.setAttribute('aria-label', t(tabs[tab]));
    fill(panel, list());
    panel.scrollTop = 0;
  }
  function go(next, id = null, push = true) {
    sheet.hidden = false;
    frame.classList.remove('g-big');
    tab = Object.hasOwn(tabs, next) ? next : 'parts';
    const job = tab === 'jobs' && pack.jobs.find((j) => j.id === id);
    item = job ? job.id : tab === 'parts' && partIds.includes(id) ? id : null;
    if (push && location.hash !== path()) history.pushState(null, '', path());
    camera = item ? 'focus' : 'hero';
    viewer?.select(job?.part ?? item);
    paint();
    if (push) panel.focus({preventScroll: true});
  }
  function restore() {
    const route = garagePath(location.hash);
    if (location.hash && route?.id !== pack.id) { location.reload(); return; }
    go(route?.tab, route?.item, false);
  }
  theme();
  if (!app.noGL) {
    try { viewer = createViewer(stage, vehicleSpec(pack), (id) => go('parts', id)); }
    catch (error) { console.error(error); }
  }
  frame.classList.toggle('g-flat', !viewer);
  picture.hidden = !viewer;
  stage.hidden = !viewer;
  theme();
  deviceDark.addEventListener('change', theme);
  store.subscribe(theme, ['theme', 'garage']);
  store.subscribe(paint, ['lang']);
  store.subscribe((s) => { if (s.notice) toast(s.notice); }, ['notice']);
  window.addEventListener('hashchange', restore);
  connectFeedback(app);
  restore();
  firstNotice(app);
}
