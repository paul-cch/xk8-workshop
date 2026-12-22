// Shared workshop navigation, settings and touch gestures. Vehicle modules supply the content.
import {APP_NAME} from '../brand.js';
import {N, t} from '../i18n.js';
import {MODES} from '../state.js';
import {icon} from './jobs.js';
import {openPrivacy} from './pages.js';
import {GEAR, dialog, h, seg} from './widgets.js';

export const TITLES = {explore: N('The car'), run: N('Run it'), jobs: N('Fix it'), diagnose: N('What\'s wrong'), plan: N('Upkeep')};
const MODE_ICON = {explore: 'car', run: 'play', jobs: 'wrench', diagnose: 'pulse', plan: 'clipboard'};
const SNAP_WORD = {peek: N('peek'), half: N('half'), full: N('full')};
// A persistent workspace can put the inspector beside the model or below it.
// Keep the short landscape layout for phones and the sheet for narrow windows.
const RAIL = '(min-width: 700px), (orientation: landscape) and (min-width: 640px) and (max-height: 540px)';
export const SNAPS = ['peek', 'half', 'full'];
// ---- the bottom sheet ----------------------------------------------------------------------------

export function createSheet(dock, grip, body, {onSnap}) {
  const sheet = {h: 0, snap: 'peek', full: 400, half: 300, peek: 120};
  let drag = null;

  const place = (h2, animate) => {
    sheet.h = h2;
    dock.classList.toggle('moving', !!animate);
    dock.style.transform = `translate3d(0, ${(sheet.full - h2).toFixed(1)}px, 0)`;
    document.documentElement.style.setProperty('--sheet-h', `${Math.round(h2)}px`);
  };
  const fitBody = () => { body.style.height = `${Math.max(60, sheet.h - grip.offsetHeight)}px`; };

  sheet.say = () => grip.setAttribute('aria-label', sheet.moved ? t('Panel height: {name}. Press to change.', {name: t(SNAP_WORD[sheet.snap])}) : t('Panel height'));
  sheet.measure = (bar, top, peek, strip = null) => {
    const avail = window.innerHeight - bar;
    sheet.full = Math.round(avail - top - 2);
    sheet.half = strip != null ? sheet.full - Math.round(strip) : Math.round(Math.min(sheet.full, avail * 0.5));
    sheet.peek = Math.min(peek, sheet.half);
    dock.style.height = `${sheet.full}px`;
    place(sheet[sheet.snap], false);
    fitBody();
  };
  sheet.to = (name) => {
    sheet.snap = name;
    sheet.moved = true;
    document.documentElement.classList.toggle('sheet-full', name === 'full'); // style.css joins the top controls to a full panel
    sheet.say();
    const next = sheet[name];
    const growing = next > sheet.h;
    place(next, true);
    if (growing) fitBody();
    onSnap(name);
    setTimeout(fitBody, 340);
  };

  const release = (v, lastT) => {
    const speed = performance.now() - lastT > 90 ? 0 : v * 170; // a finger that stopped before lifting has no flick left
    const aim = sheet.h + speed;
    const best = SNAPS.reduce((a, b) => (Math.abs(sheet[b] - aim) < Math.abs(sheet[a] - aim) ? b : a));
    sheet.to(best);
  };

  const begin = (y) => { drag = {y, h: sheet.h, lastY: y, lastT: performance.now(), v: 0, moved: false}; body.style.height = `${sheet.full - grip.offsetHeight}px`; };
  const move = (y) => {
    const now = performance.now();
    const dt = Math.max(1, now - drag.lastT);
    drag.v = 0.7 * ((drag.lastY - y) / dt) + 0.3 * drag.v;
    drag.lastY = y;
    drag.lastT = now;
    if (Math.abs(y - drag.y) > 5) drag.moved = true;
    place(Math.max(sheet.peek * 0.8, Math.min(sheet.full, drag.h + drag.y - y)), false);
  };

  let gripPointer = null, dragged = false;
  grip.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    gripPointer = e.pointerId;
    dragged = false;
    grip.setPointerCapture(e.pointerId);
    begin(e.clientY);
  });
  grip.addEventListener('pointermove', (e) => { if (e.pointerId === gripPointer && drag) move(e.clientY); });
  grip.addEventListener('pointerup', (e) => {
    if (e.pointerId !== gripPointer || !drag) return;
    dragged = drag.moved;
    if (dragged) release(drag.v, drag.lastT);
    gripPointer = null;
    drag = null;
    fitBody();
  });
  const cancel = () => {
    drag = null;
    place(sheet[sheet.snap], false);
    fitBody();
  };
  grip.addEventListener('pointercancel', (e) => {
    if (e.pointerId !== gripPointer) return;
    gripPointer = null;
    cancel();
  });
  grip.addEventListener('click', (e) => {
    if (!dragged || e.detail === 0) sheet.to(SNAPS[(SNAPS.indexOf(sheet.snap) + 1) % SNAPS.length]);
    dragged = false;
  });
  grip.addEventListener('keydown', (e) => {
    const i = SNAPS.indexOf(sheet.snap);
    if (e.key === 'ArrowUp') { e.preventDefault(); sheet.to(SNAPS[Math.min(2, i + 1)]); }
    if (e.key === 'ArrowDown') { e.preventDefault(); sheet.to(SNAPS[Math.max(0, i - 1)]); }
  });

  // Pulling down on a list already at its top lowers the sheet, and swiping up on a peek sheet expands it. Sliders are left alone.
  let pull = null;
  body.addEventListener('touchstart', (e) => {
    if (pull?.on) cancel();
    if (e.touches.length !== 1 || e.target.closest('input[type=range], .tut-topics, .ws-tabs') || !dock.classList.contains('is-sheet')) { pull = null; return; }
    pull = {x: e.touches[0].clientX, y: e.touches[0].clientY, scroller: e.target.closest('.ws-scroll') ?? e.target.closest('.panel'), on: false};
  }, {passive: true});
  body.addEventListener('touchmove', (e) => {
    if (!pull) return;
    const y = e.touches[0].clientY, dy = y - pull.y;
    if (!pull.on) {
      if (Math.abs(e.touches[0].clientX - pull.x) > Math.max(8, Math.abs(dy))) { pull = null; return; }
      if (Math.abs(dy) < 8) return;
      const canLower = dy > 0 && (pull.scroller?.scrollTop ?? 0) <= 0 && sheet.snap !== 'peek';
      const canRaise = dy < 0 && (sheet.snap === 'peek' || (sheet.snap === 'half' && (pull.scroller?.scrollTop ?? 0) <= 0));
      if (!canLower && !canRaise) { pull = null; return; }
      pull.on = true;
      begin(y);
    }
    if (e.cancelable) e.preventDefault();
    move(y);
  }, {passive: false});
  body.addEventListener('touchend', () => {
    if (pull?.on && drag) { const d = drag; drag = null; release(d.v, d.lastT); }
    pull = null;
  });
  body.addEventListener('touchcancel', () => { if (pull?.on) cancel(); pull = null; });
  return sheet;
}

