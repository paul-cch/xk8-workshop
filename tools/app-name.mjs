#!/usr/bin/env node
// Copies the workshop's name from src/brand.js to the three places the phone projects read it: capacitor.config.json,
// the iPhone Info.plist (the name under the icon) and Android's strings.xml. `npm run mobile:sync` runs it first, so
// a rename is one edit to src/brand.js. Writes nothing when the names already match.
//   node tools/app-name.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {APP_NAME} from '../src/brand.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const xml = (s) => s.replace(/[&<>]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'}[c]));
const android = (s) => xml(s).replace(/['"]/g, '\\$&'); // a bare quote in strings.xml is syntax
const PLACES = [
  ['capacitor.config.json', /("appName": )"(?:[^"\\]|\\.)*"/, (m, key) => `${key}${JSON.stringify(APP_NAME)}`],
  ['ios/App/App/Info.plist', /(<key>CFBundleDisplayName<\/key>\s*<string>)[^<]*(<\/string>)/, (m, a, b) => `${a}${xml(APP_NAME)}${b}`],
  ['android/app/src/main/res/values/strings.xml', /(<string name="app_name">)[^<]*(<\/string>)/, (m, a, b) => `${a}${android(APP_NAME)}${b}`],
  ['android/app/src/main/res/values/strings.xml', /(<string name="title_activity_main">)[^<]*(<\/string>)/, (m, a, b) => `${a}${android(APP_NAME)}${b}`],
];

let changed = 0;
for (const [file, find, put] of PLACES) {
  const at = path.join(ROOT, file);
  const before = fs.readFileSync(at, 'utf8');
  if (!find.test(before)) { console.error(`${file}: the name was not found, so it was not set.`); process.exit(1); }
  const after = before.replace(find, put);
  if (after !== before) { fs.writeFileSync(at, after); changed++; console.log(`${file}  ${APP_NAME}`); }
}
if (!changed) console.log(`The phone projects already say ${APP_NAME}.`);
