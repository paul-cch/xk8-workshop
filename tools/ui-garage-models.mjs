#!/usr/bin/env node
// After a build, node tools/ui-garage-models.mjs [--webkit] [--shots]. Requires a WebGL 2 context.
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {chromium, webkit} from 'playwright';
import {APP, launch} from './app.mjs';
import {packs} from '../src/garage/catalogue.js';

const useWebKit = process.argv.includes('--webkit');
const browser = await launch(useWebKit ? webkit : chromium, useWebKit ? {} : {args: ['--enable-unsafe-swiftshader']});
try {
  for (const pack of packs) {
    const p = await browser.newPage({viewport: {width: 393, height: 852}, isMobile: true, hasTouch: true, reducedMotion: 'reduce'});
    const errors = [];
    p.on('pageerror', (error) => errors.push(error.message));
    const tap = (q) => p.locator(q).first().tap();
    async function shot(label) {
      if (!process.argv.includes('--shots')) return;
      mkdirSync('dist-shots', {recursive: true});
      await p.waitForTimeout(800);
      await p.screenshot({path: 'dist-shots/' + pack.id + '-' + label + '.png'});
    }
    async function fits() {
      const sizes = await p.evaluate(() => {
        const nodes = [...document.querySelectorAll('.g-controls, .g-sheet, .g-tabs, .g-bar, .g-scroll')];
        return {over: nodes.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.className),
          height: document.querySelector('#stage').offsetHeight};
      });
      assert.deepEqual(sizes.over, [], p.url() + ' overflow ' + JSON.stringify(sizes.over));
      assert.ok(sizes.height > 65, 'canvas height ' + sizes.height);
    }
    await p.goto(APP + 'index.html?car=' + pack.id);
    await p.locator('.g-options').waitFor();
    assert.equal(await p.locator('.g-flat').count(), 0, 'WebGL required');
    await fits();
    await shot('phone');
    await tap('.g-cut');
    assert.equal(await p.getAttribute('.g-cut', 'aria-pressed'), 'true');
    await shot('cutaway');
    await p.locator('.g-explode input').fill('68');
    await shot('exploded');
    await tap('.g-reset');
    await tap('[data-part=engine]');
    assert.equal(await p.inputValue('.g-view'), 'focus');
    await shot('engine');
    await tap('[data-job]');
    const url = p.url();
    await tap('.g-reset');
    assert.equal(p.url(), url, 'reset must leave the checklist open');
    await p.selectOption('.g-view', 'side');
    assert.equal(await p.inputValue('.g-view'), 'side');
    await p.selectOption('.g-view', 'focus');
    await tap('[data-tab=run]');
    await tap('.g-play .g-primary');
    await p.fill('#g-rpm', '3000');
    await tap('.seg-gear [data-v="3"]');
    assert.equal(await p.locator('.g-play .g-primary').getAttribute('aria-pressed'), 'true');
    await shot('running');
    await tap('.g-play [data-v=drive]');
    await shot('drive');
    await tap('.g-play .g-primary');
    await tap('.g-play [data-v=engine]');
    await p.fill('.g-cycle input', '590');
    assert.equal(await p.innerText('.g-cycle button[aria-pressed=true]'), 'Compression stroke');
    assert.equal(await p.innerText('.g-cycle span'), '590°');
    await tap('.g-cycle button');
    assert.equal(await p.inputValue('.g-cycle input'), '90');
    await tap('.g-play [data-v=chassis]');
    await p.fill('.g-chassis input:first-of-type', '80');
    await p.fill('.g-chassis input:last-of-type', '70');
    await fits();
    await shot('chassis');
    await tap('.g-chassis button');
    assert.equal(await p.inputValue('.g-chassis input:first-of-type'), '0');
    await tap('[data-tab=jobs]');
    const service = pack.id === 'r50' ? 'oil-filter' : 'oil-and-filter';
    const oil = pack.jobs.find((j) => j.id === service);
    await tap('[data-job=' + service + ']');
    await tap('[data-fk=start]');
    for (const [i, part] of oil.stepParts.entries()) {
      if (i) await tap('[data-fk=next]');
      assert.equal(await p.getAttribute('[data-lift]', 'data-lift'), part);
      await fits();
    }
    await tap('[data-tab=parts]');
    await tap('[data-part=oil-filter]');
    await tap('[data-lift=oil-filter]');
    assert.equal(await p.getAttribute('[data-lift]', 'aria-pressed'), 'true');
    await shot('filter');
    await tap('[data-lift=oil-filter]');
    assert.equal(await p.getAttribute('[data-lift]', 'aria-pressed'), 'false');
    await tap('.g-options');
    await tap('.g-settings [data-v=fr]');
    await p.waitForSelector('html[lang=fr] .g-options');
    await tap('.g-options');
    await tap('.g-settings [data-v=dark]');
    await p.locator('.g-settings .dlg-close').tap();
    await shot('dark');
    await tap('.g-options');
    await tap('.g-settings .btn');
    await p.waitForSelector('html.garage');
    for (const [width, height] of [[320, 640], [640, 360], [667, 375], [1190, 760]]) {
      await p.setViewportSize({width, height});
      await fits();
      for (const tab of ['run', 'specs', 'list', 'jobs', 'tutorials', 'diagnose', 'service']) {
        await tap('[data-tab=' + tab + ']');
        await fits();
        if (tab === 'specs') {
          await tap('.g-scroll [data-v=torques]');
          await fits();
        }
        if (tab === 'tutorials') {
          await tap('.g-scroll [data-v=manual]');
          assert.equal(await p.locator('.g-results .g-tutorial').count(), pack.manuals.length);
        }
        if (tab === 'service') {
          await tap('.g-profile > summary');
          await fits();
          await tap('.g-scroll [data-v=buy]');
          await fits();
        }
        if (width === 320) await shot(tab + '-large');
      }
      if (width <= 640) await shot('large-' + width);
      await tap('.g-expand');
      assert.ok(await p.locator('#stage').evaluate((el) => el.offsetHeight >= innerHeight * 0.52));
      await tap('.g-expand');
    }
    assert.deepEqual(errors, []);
    console.log(pack.id, '3D, controls, camera reset, French and large text on phone and tablet passed.');
    await p.close();
  }
} finally {
  await browser.close();
}
