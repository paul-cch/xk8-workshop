// Run after tools/build.mjs. Playwright serves the app and a blank player. No video is downloaded.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {APP, launch, seed} from './app.mjs';
import {packs} from './garage-data.mjs';
import records from '../data/c5-tutorials.json' with {type: 'json'};

const pack = packs.find((x) => x.id === 'c5');
const films = new Map(pack.tutorials.filter((r) => r.kind === 'video').map((r) => [r.id, r]));
const timed = new Set();
for (const job of pack.jobs) {
  for (const step of job.steps) {
    for (const [id, sec] of Object.entries(step.cues ?? {})) {
      const label = [job.id, step.id, id, sec].join('/');
      assert.ok(job.tutorials.includes(id) && films.has(id), label);
      assert.ok(Number.isInteger(sec) && sec > 0 && sec < films.get(id).seconds, label);
      const ref = records.cueEvidence[id];
      assert.ok(ref.youtubeChapters?.includes(sec) || ref.publisherDescription?.includes(sec) ||
        sec % ref.previewIntervalSec === 0, label);
      timed.add(id);
    }
  }
}
assert.deepEqual(timed, new Set(Object.keys(records.cueEvidence)));

const browser = await launch(chromium, {args: ['--disable-webgl']});
try {
  for (const lang of ['en', 'fr']) {
    const page = await browser.newPage({viewport: {width: 375, height: 812}, locale: lang});
    page.setDefaultTimeout(5000);
    await seed(page, {chosen: true, lang});
    const frames = [];
    await page.route('https://www.youtube-nocookie.com/embed/**', (route) => {
      const url = new URL(route.request().url());
      frames.push([url.pathname, url.searchParams.get('start')]);
      return route.fulfill({contentType: 'text/html', body: '<p>Video</p>'});
    });
    const watch = page.locator('[data-fk=watch-step]');
    const next = page.locator('[data-fk=next]');
    const film = films.get(lang === 'fr' ? 'c5-video-oil-fr' : 'c5-video-oil');
    const path = '/embed/' + new URL(film.url).searchParams.get('v');
    const [first, second] = lang === 'fr' ? [290, 500] : [285, 375];
    await page.goto(APP + '?car=c5#/garage/c5/jobs/oil-filter/7');
    assert.equal(await watch.getAttribute('href'), film.url + '&t=' + first + 's');
    assert.equal(frames.length, 0);
    await watch.click();
    const seen = async (sec) => {
      await page.frameLocator('.tut-frame iframe[src*="start=' + sec + '"]').locator('p').waitFor();
      assert.equal(await page.getAttribute('.tut-out', 'href'), film.url + '&t=' + sec + 's');
    };
    await seen(first);
    await next.click();
    await seen(second);
    await page.locator('[data-fk=prev]').click();
    await seen(first);
    assert.deepEqual(frames, [first, second, first].map((sec) => [path, String(sec)]));
    await page.locator('.tut-close').click();
    await next.click();
    assert.equal(await page.locator('iframe').count(), 0);
    // A gap or a cue in a different film must never take over the selected player.
    await page.goto(APP + '?car=c5#/garage/c5/jobs/no-start/4');
    await watch.click();
    await page.frameLocator('.tut-frame iframe[src*="start=95"]').locator('p').waitFor();
    const relay = await page.getAttribute('.tut-out', 'href');
    await next.click();
    assert.equal(await watch.count(), 0);
    await next.click();
    assert.equal(await watch.getAttribute('href'), films.get('c5-video-mil').url + '&t=7s');
    assert.equal(await page.getAttribute('.tut-out', 'href'), relay);
    assert.equal(frames.length, 4);
    await page.close();
  }
  console.log('Classic 500 video cues and offline player fixtures passed in English and French.');
} finally {
  await browser.close();
}