export function createFrame(app, onMode, onHome) {
  const {store, ui} = app;
  const bike = app.pack?.id === 'c5';
  const wide = matchMedia(RAIL);
  const tablet = matchMedia('(min-width: 700px) and (min-height: 541px)');
  const shortTouch = matchMedia('(pointer: coarse) and (orientation: landscape) and (max-height: 520px) and (max-width: 999px)');
  const modes = h('nav.modes');
  const modeBtn = {};
  for (const m of MODES) {
    modeBtn[m] = h('button.mode', {type: 'button', dataset: {mode: m}, onclick: () => {
      onMode(m);
    }});
    modes.append(modeBtn[m]);
  }
  const brandName = h('span.brand-name');
  const brand = h('button.brand', {type: 'button', onclick: onHome}, brandName);
  const searchWords = h('span');
  const searchBtn = h('button.search-btn', {type: 'button', onclick: () => ui.openSearch()}, [icon('search'), searchWords, h('kbd', /Mac|iP/.test(navigator.platform) ? 'Cmd K' : 'Ctrl K')]);
  const carBtn = h('button.car-btn', {type: 'button', onclick: () => ui.openCar()});
  // Each language names itself, so a reader who cannot read the page can still find their own. A phone has no room for it
  // in the top bar: there it is the first thing in Settings, behind the gear, which needs no words.
  const langs = seg({options: [{value: 'en', label: 'EN', aria: 'English'}, {value: 'fr', label: 'FR', aria: 'Français'}], value: store.get().lang, onChange: async (v) => { await app.setLang(v); langs.set(store.get().lang); }, className: 'seg-lang'});
  const spacer = h('div.top-space');
  // Units and large text are set once and left: one quiet button holds them, on every screen.
  const menuBtn = h('button.toggle.top-menu', {type: 'button', onclick: () => {
    const phone = document.documentElement.classList.contains('touch-nav');
    const langPick = seg({label: t('Language'), options: [{value: 'en', label: 'English'}, {value: 'fr', label: 'Français'}], value: store.get().lang, onChange: async (v) => { d.close(); await app.setLang(v); }, className: 'seg-wide'});
    langPick.classList.add('menu-lang');
    const d = dialog({title: t('Settings'), body: [
      phone && h('h3.lab', t('Language')),
      phone && langPick,
      h('h3.lab', t('Appearance')),
      seg({label: t('Appearance'), options: [{value: 'auto', label: t('Auto|appearance')}, {value: 'light', label: t('Light|appearance')}, {value: 'dark', label: t('Dark|appearance')}], value: store.get().theme, onChange: (v) => store.set({theme: v}), className: 'seg-wide'}),
      h('h3.lab', t('Tightening units')),
      seg({label: t('Tightening units'), options: [{value: 'nm', label: 'Nm'}, {value: 'lbft', label: 'lb ft'}], value: store.get().units, onChange: (v) => store.set({units: v}), className: 'seg-wide'}),
      h('h3.lab', t('Large text')),
      h('button.btn.menu-garage', {type: 'button', onclick: () => { store.set({garage: !store.get().garage}); d.close(); }}, store.get().garage ? t('Turn large text off') : t('Turn large text on')),
      h('button.btn.menu-feedback', {type: 'button', onclick: () => { d.close(); ui.feedback(); }}, t('Send feedback')),
      h('button.link.menu-privacy', {type: 'button', onclick: () => { d.close(); openPrivacy(app); }}, t('Privacy')),
    ]});
  }});
  const heading = h('h1.vh');
  menuBtn.innerHTML = GEAR;
  const top = h('header.top', [heading, brand, spacer, searchBtn, carBtn, langs, menuBtn]);

  const dockTitle = h('span.dock-title');
  const grip = h('button.dock-grip', {type: 'button'}, [h('i.grip-bar'), dockTitle]);
  const dockBody = h('div.dock-body', {role: 'main'});
  const dock = h('aside.dock', [grip, dockBody]);

  function paint() {
    modes.setAttribute('aria-label', t('Modes'));
    for (const m of MODES) {
      const motorcycle = bike && m === 'explore';
      modeBtn[m].replaceChildren(icon(motorcycle ? 'motorcycle' : MODE_ICON[m]), h('span.mode-label', motorcycle ? t('The bike') : t(TITLES[m])));
    }
    searchBtn.setAttribute('aria-label', t('Search everything'));
    heading.textContent = brandName.textContent = APP_NAME;
    brand.title = bike ? t('Whole bike') : t('Back to the whole car');
    searchWords.textContent = t('Search everything');
    searchWords.dataset.short = t('Find'); // the narrow top bar shows this one
    carBtn.setAttribute('aria-label', bike ? t('Your vehicle') + ' · ' + app.pack.name : t('Your car. Change it'));
    langs.setAttribute('aria-label', t('Language'));
    menuBtn.setAttribute('aria-label', t('Settings'));
    menuBtn.title = t('Settings');
    dock.setAttribute('aria-label', t('Panel'));
  }
  function place(rail, hasModel) {
    const root = document.documentElement, el = dock.parentElement;
    root.classList.toggle('layout-stacked', tablet.matches && innerHeight >= innerWidth && hasModel);
    dock.classList.toggle('is-sheet', !rail);
    root.classList.toggle('layout-rail', rail);
    root.classList.toggle('layout-sheet', !rail);
    if (rail) { dock.style.height = ''; dock.style.transform = ''; dockBody.style.height = ''; }
    grip.tabIndex = rail ? -1 : 0;
    const tabs = !rail || shortTouch.matches;
    root.classList.toggle('touch-nav', tabs);
    if (tabs && modes.parentElement !== el) {
      el.insertBefore(modes, dock.nextSibling);
      langs.after(searchBtn);
    } else if (!tabs && modes.parentElement !== top) {
      top.insertBefore(modes, spacer);
      top.insertBefore(searchBtn, carBtn);
    }
  }
  return {wide, tablet, shortTouch, modes, modeBtn, top, menuBtn, carBtn, langs, dock, dockBody, grip, dockTitle, paint, place};
}

