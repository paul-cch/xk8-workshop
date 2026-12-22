#!/usr/bin/env node
// After a build, node tools/ui-garage-models.mjs [--webkit] [--shots]. Requires a WebGL 2 context.
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {chromium, webkit} from 'playwright';
import {APP, launch} from './app.mjs';
import {packs} from './garage-data.mjs';

const useWebKit = process.argv.includes('--webkit');
const browser = await launch(useWebKit ? webkit : chromium, useWebKit ? {} : {args: ['--enable-unsafe-swiftshader']});
try {
  for (const pack of packs) {
    const p = await browser.newPage({viewport: {width: 393, height: 852}, isMobile: true, hasTouch: true, reducedMotion: 'reduce'});
    const bike = pack.id === 'c5';
    const prefix = bike ? 'c5-' : '';
    const errors = [];
    p.on('pageerror', (error) => errors.push(error.message));
    const tap = (q) => p.locator(q).first().tap();
    const miss = async () => {
      const {x, y, height} = await p.locator('#stage').boundingBox();
      const before = await p.evaluate(() => [location.hash, history.length]);
      const aim = bike ? await p.locator('.top').evaluate((bar) => bar.offsetHeight + 5) : y + height / 2;
      await p.touchscreen.tap(x + 10, aim);
      assert.deepEqual(await p.evaluate(() => [location.hash, history.length]), before, 'a missed tap must not navigate');
    };
    async function shot(label) {
      if (!process.argv.includes('--shots')) return;
      mkdirSync('dist-shots', {recursive: true});
      await p.waitForTimeout(800);
      await p.screenshot({path: 'dist-shots/' + pack.id + '-' + label + '.png'});
    }
    async function fits() {
      const sizes = await p.evaluate(() => {
        const nodes = [...document.querySelectorAll('.g-controls, .g-sheet, .g-tabs, .g-bar, .g-scroll, .classic .top, .classic .modes, .classic .dock')];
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
    if (bike) {
      assert.equal(await p.locator('.modes .mode').count(), 5);
      assert.equal(await p.locator('.choice:visible').count(), 4);
      assert.equal(await p.locator('.views-open').isVisible(), false);
      await p.setViewportSize({width: 1280, height: 800});
      await p.waitForSelector('.hot');
      assert.equal(await p.locator('.hot').count(), 3);
      await p.setViewportSize({width: 393, height: 852});
      await p.waitForSelector('html.layout-sheet .choice');
      await tap('.choice[data-what=how]');
      assert.equal(await p.getAttribute('.g-play .g-primary', 'aria-pressed'), 'true');
      await tap('[data-tab=parts]');
      await tap('.views-open');
      await tap('[data-view=motor]');
      assert.equal(await p.getAttribute('[data-view=motor]', 'aria-pressed'), 'true');
      await tap('.views-open');
      await tap('[data-view=hero]');
      await tap('.views-open');
      await tap('.view-orbit');
      assert.equal(await p.getAttribute('.view-orbit', 'aria-pressed'), 'true');
      await miss();
      assert.equal(await p.getAttribute('.view-orbit', 'aria-pressed'), 'false');
      await tap('.dock-grip');
      await tap('.ex-presets [data-v=motor]');
      await tap('.g-layers summary');
      assert.equal(await p.locator('.g-layers .seg').count(), 20);
      await tap('.g-layers [data-v=hide]');
      await tap('.g-reset');
      assert.equal(await p.locator('.g-layers [data-v=show][aria-pressed=true]').count(), 20);
      await tap('[data-part=c5-piston]');
      await tap('[data-isolate=c5-piston]');
      await shot('isolated');
      await tap('[data-lift=c5-piston]');
      assert.equal(await p.getAttribute('[data-isolate]', 'aria-pressed'), 'true');
      await tap('[data-isolate=c5-piston]');
      assert.equal(await p.getAttribute('[data-isolate]', 'aria-pressed'), 'false');
      await tap('[data-tab=parts]');
    }
    if (pack.id === 'r50') {
      // The manual view has no name. Sliding must still wake the renderer without
      // starting a camera flight. Compare this run's own frames, not a golden image.
      const stage = p.locator('#stage');
      const frame = async () => {
        await p.waitForTimeout(1000);
        return stage.screenshot();
      };
      const hero = await frame();
      for (let i = 0; i < 8; i++) await stage.press('ArrowLeft');
      const rotated = await frame();
      assert.ok(!hero.equals(rotated), 'manual orbit must move the camera');
      await p.locator('.g-explode input').fill('65');
      assert.ok(!rotated.equals(await frame()), 'explode must move the parts immediately');
      await p.locator('.g-explode input').fill('0');
      assert.ok(rotated.equals(await frame()), 'explode must preserve the manual camera angle');
      await tap('.g-reset');
    }
    const cut = bike ? '.tool-xray' : '.g-cut';
    await tap(cut);
    assert.equal(await p.getAttribute(cut, 'aria-pressed'), 'true');
    await shot('cutaway');
    await p.locator(bike ? '.ex-tools input' : '.g-explode input').fill(bike ? '0.68' : '68');
    await shot('exploded');
    await tap('.g-reset');
    await tap('[data-part=' + prefix + 'engine]');
    if (bike) assert.equal(await p.getAttribute('[data-view=focus]', 'aria-pressed'), 'true');
    else assert.equal(await p.inputValue('.g-view'), 'focus');
    await shot('engine');
    await tap('[data-job]');
    const url = p.url();
    if (bike) {
      await tap('.dock-grip');
      for (const view of ['hero', 'side', 'focus']) {
        await tap('.views-open');
        await tap('[data-view=' + view + ']');
        assert.equal(await p.getAttribute('[data-view=' + view + ']', 'aria-pressed'), 'true');
      }
    } else {
      await tap('.g-reset');
      await p.selectOption('.g-view', 'side');
      assert.equal(await p.inputValue('.g-view'), 'side');
      await p.selectOption('.g-view', 'focus');
    }
    assert.equal(p.url(), url, 'changing the view must leave the checklist open');
    await tap('[data-tab=run]');
    await tap('.g-play .g-primary');
    await p.fill('#g-rpm', '3000');
    await tap('.seg-gear [data-v="3"]');
    await tap('.g-options');
    await tap('.g-settings [data-v=fr]');
    await p.waitForSelector('html[lang=fr] .g-play');
    assert.equal(await p.inputValue('#g-rpm'), '3000');
    assert.equal(await p.getAttribute('.seg-gear [aria-pressed=true]', 'data-v'), '3');
    assert.equal(await p.getAttribute('.g-play .g-primary', 'aria-pressed'), 'true');
    await tap('.g-options');
    await tap('.g-settings [data-v=en]');
    await p.waitForSelector('html[lang=en] .g-play');
    assert.equal(await p.locator('.g-play .g-primary').getAttribute('aria-pressed'), 'true');
    await shot('running');
    if (bike) {
      await tap('.seg-gear [data-v="4"]');
      assert.equal(await p.inputValue('#g-rpm'), '2388');
      assert.match(await p.innerText('.g-gauges'), /53\.2 km\/h/);
      await tap('.run-btns .toggle');
      assert.equal(await p.getAttribute('.run-btns .toggle', 'aria-pressed'), 'true');
    }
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
    const service = pack.id === '996' ? 'oil-and-filter' : 'oil-filter';
    const oil = pack.jobs.find((j) => j.id === service);
    await tap('[data-job=' + service + ']');
    await tap('[data-fk=start]');
    assert.equal(await p.locator(bike ? '.top button:visible' : '.g-bar button').count(), 1);
    assert.equal(await p.locator('.g-options').isVisible(), true);
    await miss();
    await p.locator('#stage').press('Escape');
    assert.equal(await p.locator('[data-fk=next]').count(), 1);
    for (const [i, {part}] of oil.steps.entries()) {
      if (i) await tap('[data-fk=next]');
      assert.equal(await p.getAttribute('[data-lift]', 'data-lift'), part);
      await fits();
    }
    if (bike) {
      await tap('.strip-btn');
      await tap('.strip-btn');
      await tap('.g-back');
    }
    await tap('[data-tab=service]');
    const miles = p.locator('.g-service input[type=number]').first();
    await miles.fill('54321');
    await miss();
    assert.equal(await miles.inputValue(), '54321');
    await tap('.g-profile > summary');
    await tap('.g-profile details summary');
    await p.selectOption('.g-profile [name=market]', bike ? 'in' : 'us');
    const vin = p.locator('.g-profile input[type=text]');
    await vin.fill(bike ? 'ME3U3S5C1GA000000' : pack.id === 'r50' ? 'WMWRC33494T000000' : 'WP0AA2999YS600000');
    await vin.press('Enter');
    assert.equal(await vin.isVisible(), true);
    assert.equal(await vin.inputValue(), '');
    assert.equal(await p.inputValue('.g-profile [name=year]'), bike ? '2016' : pack.id === 'r50' ? '2004' : '2000');
    await tap('.g-profile [type=submit]');
    await p.locator('.g-profile:not([open])').waitFor();
    assert.equal(await miles.inputValue(), '54321', 'saving the profile keeps task drafts');
    await tap('[data-tab=parts]');
    await tap('[data-part=' + prefix + 'oil-filter]');
    await tap('[data-lift=' + prefix + 'oil-filter]');
    await tap('.g-options');
    await tap('.g-settings [data-v=lbft]');
    await tap('.g-settings .dlg-close');
    assert.equal(await p.getAttribute('[data-lift]', 'aria-pressed'), 'true');
    await shot('filter');
    await tap('[data-lift=' + prefix + 'oil-filter]');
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
        if (bike && tab === 'specs') await tap('[data-tab=service]');
        if (bike && tab === 'list') await tap('[data-tab=jobs]');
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
      if (bike) {
        if (width === 320) {
          await tap('.dock-grip');
          assert.ok(await p.locator('.dock').evaluate((el) => el.getBoundingClientRect().top >= innerHeight * 0.52));
        }
      } else {
        await tap('.g-expand');
        assert.ok(await p.locator('#stage').evaluate((el) => el.offsetHeight >= innerHeight * 0.52));
        await tap('.g-expand');
      }
    }
    assert.deepEqual(errors, []);
    console.log(pack.id, '3D, controls, camera reset, French and large text on phone and tablet passed.');
    await p.close();
  }
} finally {
  await browser.close();
}
