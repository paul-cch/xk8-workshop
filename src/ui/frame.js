import {N, t} from '../i18n.js';

export const TITLES = {explore: N('The car'), run: N('Run it'), jobs: N('Fix it'), diagnose: N('What\'s wrong'), plan: N('Upkeep')};
export const MODE_ICON = {explore: 'car', run: 'play', jobs: 'wrench', diagnose: 'pulse', plan: 'clipboard'};
export const RAIL = '(min-width: 1000px), (orientation: landscape) and (min-width: 640px)';
export const SNAPS = ['peek', 'half', 'full'];
const SNAP_WORD = {peek: N('peek'), half: N('half'), full: N('full')};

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
