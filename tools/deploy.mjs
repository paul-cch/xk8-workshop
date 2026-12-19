// Publishes the site (tools/site.mjs: the home, privacy and help pages and the feedback server) to the Cloudflare Pages
// project xk8-workshop in one go: it gets an upload token, uploads the pages, then creates the deployment with _worker.js
// and _routes.json attached as multipart fields, and prints its URL.
//   CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... node tools/deploy.mjs     builds the site, then deploys it
//   ... node tools/deploy.mjs <folder>                                          deploys a folder tools/site.mjs already wrote
//   node tools/deploy.mjs [<folder>] --dry-run                                  builds the requests, prints the manifest and
//                                                                               field sizes, and sends nothing. No token needed
// The token needs Account > Cloudflare Pages > Edit. Exits 2 when the token or the account id is missing.
// Without a token on the machine, docs/status.md says what Executor's Cloudflare tools can still do.
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {apk, verifyApk} from './android-download.mjs';
import {SERVER, assetFiles, manifestOf, uploadAssets} from './deploy-pages.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PROJECT = 'xk8-workshop';
const BRANCH = 'main'; // the production branch: a deployment on any other branch is only a preview
const args = process.argv.slice(2);
const dry = args.includes('--dry-run');
const named = args.find((a) => !a.startsWith('--'));
const {CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account} = process.env;

if (!dry && (!token || !account)) {
  console.error(`To deploy, set both:
  CLOUDFLARE_API_TOKEN   an API token with Account > Cloudflare Pages > Edit
  CLOUDFLARE_ACCOUNT_ID  the account that owns the Pages project ${PROJECT}
Missing: ${[!token && 'CLOUDFLARE_API_TOKEN', !account && 'CLOUDFLARE_ACCOUNT_ID'].filter(Boolean).join(', ')}.
Add --dry-run to see what would be sent without them. With no token on this machine, see Publishing in docs/status.md.`);
  process.exit(2);
}

// With no folder named, build the site first, into a folder of its own.
let dir;
if (named) dir = path.resolve(named);
else {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'xk8-site-'));
  const run = spawnSync(process.execPath, [path.join(ROOT, 'tools/site.mjs'), dir], {cwd: ROOT, stdio: 'inherit'});
  if (run.status !== 0) { console.error('tools/site.mjs failed: nothing deployed.'); process.exit(1); }
}

// A deployment without the server files switches the feedback server off, so refuse rather than publish half a site.
// And a folder with the workshop in it is the apps' build, not the site.
const missing = ['index.html', 'privacy.html', 'support.html', 'sw.js', ...SERVER].filter((f) => !fs.existsSync(path.join(dir, f)));
if (missing.length || fs.existsSync(path.join(dir, 'workshop.js'))) {
  console.error(missing.length ? `${dir} has no ${missing.join(' or ')}. Build it with node tools/site.mjs.` : `${dir} holds the apps' files. The site is built by node tools/site.mjs.`);
  process.exit(1);
}

verifyApk(fs.readFileSync(path.join(dir, apk.file)));
const files = assetFiles(dir);
const manifest = JSON.stringify(manifestOf(files));
const server = Object.fromEntries(SERVER.map((f) => [f, fs.readFileSync(path.join(dir, f))]));
const form = new FormData();
form.append('manifest', manifest);
form.append('branch', BRANCH);
for (const f of SERVER) form.append(f, new Blob([server[f]]), f);

if (dry) {
  const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
  const body = await new Response(form).arrayBuffer();
  console.log(`Dry run for ${PROJECT}, from ${dir}. Nothing is sent.\n`);
  console.log(`Assets to upload (${files.length}):`);
  for (const f of files) console.log(`  ${f.name.padEnd(24)} ${kb(Buffer.from(f.b64, 'base64').length).padStart(10)}  ${f.hash}`);
  console.log(`\nManifest:\n${JSON.stringify(JSON.parse(manifest), null, 2)}\n`);
  console.log('Deployment fields:');
  console.log(`  manifest     ${manifest.length} bytes`);
  console.log(`  branch       ${BRANCH}`);
  for (const f of SERVER) console.log(`  ${f.padEnd(12)} ${server[f].length} bytes`);
  console.log(`  multipart body ${body.byteLength} bytes`);
  process.exit(0);
}

const cf = async (p, init = {}) => {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/pages/projects/${PROJECT}${p}`, {...init, headers: {authorization: `Bearer ${token}`}});
  const j = await r.json().catch(() => ({success: false, errors: [{message: `HTTP ${r.status}, not JSON`}]}));
  if (!j.success) throw new Error(`${init.method ?? 'GET'} ${p}: ${JSON.stringify(j.errors)}`);
  return j.result;
};

try {
  const {jwt} = await cf('/upload-token');
  const sent = await uploadAssets(files, jwt);
  console.log(`uploaded ${sent} of ${files.length} files`);
  const dep = await cf('/deployments', {method: 'POST', body: form});
  console.log(`deployment ${dep.id} on ${dep.environment ?? BRANCH}`);
  console.log(dep.url);
  for (const a of dep.aliases ?? []) console.log(`  ${a}`);
} catch (e) {
  console.error(`Deploy failed: ${e.message}`);
  process.exit(1);
}
