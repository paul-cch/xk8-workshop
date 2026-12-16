#!/usr/bin/env node
// Check the picture a phone user actually sees. The renderer and the pick buffer can both be correct
// while Chromium omits the canvas behind an opaque sheet. Run after a build with WebGL available.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {APP, launch} from './app.mjs';

const browser = await launch(chromium, {args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu']});
try {
  const page = await browser.newPage({
    viewport: {width: 390, height: 664}, deviceScaleFactor: 2, hasTouch: true, isMobile: true, reducedMotion: 'reduce',
  });
  await page.goto(APP);
  await page.waitForFunction(() => window.__xk8, null, {timeout: 120000});
  await page.evaluate(async () => {
    const app = window.__xk8;
    if (app.noGL) throw new Error('The job picture check requires WebGL');
    app.store.set({mode: 'jobs', job: {id: 'oil-filter', step: 3}, view: null});
    await new Promise((resolve) => setTimeout(resolve, 550)); // the camera waits for the lift
    await app.settle(30000);
    if (!app.pose.focus.includes('engine.oil-drain-plug')) throw new Error('Update the drain step fixture');
  });
  // Only the unobstructed middle of the stage, excluding controls and sheet text.
  const png = await page.screenshot({clip: {x: 65, y: 65, width: 260, height: 100}, scale: 'css'});
  const highlighted = await page.evaluate(async (src) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.drawImage(img, 0, 0);
    const {data} = ctx.getImageData(0, 0, img.width, img.height);
    let count = 0;
    for (let i = 0; i < data.length; i += 4) {
      const [r, g, b] = data.subarray(i, i + 3);
      if (r > 145 && r > g * 1.4 && r > b * 1.6) count++;
    }
    return count;
  }, 'data:image/png;base64,' + png.toString('base64'));
  assert.ok(highlighted > 30, 'The highlighted drain plug is missing above the job panel');
  console.log('Visible drain plug in the phone screenshot, ' + highlighted + ' highlighted pixels');
} finally {
  await browser.close();
}
