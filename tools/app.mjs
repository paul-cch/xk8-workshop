// How the browser checks open the app. The files in dist/ are handed to a Playwright browser at the address the Android
// app runs at, so a check loads what the phones load, with no web server. Capacitor's plugins fall back to the browser
// there: the saved state is in localStorage under SAVED. The PDF plugin has no fallback, so a stand-in keeps what the
// phone would have been handed.
//
//   const browser = await launch(chromium, {args: [...]});   every context and page of it can open APP
//   await page.goto(`${APP}index.html#/jobs`);
//   await seed(context, {variant: {...}});                    a saved state, put in place before the app starts
//   const html = await sharedPdf(page);                       presses Share PDF: the page the phone would make a PDF of
//
// The first-launch notice is already answered in every context. A check that wants it passes {warned: false} to seed().
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DIST = process.env.DIST_DIR ? path.resolve(process.env.DIST_DIR) : path.join(ROOT, 'dist');
const HOST = JSON.parse(fs.readFileSync(path.join(ROOT, 'capacitor.config.json'), 'utf8')).server.hostname;
export const APP = `https://${HOST}/`;
export const SAVED = 'CapacitorStorage.xk8-workshop';
const ANSWERED = JSON.stringify({warned: true});
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.txt': 'text/plain'};

// Keep geometry and UI checks independent of the thumbnail CDN. Film tests install their own
// routes afterwards to count requests and simulate a missing network. Use live images only for screenshots.
export const JPEG = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAAP/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAT8AVP/Z', 'base64');

/** Lets a context open APP, from the files in dist. */
export async function serve(context, dist = DIST) {
  if (!process.env.XK8_LIVE_THUMBNAILS) {
    await context.route('https://i.ytimg.com/vi/**', (r) => r.fulfill({body: JPEG, contentType: 'image/jpeg'}));
  }
  await context.route(`${APP}**`, (route) => {
    const name = decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\/+/, '') || 'index.html';
    const file = path.join(dist, name);
    if (path.relative(dist, file).startsWith('..') || !fs.existsSync(file)) return route.fulfill({status: 404, body: ''});
    return route.fulfill({status: 200, contentType: TYPES[path.extname(file)] ?? 'application/octet-stream', body: fs.readFileSync(file)});
  });
  await context.addInitScript(([host, key, value]) => {
    if (location.hostname !== host) return;
    if (!localStorage.getItem(key)) localStorage.setItem(key, value);
    // Capacitor takes a plugin with a header for a native one, and sends its calls here.
    window.Capacitor = {
      PluginHeaders: [{name: 'PdfGenerator', methods: [{name: 'fromData', rtype: 'promise'}]}],
      nativePromise: async (plugin, method, options) => { window.__sharedPdf = options; return {}; },
    };
  }, [HOST, SAVED, ANSWERED]);
}

/** Presses Share PDF on the open view. Resolves to the HTML the phone would turn into a PDF, or null where no card is on offer. */
export async function sharedPdf(page) {
  await page.evaluate(() => { window.__sharedPdf = null; document.querySelector('[data-fk="pdf"]')?.click(); });
  return page.waitForFunction(() => window.__sharedPdf?.data, null, {timeout: 2000}).then((found) => found.jsonValue(), () => null);
}

/** type.launch(options), with every context and page of the browser able to open APP. dist names another build folder. */
export async function launch(type, options, dist = DIST) {
  if (!fs.existsSync(path.join(dist, 'index.html'))) throw new Error(`${dist} has no index.html: run node tools/build.mjs`);
  const browser = await type.launch(options);
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async (o) => { const context = await newContext(o); await serve(context, dist); return context; };
  browser.newPage = async (o) => (await browser.newContext(o)).newPage();
  return browser;
}

/** Puts a saved state in place before the app starts. Once: a reload keeps what the app has saved since. */
export const seed = (target, state) => target.addInitScript(([host, key, value, blank]) => {
  if (location.hostname !== host) return;
  const now = localStorage.getItem(key);
  if (!now || now === blank) localStorage.setItem(key, value);
}, [HOST, SAVED, JSON.stringify({warned: true, ...state}), ANSWERED]);
