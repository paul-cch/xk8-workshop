#!/usr/bin/env node
// Walk the bundled checklists in both languages without a GPU. Keep the rendered smoke tests separate.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {APP, launch, seed} from './app.mjs';
import {packs} from './garage-data.mjs';

const browser = await launch(chromium, {args: ['--disable-webgl']});
try {
  for (const pack of packs) for (const lang of ['en', 'fr']) {
    const context = await browser.newContext({viewport: {width: 320, height: 640}, isMobile: true, hasTouch: true});
    const errors = [];
    await seed(context, {lang, garage: true});
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(APP + 'index.html#/garage/' + pack.id + '/jobs');
    await page.waitForSelector('html[lang=' + lang + '] .g-scroll [data-job]');
    const steps = await page.evaluate(async ({jobs, lang}) => {
      const one = (selector) => document.querySelector(selector);
      let count = 0;
      const panel = one('.g-scroll');
      const check = (ok, label) => { if (!ok) throw Error(location.hash + ' ' + label); };
      const click = async (selector) => {
        const node = one(selector);
        check(node, selector);
        node.click();
        // Avoid triggering Chromium's history API rate limit on fast hosts.
        await new Promise((resolve) => setTimeout(resolve, 23));
      };
      for (const job of jobs) {
        await click('[data-job="' + job.id + '"]');
        check(panel.querySelectorAll('.g-step').length === job.steps.length, 'checklist');
        check(panel.querySelectorAll('a.g-tutorial').length === job.tutorials.length, 'tutorials');
        await click('[data-fk=start]');
        for (const [index, step] of job.steps.entries()) {
          check(location.hash.endsWith('/jobs/' + job.id + '/' + (index + 1)), 'route');
          check(one('.g-instruction')?.textContent === step.text[lang === 'fr' ? 1 : 0], 'language or step');
          check(one('.g-scroll > [data-part]')?.dataset.part === step.part, 'part');
          check(one('.ws-tick').getAttribute('aria-checked') === 'false', 'navigation ticked an unfinished step');
          check(panel.scrollWidth <= panel.clientWidth + 1, 'overflow');
          count++;
          await click('[data-fk=next]');
        }
        check(one('.g-progress')?.textContent === '0 / ' + job.steps.length, 'progress');
        if (location.hash.startsWith('#/garage/c5/')) {
          check(location.hash.endsWith('/finish'), 'final checks');
          await click('[data-fk=finish]');
        } else await click('[data-tab=jobs]');
      }
      return count;
    }, {jobs: pack.jobs, lang});
    assert.deepEqual(errors, []);
    assert.equal(steps, pack.jobs.reduce((n, x) => n + x.steps.length, 0));
    console.log(pack.id, lang, pack.jobs.length, 'jobs,', steps, 'steps');
    await context.close();
  }
} finally {
  await browser.close();
}
