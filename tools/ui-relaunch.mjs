#!/usr/bin/env node
// node tools/ui-relaunch.mjs after a build. Start without WebGL, answer the notice, then close and reopen mid-job.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {APP, SAVED, launch, seed} from './app.mjs';

const browser = await launch(chromium, {args: ['--disable-webgl']});
try {
  const ctx = await browser.newContext({viewport: {width: 1280, height: 800}, reducedMotion: 'reduce'});
  const errors = [];
  const open = async (hash = '') => {
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(APP + 'index.html' + hash);
    await p.waitForFunction(() => window.__xk8, null, {timeout: 120000});
    return p;
  };
  const variant = {engine: '4.0', induction: 'sc', my: 2001, body: 'coupe', market: 'uk', serial: 'A12345'};
  await seed(ctx, {warned: false, chosen: true, variant});
  const first = await open('#/job/brake-pads-front');
  await first.keyboard.press('Escape');
  await first.mouse.click(4, 4); // backdrop
  await first.keyboard.press('Control+k');
  assert.equal(await first.locator('.dlg-search').count(), 0);
  await first.click('.dlg-notice [data-v="fr"]');
  await first.locator('.dlg-notice[open] .dlg-title', {hasText: 'Avant de commencer'}).waitFor();
  assert.equal(await first.evaluate((key) => JSON.parse(localStorage.getItem(key)).warned, SAVED), false);
  await first.click('.notice-ok');
  await first.getByRole('button', {name: 'Brembo', exact: true}).click();
  await first.click('[data-fk="start"]');
  await first.click('[data-fk="next"]');
  await first.click('[data-fk="next"]'); // third step is different for Brembo brakes
  await first.click('[data-fk="tick"]');
  const title = await first.textContent('.ws-steptitle');
  await first.waitForFunction((key) => JSON.parse(localStorage.getItem(key)).doneSteps['brake-pads-front']?.length, SAVED);
  await first.close();

  const next = await open();
  assert.equal(await next.locator('.dlg-notice').count(), 0);
  assert.equal(await next.evaluate(() => document.documentElement.lang), 'fr');
  assert.deepEqual(await next.evaluate(() => window.__xk8.store.get().variant), {...variant, brakes: 'brembo'});
  await next.click('.ex-carry');
  assert.equal(await next.textContent('.ws-steptitle'), title);
  assert.equal(await next.getAttribute('[data-fk="tick"]', 'aria-checked'), 'true');

  await next.click('.mode[data-mode="explore"]');
  assert.ok(await next.evaluate(() => document.querySelector('.banner').getBoundingClientRect().bottom <= document.querySelector('.dock').getBoundingClientRect().top), 'stacked notices leave the top of the panel usable');
  await next.click('.car-btn');
  await next.fill('.vin-input', '123');
  await next.click('.pick-foot .go');
  assert.ok(await next.locator('.vin-err').isVisible(), 'an unfinished edit cannot save the old VIN');
  await next.fill('.vin-input', 'A12346');
  await next.click('.pick-field [data-v="na"]');
  await next.click('.pick-foot .go');
  const car = await next.evaluate(() => window.__xk8.store.get().variant);
  assert.equal(car.serial, 'A12346', 'choosing a field missing from the serial keeps the serial');
  assert.equal(car.brakes, undefined, 'a different car does not inherit the brake option');
  assert.equal(await next.evaluate(() => window.__xk8.store.get().job), null, 'a change of car clears the shortcut to the previous step');
  await next.click('.ex-carry');
  assert.equal(await next.evaluate(() => window.__xk8.store.get().job.step), 0, 'the old step is Brembo-only, so Carry on uses the first unticked one');
  await next.click('.mode[data-mode="explore"]');
  await next.keyboard.press('Control+k');
  await next.fill('.sb-input', 'P-0010');
  assert.equal(await next.locator('.sb-list .sr').count(), 0, 'this code is for another engine');
  await next.click('.sb-list .chip');
  assert.match(await next.textContent('.sb-list .sr'), /P0010/);
  await next.keyboard.press('Escape');
  await next.setViewportSize({width: 390, height: 750});
  await next.waitForSelector('html.layout-sheet');
  assert.equal(await next.locator('.mode[data-mode="run"]').isVisible(), false, 'no 3D tab without WebGL');
  await next.evaluate(() => window.__xk8.store.set({garage: true}));
  assert.ok(await next.evaluate(() => getComputedStyle(document.querySelector('.banner .link')).color !== getComputedStyle(document.querySelector('.banner')).backgroundColor), 'large text keeps banner links legible');
  await next.evaluate(() => window.__xk8.store.set({garage: false}));
  await next.waitForFunction((key) => !JSON.parse(localStorage.getItem(key)).garage, SAVED);
  const job = await open('#/job/oil-filter');
  await job.setViewportSize({width: 390, height: 750});
  await job.evaluate(() => window.__xk8.setLang('en'));
  await job.waitForSelector('[data-fk="addlist"]');
  assert.ok(await job.evaluate(() => {
    const rect = (fk) => document.querySelector('[data-fk="' + fk + '"]').getBoundingClientRect();
    const add = rect('addlist'), pdf = rect('pdf');
    return Math.abs(add.top - pdf.top) < 1 && Math.min(add.height, pdf.height) >= 44;
  }), 'the shopping and PDF actions fit side by side at normal text size');
  assert.deepEqual(errors, []);
  console.log('First launch, French, brake choice, saved step, tick and change of car passed');
} finally {
  await browser.close();
}
