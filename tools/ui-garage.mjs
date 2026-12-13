#!/usr/bin/env node
// Use the actual packaged app and storage bridge, with no GPU or external requests.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {APP, SAVED, launch, seed, sharedPdf} from './app.mjs';
import {packs} from '../src/garage/catalogue.js';

const browser = await launch(chromium, {args: ['--disable-webgl']});
try {
  const c = await browser.newContext({viewport: {width: 360, height: 740}, isMobile: true, hasTouch: true, reducedMotion: 'reduce'});
  const errors = [];
  c.on('page', (page) => page.on('pageerror', (e) => errors.push(e.message)));
  await c.route('**/*', (route) => {
    if (route.request().url().startsWith(APP)) return route.fallback();
    errors.push('Unexpected network access ' + route.request().url());
    return route.abort();
  });
  await seed(c, {chosen: true, variant: {engine: '4.2', induction: 'sc', body: 'coupe', my: 2004, market: 'uk'}});
  const p = await c.newPage();
  let report;
  await p.route('https://xk8.paulcouach.com/api/feedback', (r) => {
    report = r.request().postDataJSON();
    return r.fulfill({status: 200, headers: {'access-control-allow-origin': APP.slice(0, -1)}, body: '{"ok":true}'});
  });
  const tap = (selector) => p.locator(selector).first().click();
  const select = async (id) => {
    await tap('.car-btn, .g-car');
    await tap('[data-car="' + id + '"]');
    await p.waitForURL((u) => u.searchParams.get('car') === id);
    if (id === 'x100') await p.waitForFunction(() => window.__xk8);
    else await p.locator('.g-car').waitFor();
  };
  await p.goto(APP);
  await p.waitForFunction(() => window.__xk8);
  for (const pack of packs) {
    await select(pack.id);
    assert.ok((await p.innerText('.g-car')).includes(pack.name));
    assert.equal(await p.locator('.g-flat .g-row').count(), 22);
    await tap('[data-part=engine]');
    assert.ok(await p.locator('.g-tutorial').count());
    await tap('[data-tab=jobs]');
    assert.equal(await p.locator('[data-job]').count(), pack.jobs.length);
    await tap('[data-job]');
    const step = p.locator('.g-step input').first();
    assert.equal(await step.isChecked(), false);
    await step.check();
    await p.reload();
    await step.waitFor();
    assert.ok(await step.isChecked());
    const card = await sharedPdf(p);
    assert.ok(card.includes(pack.name) && card.includes('[x]') && !card.includes('XKR'));
    await tap('[data-tab=tutorials]');
    assert.equal(await p.locator('.g-tutorial').count(), pack.tutorials.length);
    await tap('.g-scroll [data-v=video]');
    assert.deepEqual(await p.locator('.g-tutorial').evaluateAll((links) => links.map((a) => a.getAttribute('href'))),
      pack.tutorials.filter((x) => x.kind === 'video').map((x) => x.url));
    await p.fill('.g-search', 'xyz-no-results');
    assert.equal(await p.locator('.g-tutorial').count(), 0);
    await p.goBack();
    assert.ok(await step.isChecked());
    await tap('[data-tab=specs]');
    assert.equal(await p.locator('.g-fact .g-source').count(), pack.specs.length);
    assert.ok(!(await p.innerText('.g-frame')).match(/Jaguar|XK8|undefined/));
  }
  await tap('.g-options');
  await tap('.g-settings .btn:last-of-type');
  await tap('.fb-choice input[value=idea]');
  await p.fill('#fb-message', 'Test');
  await tap('.fb-send');
  await p.locator('.fb-done').waitFor();
  assert.equal(report.car, packs[1].series);
  assert.equal(report.page, '#/garage/996/specs');
  // The last vehicle survives a cold start. A Jaguar link overrides that preference for a single visit.
  await p.goto(APP);
  await p.locator('.g-car').waitFor();
  assert.ok((await p.innerText('.g-car')).includes('911'));
  await tap('.g-options');
  await tap('.g-settings [data-v=fr]');
  await p.waitForSelector('html[lang=fr] .g-car');
  await select('r50');
  await tap('[data-tab=jobs]');
  assert.ok((await p.innerText('.g-scroll')).includes(packs[0].jobs[0].title[1]));
  await tap('[data-job]');
  assert.ok(await p.isChecked('.g-step input'));
  await tap('.g-options');
  await tap('.g-settings [data-v=dark]');
  await tap('.g-settings .btn');
  await p.setViewportSize({width: 320, height: 640});
  assert.ok(await p.locator('html.dark.garage .g-scroll').count());
  assert.ok(await p.evaluate(() => [...document.querySelectorAll('.g-sheet,.g-scroll,.g-tabs,.g-bar')].every((n) => n.scrollWidth <= n.clientWidth + 1)));
  await p.setViewportSize({width: 640, height: 360});
  assert.ok(await p.locator('.g-scroll').evaluate((n) => n.clientHeight >= 135), 'landscape large text needs a usable sheet');
  await p.goto(APP + 'index.html#/jobs');
  await p.waitForFunction(() => window.__xk8);
  assert.equal(await p.evaluate(() => window.__xk8.store.get().mode), 'jobs');
  await p.evaluate(() => { location.hash = '#/garage/996/jobs?l=fr'; });
  await p.locator('[data-job]').first().waitFor();
  assert.ok((await p.innerText('.g-car')).includes('911'));
  await p.goto(APP + 'index.html#/garage/996');
  await p.locator('[data-part=engine]').waitFor();
  await p.goto(APP);
  await p.locator('.g-car').waitFor();
  assert.ok((await p.innerText('.g-car')).includes('MINI'));
  await select('x100');
  const saved = await p.evaluate((key) => JSON.parse(localStorage.getItem(key)), SAVED);
  assert.equal(saved.variant.induction, 'sc');
  assert.equal(saved.variant.my, 2004);
  // A failed read must never let a new tick overwrite other saved work.
  const q = await c.newPage();
  await q.addInitScript(() => {
    const read = Storage.prototype.getItem;
    Storage.prototype.getItem = function (key) {
      if (key.endsWith('-checks-r50')) throw new Error('Unavailable');
      return read.call(this, key);
    };
  });
  await q.goto(APP + 'index.html#/garage/r50/jobs/under-bonnet');
  await q.locator('.g-step').first().waitFor();
  assert.equal(await q.locator('.g-step input').first().isDisabled(), true);
  assert.ok((await q.innerText('.g-scroll')).includes('Impossible de charger'));
  assert.deepEqual(errors, []);
  console.log('Car picker, per-car progress, references, videos, PDF cards, French, cold start and Jaguar links passed.');
} finally {
  await browser.close();
}
