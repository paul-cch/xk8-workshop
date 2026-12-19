#!/usr/bin/env node
// Builds the site that stands behind the apps, into dist-site/ or the folder named: the signed Android APK and pages in
// both languages, and the feedback server (worker/_worker.js and _routes.json). The workshop itself is not on the site.
// tools/deploy.mjs publishes this folder.
//
// It also writes sw.js. Until 4 December 2026 this address served the workshop itself, with a service worker that kept
// the whole page in the browser's cache and answered from it first. A browser that visited then would go on showing the
// old workshop for good. This sw.js replaces that worker, empties its cache, removes itself and loads the page again.
//   node tools/site.mjs [<folder>]
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {french} from './french.mjs';
import {writePages} from './pages.mjs';
import {writeApk} from './android-download.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.resolve(process.argv[2] ?? path.join(ROOT, 'dist-site'));

fs.mkdirSync(OUT, {recursive: true});
await writeApk(OUT);
for (const image of ['xk8-0.webp', 'xk8-1.webp']) fs.copyFileSync(path.join(ROOT, 'tools/site', image), path.join(OUT, image));
const written = writePages(OUT, french());
for (const f of ['_worker.js', '_routes.json']) fs.copyFileSync(path.join(ROOT, 'worker', f), path.join(OUT, f));
const RETIRE = `self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',(e)=>e.waitUntil((async()=>{
for(const k of await caches.keys())await caches.delete(k);
await self.registration.unregister();
for(const c of await self.clients.matchAll({type:'window'}))try{await c.navigate(c.url)}catch(x){}
})()));
`;
fs.writeFileSync(path.join(OUT, 'sw.js'), RETIRE);
written.push('sw.js');
console.log(`${path.relative(ROOT, OUT) || OUT}/  ${written.join(', ')}, and the feedback server`);
