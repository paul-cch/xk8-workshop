#!/usr/bin/env node
// node tools/build.mjs && node tools/ui-c5-diagnosis.mjs
// Check the BS III chart, the offline bilingual diagnostic paths, and the state after a visit to a part.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {APP, launch, seed} from './app.mjs';
import {packs} from './garage-data.mjs';

const pack = packs.find((x) => x.id === 'c5');
const {symptoms, codes, sources, wear} = pack.diagnosis;
const chart = {'06': 'P0120', '09': 'P0105', 11: 'P0195', 15: 'P1630', 33: 'P0201', 37: 'P0351', 41: 'P0230', 66: 'P0335'};
assert.deepEqual(Object.fromEntries(Object.entries(codes).map(([code, c]) => [c.blink, code])), chart);
for (const row of [...symptoms, ...Object.values(codes), wear, pack.diagnosis.reading]) {
  assert.ok(row.src.length && row.src.every((s) => sources[s]?.url.startsWith('https://')));
}
for (const id of wear.parts) assert.ok(pack.parts[id], id);
for (const flow of symptoms) for (const answer of flow.answers) {
  for (const code of answer.codes ?? []) assert.ok(codes[code], code);
}
const browser = await launch(chromium, {args: ['--disable-webgl']});
try {
  for (const [i, lang] of ['en', 'fr'].entries()) {
    const p = await browser.newPage({viewport: {width: 320, height: 640}, isMobile: true, hasTouch: true,
      colorScheme: i ? 'dark' : 'light', reducedMotion: 'reduce'});
    const errors = [];
    p.setDefaultTimeout(3500);
    p.on('pageerror', (e) => errors.push(e.message));
    await seed(p, {lang, chosen: true});
    await p.goto(APP + 'index.html?car=c5#/garage/c5/diagnose');
    const search = p.locator('.g-scroll .g-search');
    await search.waitFor();
    assert.equal(await p.getAttribute('html', 'lang'), lang);
    const card = p.locator('.g-dtc[open]');
    for (const [query, code] of Object.entries({...chart, 'P-0335': 'P0335', '335': 'P0335',
      '3 longs et 3 courts': 'P0201', '4 long 1 short': 'P0230'})) {
      await search.fill(query);
      assert.equal(await card.getAttribute('data-code'), code, query);
      const row = codes[code], text = await card.innerText();
      assert.ok(text.includes(row.meaning[i]) && text.includes(row.check[i]), code);
      assert.equal(await card.locator('[data-part]').getAttribute('data-part'), row.part);
      assert.equal(await card.locator('[data-job]').getAttribute('data-job'), row.job);
      assert.equal(await card.locator('a').count(), row.src.length);
    }
    await search.fill('P9999');
    assert.equal(await p.locator('.g-dtc').count(), 0);
    await search.fill(i ? 'ma moto ne démarre plus' : 'my engine won’t start');
    await search.press('Enter');
    await p.waitForURL('**/diagnose/starting');
    const current = p.locator('.ws-cause[open]');
    await current.locator('.ws-cause-actions button').last().click();
    assert.equal(await p.locator('.ws-cause.is-out').count(), 1);
    await current.locator('.ws-cause-actions button').first().click();
    await p.locator('.ws-cause.is-it [data-part]').click();
    await p.waitForURL('**/parts/c5-fuse');
    await p.goBack();
    await p.locator('.ws-cause.is-it').waitFor();
    assert.equal(await p.locator('.ws-cause.is-out').count(), 1);
    await p.click('.g-symptoms .g-back');
    assert.ok((await search.inputValue()).includes(i ? 'démarre' : 'start'));
    await search.fill('');
    for (const s of symptoms) {
      await p.click('[data-tab=diagnose]');
      await p.click('.g-symptoms [data-symptom=' + s.id + ']');
      const band = p.locator('.ws-band--' + s.urgency);
      await band.waitFor();
      assert.notEqual(await band.evaluate((el) => getComputedStyle(el).backgroundColor), 'rgba(0, 0, 0, 0)');
      assert.equal(await p.locator('.ws-cause').count(), s.answers.length);
      assert.equal(await p.locator('.g-scroll').evaluate((el) => el.scrollWidth <= el.clientWidth), true, s.id);
    }
    await p.click('.g-open-search');
    await p.fill('.g-find input', '33');
    await p.keyboard.press('Enter');
    assert.equal(await card.getAttribute('data-code'), 'P0201');
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally { await browser.close(); }
console.log('Classic 500 · 8 EFI codes and symptom checks in both languages');
