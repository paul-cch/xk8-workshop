#!/usr/bin/env node
// Builds dist/: the files both apps carry. index.html with the look and a small loader, workshop.js (the code),
// workshop.json, r50.json, 996.json and c5.json (one per vehicle), French dictionaries and licenses.txt. Capacitor copies the folder into the Android and iPhone
// projects (npm run mobile:sync), and the browser checks in tools/ open the same files. Prints the sizes.
//
//   node tools/build.mjs             normal build
//   node tools/build.mjs --analyze   also lists the largest modules in the bundle
//   DIST_DIR=/tmp/x node tools/build.mjs   writes there instead of dist/
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import zlib from 'node:zlib';
import {APP_NAME} from '../src/brand.js';
import {BOOT_TEXT, DOC_TITLE, STAGE_LABEL} from '../src/i18n.js';
import {french} from './french.mjs';
import {packs} from './garage-data.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = new Set(process.argv.slice(2));
const DIST = path.resolve(process.env.DIST_DIR || path.join(ROOT, 'dist'));
const KB = (n) => `${(n / 1024).toFixed(1)} KB`;
const gz = (b) => zlib.gzipSync(b, {level: 9});
const BG = '#eceef0';

// ---- data ----------------------------------------------------------------------------------

const FILES = ['variants', 'parts', 'torques', 'fluids', 'service', 'jobs', 'tools', 'faults', 'dtc', 'weakspots', 'inspect', 'upgrades', 'vendors', 'facts', 'tutorials', 'terms'];
// A file's gaps list ships only where a panel shows it: these four decide whether a value can be trusted.
const KEEP_GAPS = new Set(['variants', 'torques', 'fluids', 'jobs']);

// Null fields and empty applicability drop out: readers use `== null`, and a missing appliesTo means every car.
// Empty arrays stay, so step.focus.map() and friends never need a guard.
const compact = (v) => {
  if (Array.isArray(v)) return v.map(compact);
  if (v && typeof v === 'object') {
    const out = {};
    for (const [k, x] of Object.entries(v)) {
      if (x === null || x === undefined) continue;
      if (k === 'appliesTo' && Object.keys(x).length === 0) continue;
      if (k === 'research') continue; // how a record was checked: for the data files, not for the app
      out[k] = compact(x);
    }
    return out;
  }
  return v;
};

function packData() {
  const all = {};
  let raw = 0;
  for (const f of FILES) {
    const text = fs.readFileSync(path.join(ROOT, 'data', `${f}.json`), 'utf8');
    raw += text.length;
    const d = compact(JSON.parse(text));
    if (!KEEP_GAPS.has(f)) delete d.gaps;
    all[f] = d;
  }
  return {json: JSON.stringify(all), raw};
}

// ---- bundle --------------------------------------------------------------------------------

const minGlsl = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/\/\/.*$/, '').trim()).filter(Boolean).join('\n');
const threePlugin = {
  name: 'three-src',
  setup(b) {
    // Three's source tree instead of its flat build, so the shader chunks can be stripped file by file.
    b.onResolve({filter: /^three$/}, () => ({path: path.join(ROOT, 'node_modules/three/src/Three.js')}));
    b.onLoad({filter: /\.glsl\.js$/}, (a) => ({
      contents: fs.readFileSync(a.path, 'utf8').replace(/`([\s\S]*?)`/g, (_, x) => '`' + minGlsl(x) + '`'),
      loader: 'js',
    }));
  },
};

async function bundle(frVersion) {
  const res = await build({
    entryPoints: [path.join(ROOT, 'src/main.js')],
    bundle: true,
    format: 'esm',
    minify: true,
    write: false,
    metafile: args.has('--analyze'),
    target: 'es2022',
    legalComments: 'none',
    drop: ['debugger'],
    define: {__FR_VERSION__: JSON.stringify(frVersion)},
    plugins: [threePlugin],
    logLevel: 'warning',
  });
  if (res.metafile) {
    const inputs = Object.values(res.metafile.outputs)[0].inputs;
    const rows = Object.entries(inputs).sort((a, b) => b[1].bytesInOutput - a[1].bytesInOutput).slice(0, 30);
    for (const [k, v] of rows) console.log(`${KB(v.bytesInOutput).padStart(10)}  ${k}`);
  }
  return res.outputFiles[0].text;
}

// The body surface sampler as a worker of its own. The bundle carries it as text and starts it from a Blob. See
// prefetchSurfaces() in src/car/surface.js.
async function bundleWorker() {
  const res = await build({
    entryPoints: [path.join(ROOT, 'src/car/surface-worker.js')],
    bundle: true, format: 'iife', minify: true, write: false, target: 'es2022', legalComments: 'none', plugins: [threePlugin], logLevel: 'warning',
  });
  return res.outputFiles[0].text;
}

