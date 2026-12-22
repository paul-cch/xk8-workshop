// The Classic uses the same five modes, phone sheet and wide rail as the XK8.
// Keep the garage URLs: a film, a specification or a step can still be opened directly.
import {N, t} from '../i18n.js';
import {APP_NAME} from '../brand.js';
import {TITLES, MODE_ICON, RAIL, createSheet, screenLock, placeHots} from '../ui/frame.js';
import {GEAR, fill, h, seg} from '../ui/widgets.js';
import {partLabel} from './catalogue.js';
import {icon} from '../ui/jobs.js';
import {feedbackButton} from '../ui/feedback.js';

const modes = {explore: ['parts'], run: ['run'], jobs: ['jobs', 'tutorials', 'list'],
  diagnose: ['diagnose'], plan: ['service', 'specs']};
const titles = {...TITLES, explore: N('The bike')};
const angles = {
  hero: N('Whole bike'), side: N('Side'), front: N('Front'), rear: N('Rear'), top: N('Top'), under: N('Under'),
  motor: N('Engine'), primary: N('Primary drive'), final: N('Final drive|motorcycle'), fork: N('Front suspension'), swingarm: N('Rear suspension'),
};

export function classicFrame({setCamera, app, root, studio, picture, panel, bar, nav, tools, viewer, go, choose, search, settings}) {
  const {store, pack} = app;
  const html = document.documentElement;
  const keepAwake = screenLock(store);
  if (store.get().garage) keepAwake(true);
  store.subscribe((s) => keepAwake(s.garage), ['garage']);
  const wide = matchMedia(RAIL);
  const short = matchMedia('(pointer: coarse) and (orientation: landscape) and (max-height: 520px) and (max-width: 999px)');
  const spacer = h('div.top-space');
  const brand = h('button.brand', {onclick: () => go('parts')}, h('span.brand-name', APP_NAME));
  const car = h('button.car-btn.g-car', {onclick: choose}, [h('b', pack.name), h('span', [pack.series, ' · ', pack.years])]);
  const find = h('button.search-btn.g-open-search', {onclick: search}, [icon('search'), h('span'), h('kbd', /Mac|iP/.test(navigator.platform) ? 'Cmd K' : 'Ctrl K')]);
  const feedback = feedbackButton(app);
  const menu = h('button.toggle.top-menu.g-options', {onclick: settings});
  menu.innerHTML = GEAR;
  const languages = seg({className: 'seg-lang', value: store.get().lang, onChange: (lang) => app.setLang(lang),
    options: [{value: 'en', label: 'EN', aria: 'English'}, {value: 'fr', label: 'FR', aria: 'Français'}]});
  const title = h('span.dock-title');
  const grip = h('button.dock-grip', [h('i.grip-bar'), title]);
  const body = h('div.dock-body', {role: 'main'}, panel);
  const dock = h('aside.dock', [grip, body]);
  const strip = h('button.strip-btn', {onclick: () => sheet.to(sheet.snap === 'peek' ? entry() : 'peek')});
  const skip = h('button.skip', {onclick: () => {
    go('parts');
    if (!wide.matches) sheet.to('full');
    panel.querySelector('.g-search').focus();
  }});
  bar.className = 'top';
  nav.className = 'modes';
  tools.className = 'views';
  tools.setAttribute('role', 'group');
  studio.className = 'classic-studio';
  panel.classList.add('panel');
  root.classList.add('classic');
  studio.replaceChildren(picture);
  bar.append(h('h1.vh', APP_NAME), brand, spacer, find, car, languages, feedback, menu);
  const pins = h('div.hots', {role: 'group'});
  root.replaceChildren(studio, skip, bar, dock, nav, tools, strip, pins);
  let welcome = false, untrack;
  function markers(on) {
    if (on === !!untrack) return;
    untrack?.();
    untrack = null;
    pins.replaceChildren();
    if (!on) return;
    pins.setAttribute('aria-label', t('Wear items'));
    const spots = ['c5-brake-pad', 'c5-air-filter', 'c5-chain'].map((id) => {
      const name = partLabel(pack, id);
      const node = h('button.hot', {'aria-label': t('{what}: open it', {what: name}), onclick: () => go('parts', id)},
        [h('i.hot-ring'), h('span.hot-text', name)]);
      pins.append(node);
      return {id, node};
    });
    untrack = viewer.trackParts(spots, placeHots);
  }
  let mode, inStep, selected, film = false;
  const sheet = createSheet(dock, grip, body, {onSnap: fit});
  function entry() {
    if (film || !viewer || (store.get().garage && (inStep || selected))) return 'full';
    if (inStep || mode === 'run') return 'half';
    return mode === 'explore' ? (selected ? 'half' : 'peek') : 'full';
  }
  function fit() {
    const rail = wide.matches;
    html.classList.toggle('has-intro', welcome && sheet.snap === 'peek' && !rail);
    html.classList.toggle('sheet-full', !rail && sheet.snap === 'full');
    strip.textContent = sheet.snap === 'peek' ? t('Back to the text') : t('See the bike');
    const tabs = nav.parentElement === root ? nav.offsetHeight : 0;
    const below = rail ? 0 : Math.min(sheet.h, sheet.half);
    const row = film || tools.hidden || html.classList.contains('has-intro') ? 0 : (rail ? tools.offsetHeight : 48);
    const top = bar.offsetHeight;
    const bottom = (rail ? 0 : tabs) + below + row;
    viewer?.setInsets({top, bottom});
    studio.style.setProperty('--film-top', top + 'px');
    studio.style.setProperty('--film-bottom', (rail ? 0 : tabs + sheet.full) + 'px');
  }
  function layout(navigate = false) {
    const rail = wide.matches, tabs = !rail || short.matches;
    const guided = !rail && inStep;
    markers(welcome && rail && !store.get().garage);
    const wasRail = html.classList.contains('layout-rail');
    html.classList.toggle('layout-rail', rail);
    html.classList.toggle('layout-sheet', !rail);
    html.classList.toggle('touch-nav', tabs);
    html.classList.toggle('in-step', guided);
    html.classList.toggle('job-step', inStep);
    dock.classList.toggle('is-sheet', !rail);
    tools.hidden = !viewer || mode === 'run' || inStep || film;
    strip.hidden = !guided || film || !viewer;
    grip.tabIndex = rail ? -1 : 0;
    if (tabs && nav.parentElement !== root) dock.after(nav);
    if (tabs && find.previousSibling !== languages) languages.after(find);
    if (!tabs && nav.parentElement !== bar) { spacer.before(nav); car.before(find); }
    if (rail) {
      dock.style.height = dock.style.transform = body.style.height = '';
    } else {
      const node = (welcome && panel.querySelector('.choices')) || panel.querySelector('[data-peek]');
      const reach = node?.closest('.ws') ? node.offsetHeight : node ? node.getBoundingClientRect().bottom - panel.getBoundingClientRect().top + panel.scrollTop : 84;
      const movie = film ? Math.min(window.innerHeight * .42, window.innerWidth * .5625 + 52) : 0;
      const image = guided && !film ? Math.max(120, window.innerHeight * .25) : null;
      sheet.measure(nav.offsetHeight, bar.offsetHeight + movie, reach + grip.offsetHeight + 1, image);
      if (navigate || wasRail) sheet.to(entry());
    }
    fit();
  }
  const opener = h('button.view.views-open', {onclick: () => open(!tools.classList.contains('open'))});
  function open(on) {
    tools.classList.toggle('open', on);
    opener.setAttribute('aria-expanded', String(on));
    opener.setAttribute('aria-label', on ? t('Close the camera views') : t('Camera views'));
    fill(opener, on ? icon('x') : t('Views'));
    tools.scrollLeft = 0;
  }
  // The phone opens on the four choices. The camera controls appear on the first interaction.
  function dismiss() {
    if (!welcome) return;
    welcome = false;
    layout();
  }
  // Let the hit test run against the frame that was under the finger.
  picture.addEventListener('pointerup', dismiss);
  picture.addEventListener('wheel', dismiss, {passive: true});
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const automated = navigator.webdriver && !location.search.includes('orbit');
  let idleTimer, optedOut = false;
  function turn(on) {
    viewer.orbit(on);
    spin.setAttribute('aria-pressed', String(on));
  }
  function idle(delay) {
    clearTimeout(idleTimer);
    if (!viewer || automated || calm.matches || optedOut || document.hidden || store.get().garage || mode !== 'explore' || selected) return;
    idleTimer = setTimeout(() => {
      if (!document.querySelector('dialog[open]') && !film && !html.classList.contains('sheet-full')) turn(true);
    }, delay);
  }
  function interact(e) {
    if (!viewer || spin.contains(e.target)) return;
    if (spin.getAttribute('aria-pressed') === 'true') turn(false);
    if (e.target.closest?.('.views, .ex-show, .g-layers')) dismiss();
    idle(25000);
  }
  for (const type of ['pointerdown', 'wheel', 'keydown']) window.addEventListener(type, interact, {capture: true, passive: true});
  document.addEventListener('visibilitychange', () => idle(25000));
  calm.addEventListener('change', () => { viewer?.orbit(false); idle(25000); });
  const spin = h('button.view.view-orbit', {'aria-pressed': 'false', onclick: () => {
    const on = spin.getAttribute('aria-pressed') !== 'true';
    clearTimeout(idleTimer);
    optedOut = !on;
    turn(on);
    open(false);
  }});
  const partBar = h('div.part-bar');
  const zoom = h('button.view', {onclick: () => fly(zoom.dataset.target)});
  function fly(name) {
    setCamera(name);
    mark(name);
    open(false);
  }
  function mark(name) {
    zoom.dataset.target = name === 'focus' ? 'hero' : 'focus';
    zoom.textContent = name === 'focus' ? t('Whole bike') : t('Zoom in');
    tools.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(name === b.dataset.view)));
  }
  function paint(tab, item, step, tabs, camera, navigate, isolate) {
    const first = !mode;
    if (navigate || first) welcome = !!viewer && !!panel.querySelector('.choices');
    markers(false);
    mode = Object.keys(modes).find((key) => modes[key].includes(tab));
    inStep = !!step;
    selected = item && (tab === 'parts' || tab === 'jobs');
    panel.dataset.mode = mode;
    title.textContent = t(titles[mode]);
    dock.setAttribute('aria-label', t('Panel'));
    nav.setAttribute('aria-label', t('Modes'));
    feedback.title = t('Send feedback');
    feedback.setAttribute('aria-label', feedback.title);
    menu.title = t('Settings');
    menu.setAttribute('aria-label', menu.title);
    languages.set(store.get().lang);
    languages.setAttribute('aria-label', t('Language'));
    car.setAttribute('aria-label', t('Your vehicle') + ' · ' + pack.name);
    find.setAttribute('aria-label', t('Search everything'));
    const words = find.querySelector('span:not(.ws-i)');
    words.textContent = t('Search everything');
    words.dataset.short = t('Find');
    skip.textContent = t('Skip to the parts list');
    sheet.say();
    fill(nav, Object.entries(modes).map(([key, [home]]) => h('button.mode', {
      dataset: {mode: key, tab: home}, 'aria-current': mode === key ? 'page' : 'false', onclick: () => go(home),
    }, [icon(key === 'explore' ? 'motorcycle' : MODE_ICON[key]), h('span.mode-label', t(titles[key]))])));
    if (!step && modes[mode].length > 1) {
      const sub = seg({label: t(titles[mode]), className: 'seg-wide', value: tab, onChange: (v) => go(v),
        options: modes[mode].map((value) => ({value, label: t(tabs[value])}))});
      sub.classList.add('classic-tabs');
      for (const b of sub.children) if (b.dataset.v !== modes[mode][0]) b.dataset.tab = b.dataset.v;
      panel.prepend(sub);
    }
    tools.setAttribute('aria-label', t('Camera views'));
    spin.textContent = t('Spin');
    const views = selected ? {focus: N('Close-up'), ...angles} : angles;
    partBar.hidden = mode !== 'explore' || !selected || !viewer;
    if (!partBar.hidden) {
      isolate.className = 'view';
      fill(partBar, zoom, isolate);
    } else {
      partBar.replaceChildren();
    }
    fill(tools, opener, partBar, Object.entries(views).map(([name, label]) => h('button.view', {dataset: {view: name}, onclick: () => fly(name)}, t(label))), spin);
    mark(camera);
    open(false);
    layout(navigate);
    idle(first ? 500 : 25000);
  }
  panel.addEventListener('focusin', (event) => {
    if (!wide.matches && event.target.matches('input[type=search]')) sheet.to('full');
  });
  new ResizeObserver(() => layout()).observe(root);
  store.subscribe(() => {
    viewer?.orbit(false);
    idle(25000);
    requestAnimationFrame(() => layout());
  }, ['garage']);
  return {paint, mark, stopped: () => spin.setAttribute('aria-pressed', 'false'),
    film(on) { film = on; layout(true); }};
}
