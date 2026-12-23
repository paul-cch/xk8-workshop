// Motorcycle-specific views and first-visit markers in the shared workshop.
import {N, t} from '../i18n.js';
import {screenLock, placeHots} from '../ui/frame.js';
import {fill, h} from '../ui/widgets.js';
import {partLabel} from './catalogue.js';

export const angles = {
  hero: N('Whole bike'), side: N('Side'), front: N('Front'), rear: N('Rear'), top: N('Top'), under: N('Under'),
  motor: N('Engine'), primary: N('Primary drive'), final: N('Final drive|motorcycle'), fork: N('Front suspension'), swingarm: N('Rear suspension'),
};

export function classicTools({app, root, stage, panel, viewer, go, openViews, fly, viewBar, layout}) {
  const {store, pack} = app;
  const html = document.documentElement;
  const keepAwake = screenLock(store);
  if (store.get().garage) keepAwake(true);
  store.subscribe((s) => keepAwake(s.garage), ['garage']);
  const pins = h('div.hots', {role: 'group'});
  root.append(pins);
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
  let mode, selected, film = false;
  function dismiss() {
    if (!welcome) return;
    welcome = false;
    layout();
  }
  // Let the hit test run against the frame that was under the finger.
  stage.addEventListener('pointerup', dismiss);
  stage.addEventListener('wheel', dismiss, {passive: true});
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
    openViews(false);
  }});
  const partBar = h('div.part-bar');
  const zoom = h('button.view', {onclick: () => fly(zoom.dataset.target)});
  function mark(name) {
    zoom.dataset.target = name === 'focus' ? 'hero' : 'focus';
    zoom.textContent = name === 'focus' ? t('Whole bike') : t('Zoom in');

  }
  function paint(nextMode, item, navigate, isolate) {
    const first = !mode;
    if (navigate || first) welcome = !!viewer && !!panel.querySelector('.choices');
    markers(false);
    mode = nextMode;
    selected = item && (mode === 'explore' || mode === 'jobs');
    spin.textContent = t('Spin');
    partBar.hidden = mode !== 'explore' || !isolate || !viewer;
    if (!partBar.hidden) {
      isolate.className = 'view';
      fill(partBar, zoom, isolate);
    } else partBar.replaceChildren();
    viewBar.querySelector('.views-open').after(partBar);
    viewBar.append(spin);
    idle(first ? 500 : 25000);
  }
  store.subscribe(() => {
    viewer?.orbit(false);
    idle(25000);
  }, ['garage']);
  return {paint, mark, stopped: () => spin.setAttribute('aria-pressed', 'false'),
    get welcome() { return welcome; },
    markers: (rail) => markers(welcome && rail && !store.get().garage),
    film(on) { film = on; }};
}
