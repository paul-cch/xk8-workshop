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
      for (const tab of ['tutorials', 'diagnose', 'service']) {
        await tap('[data-tab=' + tab + ']');
        await fits();
        if (tab === 'tutorials') {
          await tap('.g-scroll [data-v=manual]');
          assert.equal(await p.locator('.g-results .g-tutorial').count(), pack.manuals.length);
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