// stage.css comes first: it styles the studio and the loading screen, which show before the bundle runs.
const CSS = ['src/stage/stage.css', 'src/ui/style.css', 'src/ui/content.css', 'src/ui/feedback.css', 'src/ui/tutorials.css', 'src/ui/system.css', 'src/garage/garage.css', 'src/garage/diagnosis.css', 'src/garage/maintenance.css'];
const readCss = (files) => {
  const parts = files.map((f) => path.join(ROOT, f)).filter((f) => fs.existsSync(f));
  return parts.map((f) => fs.readFileSync(f, 'utf8')).join('\n')
    .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '').replace(/\s*([{};,>])\s*/g, '$1').replace(/:\s+/g, ':').replace(/;}/g, '}').replace(/([:\s,(-])0\.(\d)/g, '$1.$2');
};

// ---- page ----------------------------------------------------------------------------------

// Runs before the bundle. Wait for the saved car before requesting its local data.
// The saved settings live in the phone's own store, which cannot be read this early, so src/main.js keeps a copy of
// these two in localStorage under xk8-boot.
const LOADER = (fr) => `(()=>{
const saved=(()=>{try{return JSON.parse(localStorage.getItem('xk8-boot'))||{}}catch(e){return {}}})();
const h=location.hash,fr=!/[?&]l=en\\b/.test(h)&&(/[?&]l=fr\\b/.test(h)||saved.lang==='fr');
const T=${JSON.stringify(Object.fromEntries(Object.entries(BOOT_TEXT).map(([k, en]) => [k, [en, fr[en] ?? en]]))).replace(/</g, '\\u003c')};
const say=(k)=>T[k][fr?1:0];
if(saved.theme==='dark'||(saved.theme!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark');
if(fr){document.documentElement.lang='fr';document.querySelector('#boot .boot-text').textContent=say('open')}
window.__xk8boot={cars:${JSON.stringify(packs.map(({id,name,series,years})=>({id,name,series,years})))},unpack:say('unpack')};
})()`;

const page = ({css, printCss, fr}) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${DOC_TITLE}</title>
<meta name="theme-color" content="${BG}">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<style>${css}</style>
<style id="card-style" media="print">${printCss}</style>
</head>
<body>
<div id="app"><canvas id="stage" tabindex="0" aria-label="${STAGE_LABEL}"></canvas><div id="ui"></div><div id="boot" role="status"><div><span class="boot-text">${BOOT_TEXT.open}</span><span class="boot-bar"></span></div></div></div>
<script>${LOADER(fr)}</script>
<script type="module" src="workshop.js"></script>
</body>
</html>
`;

// ---- run -----------------------------------------------------------------------------------

const t0 = performance.now();
const data = packData();
const fr = french();
const frJs = `window.__xk8fr=${JSON.stringify(fr)};\n`;
const uiKeys = JSON.parse(fs.readFileSync(path.join(ROOT, 'i18n/source/ui.json'), 'utf8'));
const frUi = `window.__xk8fr=${JSON.stringify(Object.fromEntries(uiKeys.map((key) => [key, fr[key]])))};\n`;
const frVersion = createHash('sha1').update(frJs).update(frUi).digest('hex').slice(0, 10); // a new dictionary is a new URL, past the web view's cache
const js = `globalThis.__xk8SurfaceWorker=${JSON.stringify(await bundleWorker())};\n${await bundle(frVersion)}`;
const html = page({css: readCss(CSS), printCss: readCss(['src/ui/print.css']), fr});

// Every licence the apps must show: ours, and each package that ships inside them.
const packages = Object.keys(JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).dependencies);
const notices = ['LICENSE', 'THIRD_PARTY_NOTICES.md'].map((file) => fs.readFileSync(path.join(ROOT, file), 'utf8'));
for (const name of packages) notices.push(name + '\n' + fs.readFileSync(path.join(ROOT, 'node_modules', name, 'LICENSE'), 'utf8'));

// dist/ is copied whole into both apps, so nothing from an earlier build may stay in it.
if (!process.env.DIST_DIR) fs.rmSync(DIST, {recursive: true, force: true});
fs.mkdirSync(DIST, {recursive: true});
const out = {'index.html': html, 'workshop.js': js, 'workshop.json': data.json, 'fr.js': frJs, 'fr-ui.js': frUi, 'licenses.txt': notices.join('\n\n')};
for (const pack of packs) out[pack.id + '.json'] = JSON.stringify(pack);
for (const [name, text] of Object.entries(out)) fs.writeFileSync(path.join(DIST, name), text);

console.log(`${path.relative(ROOT, DIST) || DIST}/  ${Math.round(performance.now() - t0)} ms`);
for (const [name, text] of Object.entries(out)) console.log(`  ${name.padEnd(14)} ${KB(Buffer.byteLength(text)).padStart(10)} raw, ${KB(gz(text).length).padStart(9)} gzipped`);
console.log(`  data ${KB(data.raw)} in data/, ${Object.keys(fr).length} French strings`);
