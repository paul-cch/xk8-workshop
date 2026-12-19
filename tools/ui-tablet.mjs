// Resize a running job across regular and compact windows without reloading.
// Run after npm run build. Native device family and sharing are checked by Tablet.swift.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {APP, launch} from './app.mjs';

const browser = await launch(chromium, {args: ['--enable-unsafe-swiftshader']});
try {
  const page = await browser.newPage({viewport: {width: 820, height: 1180}, isMobile: true, hasTouch: true, reducedMotion: 'reduce'});
  await page.goto(APP + 'index.html?tier=min');
  await page.waitForFunction(() => window.__xk8, null, {timeout: 120000});
  await page.addStyleTag({content: ':root { --safe-t: 24px; --safe-b: 20px; }'});
  await page.waitForFunction(() => window.__xk8.stage.insets.top >= document.querySelector('.top').offsetHeight);
  await page.evaluate(() => window.__xk8.store.set({mode: 'jobs', job: {id: 'oil-filter', step: 0}}));
  await page.locator('[data-fk="next"]:visible').tap();
  for (const [width, height, layout] of [
    [820, 1180, 'stacked'], [1180, 820, 'side'], [507, 1000, 'compact'],
    [744, 1133, 'stacked'], [1366, 1024, 'side'], [1024, 1366, 'stacked'],
  ]) {
    await page.setViewportSize({width, height});
    await page.waitForFunction(([w, h]) => {
      const {size} = window.__xk8.stage;
      return size.w === w && size.h === h;
    }, [width, height]);
    await page.evaluate(() => window.__xk8.settle());
    const state = await page.evaluate(() => {
      const {stage, store} = window.__xk8;
      const rect = (selector) => document.querySelector(selector).getBoundingClientRect();
      const dock = rect('.dock');
      const next = rect('[data-fk="next"]');
      const top = rect('.top');
      return {
        job: store.get().job, gpu: !!stage.renderer.getContext,
        mode: document.querySelector('.dock').classList.contains('is-sheet') ? 'compact' : dock.left > 0 ? 'side' : 'stacked',
        aligned: Math.abs(stage.insets.right - (dock.left > 0 ? dock.width : 0)) <= 1 &&
          Math.abs(stage.insets.bottom - (dock.left > 0 ? 0 : innerHeight - dock.top)) <= 2,
        visible: next.top >= dock.top && next.bottom <= innerHeight && next.height >= 44 && top.bottom < dock.bottom,
        toolbar: [...document.querySelectorAll('.top button')].filter(n => n.offsetWidth).every(n => {
          const r = n.getBoundingClientRect();
          return r.width >= 44 && r.height >= 44 && r.left >= 0 && r.right <= innerWidth && r.top >= 24;
        }),
      };
    });
    assert.equal(state.mode, layout);
    assert.deepEqual(state.job, {id: 'oil-filter', step: 1});
    assert.ok(state.gpu && state.visible && state.toolbar && state.aligned, width + ' ' + JSON.stringify(state));
  }
  console.log('The job and its camera space survived six tablet window sizes.');
} finally {
  await browser.close();
}