export function cameraMenu(viewBar) {
  // A phone has no room for ten camera buttons beside the car: one button opens them. system.css shows it on a sheet layout only.
  const viewsBtn = h('button.view.views-open', {type: 'button', 'aria-expanded': 'false', onclick: () => openViews(!viewBar.classList.contains('open'))});
  const openViews = (on) => {
    viewBar.classList.toggle('open', on);
    viewsBtn.setAttribute('aria-expanded', String(on));
    viewsBtn.replaceChildren(on ? icon('x') : t('Views'));
    viewsBtn.setAttribute('aria-label', on ? t('Close the camera views') : t('Camera views'));
  };
  viewBar.prepend(viewsBtn);

  return openViews;
}

export function screenLock(store) {
  let lock = null;
  async function keepAwake(on) {
    if (!on) { lock?.release().catch(() => {}); lock = null; return false; }
    if (lock || !navigator.wakeLock) return !!lock;
    try {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => { lock = null; });
      return true;
    } catch { return false; }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && store.get().garage) keepAwake(true); });
  return keepAwake;
}

export function placeHots(stage, spots, introEl) {
  const {w, h: H} = stage.size, {top: above, right: r, bottom: b} = stage.insets;
  const blocked = introEl?.getBoundingClientRect();
  const taken = [];
  for (const s of spots) {
    const p = stage.project(s.at);
    s.node.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
    s.width ??= s.node.querySelector('.hot-text').offsetWidth + 30;
    const flip = p.x > w - r - s.width;
    s.node.classList.toggle('flip', flip);
    // A label that would land on the heading, or off the free area, stays a plain dot. No room for a dot, no spot.
    const x0 = flip ? p.x - s.width : p.x, x1 = flip ? p.x : p.x + s.width;
    const onIntro = blocked && x0 < blocked.right && x1 > blocked.left && p.y - 16 < blocked.bottom && p.y + 16 > blocked.top;
    const onLabel = taken.some((o) => x0 < o.x1 && x1 > o.x0 && Math.abs(p.y - o.y) < 32);
    const dot = onIntro || onLabel || x0 < 4 || x1 > w - r - 4;
    s.node.classList.toggle('dot-only', dot);
    if (!dot) taken.push({x0, x1, y: p.y});
    s.node.hidden = p.y < above || p.y > H - b;
  }
}
