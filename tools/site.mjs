#!/usr/bin/env node
// Builds the site that stands behind the apps, into dist-site/ or the folder named: the home, privacy and help pages in
// both languages, and the feedback server (worker/_worker.js and _routes.json). The workshop itself is not on the site.
// tools/deploy.mjs publishes this folder.
//   node tools/site.mjs [<folder>]
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {french} from './french.mjs';
import {writePages} from './pages.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.resolve(process.argv[2] ?? path.join(ROOT, 'dist-site'));

fs.mkdirSync(OUT, {recursive: true});
const written = writePages(OUT, french());
for (const f of ['_worker.js', '_routes.json']) fs.copyFileSync(path.join(ROOT, 'worker', f), path.join(OUT, f));
console.log(`${path.relative(ROOT, OUT) || OUT}/  ${written.join(', ')}, and the feedback server`);
