// i18n/fr/*.json merged into one {english: french} table: the apps load it only when French is chosen, and the site's
// pages are written from it. I18N_PSEUDO=1 marks every source string instead: tools/i18n-sweep.mjs --pseudo uses that to
// find what never went through t().
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PSEUDO = (s) => `‹${s.slice(0, s.includes('|') ? s.indexOf('|') : undefined).replace(/\{\w+\}|[^{]+?(?=\{|$)/g, (x) => (x[0] === '{' ? x : x.replace(/\b[a-z]{4,}\b/g, (w) => `${w}${w.slice(0, Math.ceil(w.length / 3))}`)))}›`;

export function french() {
  const dir = path.join(ROOT, process.env.I18N_PSEUDO ? 'i18n/source' : 'i18n/fr');
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'manifest.json').sort() : [];
  const all = {};
  for (const f of files) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    if (Array.isArray(d)) for (const s of d) all[s] = PSEUDO(s);
    else Object.assign(all, d);
  }
  return all;
}
