#!/usr/bin/env node
// The installed Android app under real touches: the first-launch notice, 48 px targets, French, search, the Back button,
// the privacy text, sources that are named but not linked, and a pinch, a drag and a tap on the car. Needs the debug app open on one emulator or phone that adb can see (README, "Run it on a phone").
//   node tools/android-trial.mjs
//   ANDROID_SERIAL=emulator-5554 node tools/android-trial.mjs    when more than one device is attached
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {_android} from 'playwright';

const APP = 'com.paulcouach.garage';
const WHEEL = [1.294, 0.33, 0.8]; // the front wheel centre, in car coordinates

const devices = await _android.devices({omitDriverInstall: true});
const device = process.env.ANDROID_SERIAL ? devices.find((d) => d.serial() === process.env.ANDROID_SERIAL) : devices[0];
if (!device) { console.error('No Android device. Start an emulator or plug in a phone, then check `adb devices`.'); process.exit(2); }

try {
  const p = await (await device.webView({pkg: APP}, {timeout: 30000})).page();
  p.setDefaultTimeout(60000);
  await p.waitForFunction(() => window.__xk8, null, {timeout: 150000});
  const cdp = await p.context().newCDPSession(p);
  const touch = (type, touchPoints = []) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints});
  const point = (x, y, id = 1) => ({x: Math.round(x), y: Math.round(y), id});
  const tap = async (selector) => {
    const el = p.locator(selector).first();
    await el.scrollIntoViewIfNeeded();
    const r = await el.boundingBox();
    assert(r && r.width > 0, `${selector} has no size`);
    await touch('touchStart', [point(r.x + r.width / 2, r.y + r.height / 2)]);
    await touch('touchEnd');
  };
  const sideView = () => p.evaluate(async (wheel) => {
    __xk8.store.set({selected: null, job: null, view: 'side'});
    await __xk8.settle();
    return __xk8.stage.project(wheel);
  }, WHEEL);
  const camera = () => p.evaluate(() => ({dist: __xk8.rig.pose.dist, selected: __xk8.store.get().selected}));

  // Use a fresh install. Neither Back nor switching languages can acknowledge the notice.
  const notice = p.locator('.dlg-notice[open]');
  assert.equal(await notice.count(), 1, 'a fresh install is required to check the first-launch notice');
  assert.match(await notice.innerText(), /not connected with or endorsed by Jaguar/);
  await device.shell('input keyevent KEYCODE_BACK');
  await p.waitForTimeout(1000); // allow Android to put the activity in the background
  await device.shell(`am start -W -n ${APP}/.MainActivity`);
  await p.waitForFunction(() => !document.hidden);
  assert.equal(await p.evaluate(() => __xk8.store.get().warned), false);
  await tap('.dlg-notice[open] [data-v="fr"]');
  await p.getByRole('button', {name: "J'ai compris", exact: true}).waitFor();
  await tap('.dlg-notice[open] [data-v="en"]');
  await p.getByRole('button', {name: 'I understand', exact: true}).waitFor();
  assert.equal(await p.evaluate(() => __xk8.store.get().warned), false);
  await tap('.notice-ok');
  await notice.waitFor({state: 'detached'});
  assert.equal(await p.evaluate(() => __xk8.store.get().warned), true);
  console.log('ok    only I understand answers the first-launch notice');

  const targets = await p.locator('.top button:visible, .modes button:visible')
    .evaluateAll((bs) => bs.map((b) => [b.getAttribute('aria-label') || b.innerText, b.offsetWidth, b.offsetHeight]));
  assert(targets.length >= 8, 'expected the car, search, settings and five modes');
  assert(targets.every(([, w, h]) => w >= 48 && h >= 48), `a target is under 48 px: ${JSON.stringify(targets)}`);
  console.log(`ok    ${targets.length} top-bar and mode targets are 48 px or more`);

  await tap('.top-menu'); // on a phone the language is the first thing in Settings
  await tap('.menu-lang button:last-child');
  await p.waitForFunction(() => document.documentElement.lang === 'fr');
  await tap('.mode[data-mode=jobs]');
  await p.waitForFunction(() => __xk8.store.get().mode === 'jobs');
  await p.waitForTimeout(550);
  const gap = await p.evaluate(() => document.querySelector('.dock').getBoundingClientRect().top - document.querySelector('.top').getBoundingClientRect().bottom);
  assert(Math.abs(gap) < 6, `the job list starts ${gap} px below the top bar`);
  console.log('ok    French job list fills the screen under the top bar');

  await tap('.search-btn');
  await p.locator('.sb-input').fill('P0340');
  const hit = await p.locator('.sr').first().innerText();
  assert(/P0340/.test(hit), hit);
  await device.shell('input keyevent KEYCODE_BACK');
  const search = p.locator('.dlg-search');
  // The keyboard can consume the first Back. The second must close the dialog on its own.
  try {
    await search.waitFor({state: 'hidden', timeout: 3000});
  } catch (error) {
    if (error.name !== 'TimeoutError') throw error;
    await device.shell('input keyevent KEYCODE_BACK');
    await search.waitFor({state: 'hidden'});
  }
  console.log('ok    search finds P0340 and Back closes it');

  await tap('.top-menu');
  await tap('.menu-privacy');
  await p.locator('.dlg-page').waitFor();
  assert.match(await p.locator('.dlg-page').innerText(), /Ce qui reste sur votre appareil/);
  await device.shell('input keyevent KEYCODE_BACK');
  await p.locator('.dlg-page').waitFor({state: 'hidden'});
  console.log('ok    Settings opens the privacy text, in French');

  await tap('.top-menu');
  await tap('.menu-lang button:first-child');
  await p.waitForFunction(() => document.documentElement.lang === 'en');
  await tap('.mode[data-mode=explore]');

  // A fluid whose figure comes from a copy of a Jaguar manual: the source is named, and its address is not a link.
  const fluid = await p.evaluate(() => {
    const f = __xk8.data.fluids;
    const copy = (k) => /^https?:\/\/(?:www\.)?(?:jagrepair\.com|archive\.org)\//.test(f.sources[k]?.url ?? '') && f.sources[k].kind === 'factory';
    const rec = f.items.find((r) => (r.src ?? []).some(copy));
    return {id: rec.id, sources: rec.src.length, copies: rec.src.filter(copy).map((k) => f.sources[k].url)};
  });
  await p.evaluate((id) => { __xk8.ui.open('fluid', id); }, fluid.id);
  await tap('dialog[open] .prov');
  await p.locator('.dlg-prov .prov-src li').first().waitFor();
  const named = await p.locator('.dlg-prov .prov-src li').count();
  const linked = await p.locator('.dlg-prov .prov-src a').evaluateAll((as) => as.map((a) => a.href));
  assert.equal(named, fluid.sources, 'every source is named');
  assert(!linked.some((href) => fluid.copies.includes(href)), `a manual copy is linked: ${linked}`);
  await p.evaluate(() => { for (const d of [...document.querySelectorAll('dialog[open]')].reverse()) d.close(); });
  console.log(`ok    ${fluid.copies.length} of ${named} sources are manual copies, named without a link`);

  // One finger moves while the other stays put. Lifting them must zoom, not pick a part.
  let w = await sideView();
  const before = await camera();
  const a = point(w.x - 36, w.y, 1), b = point(w.x, w.y, 2);
  await touch('touchStart', [a]);
  await touch('touchStart', [a, b]);
  for (const delta of [-10, -22, -36, -48]) await touch('touchMove', [point(a.x + delta, w.y, 1), b]);
  await touch('touchEnd');
  await p.waitForTimeout(650);
  const pinched = await camera();
  assert(!pinched.selected && Math.abs(before.dist - pinched.dist) > 0.03, JSON.stringify({before, pinched}));
  console.log('ok    a pinch zooms and selects nothing');

  w = await sideView();
  await touch('touchStart', [point(w.x, w.y)]);
  await touch('touchMove', [point(w.x + 35, w.y + 8)]);
  await touch('touchMove', [point(w.x, w.y)]);
  await touch('touchEnd');
  await p.waitForTimeout(400);
  assert(!(await camera()).selected, 'a drag that returned to its start picked a part');
  console.log('ok    a drag that returns to its start selects nothing');

  w = await sideView();
  const under = await p.evaluate(async ({x, y}) => ({part: await __xk8.pick.pickAt(x, y), el: document.elementFromPoint(x, y)?.id}), w);
  assert(under.part && under.el === 'stage', JSON.stringify(under));
  await cdp.send('Input.synthesizeTapGesture', {x: w.x, y: w.y, duration: 45, tapCount: 1, gestureSourceType: 'touch'});
  await p.waitForFunction(() => !!__xk8.store.get().selected);
  console.log(`ok    a tap selects ${(await camera()).selected}`);

  // Leave MINI history behind the Carrera's first page. Android still reports canGoBack.
  await tap('.car-btn');
  await tap('[data-car=c5]');
  await p.waitForSelector('[data-part=c5-engine]');
  assert.equal(await p.locator('.g-flat').count(), 0, 'motorcycle needs WebGL');
  await tap('[data-part=c5-piston]');
  await tap('[data-lift=c5-piston]');
  await p.waitForSelector('[data-lift=c5-piston][aria-pressed=true]');
  await tap('[data-tab=run]');
  await tap('.g-play .g-primary');
  await p.waitForSelector('.g-play .g-primary[aria-pressed=true]');
  await tap('.car-btn');
  await tap('[data-car=r50]');
  await p.waitForSelector('.g-frame .car-btn');
  await tap('[data-tab=jobs]');
  await tap('.g-frame .car-btn');
  await tap('[data-car="996"]');
  await p.waitForFunction(() => document.querySelector('.g-frame .car-btn')?.innerText.includes('911'));
  await tap('[data-tab=jobs]');
  await device.shell('input keyevent KEYCODE_BACK');
  await p.waitForSelector('.g-scroll [data-part=engine]');
  await device.shell('input keyevent KEYCODE_BACK');
  // Android can suspend the WebView as soon as the app minimises. Check the foreground activity from outside it.
  const deadline = Date.now() + 15000;
  let foreground;
  do {
    await delay(250);
    const activities = (await device.shell('dumpsys activity activities')).toString();
    foreground = activities.match(/(?:topResumedActivity=|mResumedActivity[:=])[^\n]*\//)?.[0];
  } while ((!foreground || foreground.includes(APP)) && Date.now() < deadline);
  assert.ok(foreground && !foreground.includes(APP), 'Back at the first page must minimise the app');
  await device.shell(`am start -W -n ${APP}/.MainActivity`);
  await p.waitForFunction(() => !document.hidden);
  assert.match(await p.innerText('.g-frame .car-btn'), /911/, 'Back must not reopen the previous car');
  console.log('ok    Back stays within the selected car, then minimises the app');
} finally {
  await device.close();
}
