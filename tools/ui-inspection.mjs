#!/usr/bin/env node
// node tools/ui-inspection.mjs after a build. Check an owner's car and a car for sale, then reopen the saved inspection.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {APP, SAVED, launch, sharedPdf} from './app.mjs';

const browser = await launch(chromium, {args: ['--disable-webgl']});
try {
  const p = await browser.newPage({viewport: {width: 390, height: 844}, hasTouch: true, reducedMotion: 'reduce'});
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {value: {writeText: async (text) => { window.copied = text; }}}));
  await p.addInitScript((key) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({
      tab: 'constructor', miles: 42000, lastDate: 'not-a-date',
      done: {'service.brake-fluid': {miles: 40000, date: '2025-02-29'}, 'service.accessory-belt': {miles: 38000, date: '2024-02-29'}},
    }));
  }, SAVED + '-plan');
  await p.goto(APP + 'index.html#/plan');
  const field = (key) => p.locator(`[data-fk="${key}"]`);
  const car = p.getByRole('combobox', {name: 'Car being checked'});
  const vin = field('cand-vin');
  const reports = async () => {
    await p.evaluate(() => { window.copied = null; });
    await p.getByRole('button', {name: 'Copy report'}).click();
    const text = await p.evaluate(() => window.copied);
    const html = await sharedPdf(p);
    assert.ok(text && html, 'both reports produced');
    return [text, html];
  };
  assert.equal(await field('svc-miles').inputValue(), '42000');
  assert.equal(await field('svc-date').inputValue(), '');
  assert.equal(await p.locator('[data-rec="service.brake-fluid"] button[aria-pressed]').getAttribute('aria-pressed'), 'false');
  assert.equal(await p.locator('[data-rec="service.accessory-belt"] button[aria-pressed]').getAttribute('aria-pressed'), 'true');
  await field('svc-miles').fill('68123');
  await field('tab-inspect').click();
  await field('bad-papers-history').click();
  await car.selectOption('new');
  await p.getByText('Its name, VIN and price (optional)').click();
  await field('cand-name').fill('At the dealer');
  assert.equal(await car.locator('option:checked').textContent(), 'At the dealer');
  assert.equal(await field('bad-papers-history').getAttribute('aria-pressed'), 'false');

  await vin.fill('SAJJGAFF3AR040722');
  assert.ok(await vin.evaluate((el) => el.scrollWidth <= el.clientWidth), 'all 17 VIN characters fit');
  assert.ok(await vin.evaluate((el) => el === document.activeElement), 'the keyboard stays on the VIN');
  assert.equal(await field('ok-roof-cycle').count(), 1);
  assert.equal(await field('ok-box-4-2').count(), 0);
  await field('ok-papers-history').click();
  for (const report of await reports()) {
    assert.match(report, /1999 XKR 4.0 convertible/);
    assert.doesNotMatch(report, /68,?123/);
  }
  await vin.fill('A42587');
  assert.equal(await field('ok-box-4-2').count(), 1);
  assert.equal(await field('ok-roof-cycle').count(), 1, 'a serial cannot rule out a convertible');
  await vin.fill('999999');
  assert.ok(await p.getByText(/past the end of the numeric series/).isVisible());
  await vin.fill('SAJAC41P452A42587');
  assert.equal(await field('ok-roof-cycle').count(), 0);
  await vin.clear();
  assert.equal(await field('ok-roof-cycle').count(), 1);
  await p.reload();
  assert.equal(await field('ok-papers-history').getAttribute('aria-pressed'), 'true');
  for (const report of await reports()) {
    assert.match(report, /XK8 or XKR/);
    assert.doesNotMatch(report, /2005 XK8|1999 XK8|68,?123/);
  }
  await car.selectOption('');
  assert.equal(await field('bad-papers-history').getAttribute('aria-pressed'), 'true');
  for (const report of await reports()) assert.match(report, /68,123 miles/);
  assert.deepEqual(errors, []);
  console.log('Inspection marks, VIN filtering, saved candidate and mileage in both reports passed');
} finally {
  await browser.close();
}
