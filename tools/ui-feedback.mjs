#!/usr/bin/env node
// node tools/ui-feedback.mjs after a build. A small phone, a false success from the network and a read-only queue.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {APP, launch, seed} from './app.mjs';

const browser = await launch(chromium, {args: ['--disable-webgl']});
try {
  const p = await browser.newPage({viewport: {width: 320, height: 568}, hasTouch: true, isMobile: true, reducedMotion: 'reduce'});
  const errors = [], posts = [];
  p.on('pageerror', (err) => errors.push(err.message));
  await p.route('https://xk8.paulcouach.com/api/feedback', (r) => {
    posts.push(r.request().postDataJSON());
    return r.fulfill({status: 200, headers: {'access-control-allow-origin': APP.slice(0, -1)},
      body: posts.length === 1 ? '<html>Service unavailable</html>' : '{"ok":true}'});
  });
  await seed(p, {lang: 'fr', garage: true, chosen: true,
    variant: {engine: '4.2', induction: 'sc', body: 'convertible', my: 2004, market: 'us', serial: 'A12345'}});
  await p.goto(APP);
  await p.tap('.top-menu');
  await p.tap('.menu-feedback');
  const readable = () => p.locator('.fb-send').evaluate((el) => {
    const s = getComputedStyle(el), r = el.getBoundingClientRect();
    return s.color !== s.backgroundColor && r.bottom <= innerHeight && r.height >= 44;
  });
  assert.ok(await readable(), 'visible Send button in large text');
  await p.tap('.fb-choice input[value=idea]');
  await p.fill('#fb-message', 'Une idée');
  await p.fill('#fb-contact', 'adresse');
  await p.tap('.fb-send');
  await p.waitForSelector('.fb-problem:not([hidden])');
  assert.equal(posts.length, 0, 'an invalid address stays on the device');
  assert.match(await p.textContent('.fb-problem'), /adresse e-mail/);
  assert.equal(await p.evaluate(() => document.activeElement.id), 'fb-contact');
  assert.ok(await p.evaluate(() => {
    const rect = (s) => document.querySelector(s).getBoundingClientRect();
    return rect('#fb-contact').top >= rect('.dlg-head').bottom && rect('.fb-problem').bottom <= rect('.fb-send').top;
  }), 'the address and validation message are both in view');
  await p.fill('#fb-contact', 'owner@example.com');
  await p.clock.install();
  await p.tap('.fb-send');
  await p.waitForSelector('.fb-done');
  assert.ok(await readable(), 'visible Close button in large text');
  const key = 'xk8-feedback-queue';
  const queue = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  assert.equal(posts.length, 1);
  assert.ok(!JSON.stringify(posts).includes('A12345'), 'the VIN serial stays on the device');
  assert.deepEqual(await queue(), posts, 'a 200 without a receipt leaves the message queued');

  // A successful post followed by a failed queue write must not send the same email in a loop.
  await p.evaluate((k) => {
    const [item] = JSON.parse(localStorage.getItem(k));
    localStorage.setItem(k, JSON.stringify([item, item])); // two separate, identical reports
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === k && !window.writable) {
        window.blocked = (window.blocked || 0) + 1;
        throw new Error('Read only');
      }
      write.call(this, name, value);
    };
  }, key);
  await p.clock.fastForward(301000); // retries even if there was no offline/online event
  await p.waitForFunction(() => window.blocked === 1);
  await p.evaluate(() => window.dispatchEvent(new Event('online')));
  assert.equal(await p.evaluate(() => window.blocked), 2, 'retries the write before posting anything else');
  assert.equal(posts.length, 2);
  await p.evaluate(() => { window.writable = true; window.dispatchEvent(new Event('online')); });
  await p.waitForFunction((k) => !localStorage.getItem(k), key);
  assert.deepEqual(posts, [posts[0], posts[0], posts[0]], 'one failed attempt, then two separate receipts');

  // Do not replace damaged local data with a new queue or claim the new message is safe.
  await p.tap('.fb-done .fb-send');
  await p.tap('.top-menu');
  await p.tap('.menu-feedback');
  await p.tap('.fb-choice input[value=wrong]');
  await p.fill('#fb-message', 'À vérifier');
  await p.evaluate((k) => localStorage.setItem(k, '[broken'), key);
  await p.context().setOffline(true);
  await p.waitForFunction(() => !navigator.onLine);
  await p.tap('.fb-send');
  await p.waitForSelector('.fb-problem:not([hidden])');
  assert.equal(await p.evaluate((k) => localStorage.getItem(k), key), '[broken');
  assert.equal(await p.inputValue('#fb-message'), 'À vérifier');
  assert.ok(await p.isEnabled('.fb-send'));
  assert.equal(posts.length, 3);
  assert.deepEqual(errors, []);
  console.log('Narrow French feedback, validation, privacy, retry and queue recovery passed');
} finally {
  await browser.close();
}
