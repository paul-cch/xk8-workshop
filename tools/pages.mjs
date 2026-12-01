// The site's two plain pages, each in English and French: privacy.html and confidentialite.html, support.html and
// assistance.html. Cloudflare Pages serves them without the .html. tools/build.mjs calls writePages() on every website
// build; the words are in src/pages/, and the French comes from i18n/fr like the rest. No script runs on the privacy
// page. The help page has one, which shows its form and posts it to the feedback inbox.
import fs from 'node:fs';
import path from 'node:path';
import {DOC_TITLE} from '../src/i18n.js';
import {PRIVACY} from '../src/pages/privacy.js';
import {PATHS, SITE} from '../src/pages/site.js';
import {FORM, SUPPORT} from '../src/pages/support.js';

const PAGES = {privacy: PRIVACY, support: SUPPORT};
const MAX = {message: 2000, contact: 200}; // as in worker/_worker.js
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;'}[c]));
const file = (name, lang) => `${PATHS[name][lang]}.html`;

const CSS = `:root{color-scheme:light dark;--bg:#f4f5f6;--ink:#14171a;--soft:#565d64;--line:#d6d9dd;--fill:#fff;--accent:#f2570b}
@media(prefers-color-scheme:dark){:root{--bg:#131517;--ink:#eceef0;--soft:#a3a9b0;--line:#33383d;--fill:#1c1f22}}
*{box-sizing:border-box}
body{margin:0 auto;max-width:680px;padding:20px 20px 72px;background:var(--bg);color:var(--ink);font:400 17px/1.55 Inter,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}
header{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:44px}
a{color:inherit;text-underline-offset:3px}
.brand{font-weight:700;letter-spacing:-.01em;text-decoration:none}
h1{margin:36px 0 20px;font-size:2rem;line-height:1.1;letter-spacing:-.03em}
h2{margin:32px 0 8px;font-size:1.05rem}
p,ul{margin:0 0 12px}
ul{padding-left:1.2em}
li{margin-bottom:6px}
.soft{color:var(--soft);font-size:.92rem}
form{margin:8px 0 28px;padding:16px;background:var(--fill);border:1px solid var(--line);border-radius:12px}
fieldset{margin:0 0 12px;padding:0;border:0}
legend,.label{display:block;padding:0;margin:0 0 6px;font-weight:600}
.choice{display:flex;align-items:center;gap:10px;min-height:44px}
textarea,input[type=email]{display:block;width:100%;margin-bottom:14px;padding:10px 12px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:inherit;font:inherit}
button{min-height:48px;width:100%;margin-top:12px;border:0;border-radius:8px;background:var(--ink);color:var(--bg);font:inherit;font-weight:600;cursor:pointer}
button:disabled{opacity:.6}
.trap{position:absolute;left:-9999px}
#say{font-weight:600}`;

/** The form of the help page. Its script holds the few words it may have to say. */
function form(say) {
  const words = Object.fromEntries(['send', 'sending', 'empty', 'sent', 'failed', 'busy'].map((k) => [k, say(FORM[k])]));
  return `<form id="write" hidden>
<fieldset><legend>${esc(say(FORM.kind))}</legend>
${FORM.kinds.map(([value, label]) => `<label class="choice"><input type="radio" name="kind" value="${value}" required> ${esc(say(label))}</label>`).join('\n')}
</fieldset>
<label class="label" for="message">${esc(say(FORM.message))}</label>
<textarea id="message" name="message" rows="5" maxlength="${MAX.message}"></textarea>
<label class="label" for="contact">${esc(say(FORM.contact))}</label>
<input id="contact" name="contact" type="email" autocomplete="email" maxlength="${MAX.contact}">
<label class="trap" aria-hidden="true">Leave this empty <input type="text" name="website" tabindex="-1" autocomplete="off"></label>
<p class="soft">${esc(say(FORM.note))}</p>
<button type="submit">${esc(words.send)}</button>
</form>
<p id="say" role="status"></p>
<noscript><p>${esc(say(FORM.noscript))}</p></noscript>
<script>(()=>{
const T=${JSON.stringify(words).replace(/</g, '\\u003c')};
const f=document.getElementById('write'),say=document.getElementById('say'),b=f.querySelector('button');
f.hidden=false;
f.addEventListener('submit',async(e)=>{
e.preventDefault();
const d=new FormData(f),kind=d.get('kind'),message=String(d.get('message')||'').trim();
if(!message&&kind!=='thanks'){say.textContent=T.empty;f.message.focus();return}
say.textContent='';b.disabled=true;b.textContent=T.sending;
let r=null;
try{r=await fetch('${SITE}/api/feedback',{method:'POST',signal:AbortSignal.timeout(20000),mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',headers:{'content-type':'application/json'},body:JSON.stringify({kind,message,contact:String(d.get('contact')||'').trim(),page:'',car:'',aboutKind:'',about:'',website:String(d.get('website')||'')})})}catch(err){}
b.disabled=false;b.textContent=T.send;
if(r&&r.ok){f.hidden=true;say.textContent=T.sent}else say.textContent=r&&r.status===429?T.busy:T.failed;
});
})()</script>`;
}

function block(lang, say, [kind, a, b]) {
  if (kind === 'h') return `<h2>${esc(say(a))}</h2>`;
  if (kind === 'p') return `<p>${esc(say(a))}</p>`;
  if (kind === 'ul') return `<ul>\n${a.map((x) => `<li>${esc(say(x))}</li>`).join('\n')}\n</ul>`;
  if (kind === 'form') return form(say);
  return a.startsWith('/') ? `<p><a href="${file(a.slice(1), lang)}">${esc(say(b))}</a></p>` : `<p><a href="${esc(a)}" rel="noopener noreferrer">${esc(say(b))}</a></p>`;
}

function page(name, lang, {fr, site, favicon}) {
  const bare = (s) => (s.includes('|') ? s.slice(0, s.indexOf('|')) : s);
  const say = (s, vars = {app: DOC_TITLE}) => ((lang === 'fr' ? fr[s] : null) ?? bare(s)).replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m);
  const p = PAGES[name], other = lang === 'fr' ? 'en' : 'fr';
  const date = p.updated && new Intl.DateTimeFormat(lang === 'fr' ? 'fr-FR' : 'en-GB', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'}).format(new Date(p.updated));
  const address = (l) => `${site}${PATHS[name][l]}`;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<title>${esc(say(p.title))} · ${esc(DOC_TITLE)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
${site ? `<link rel="canonical" href="${address(lang)}">\n<link rel="alternate" hreflang="${lang}" href="${address(lang)}">\n<link rel="alternate" hreflang="${other}" href="${address(other)}">\n` : ''}<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(favicon)}">
<style>${CSS}</style>
</head>
<body>
<header><a class="brand" href="index.html">${esc(DOC_TITLE)}</a><a href="${file(name, other)}" lang="${other}" hreflang="${other}">${other === 'fr' ? 'Français' : 'English'}</a></header>
<main>
<h1>${esc(say(p.title))}</h1>
${p.blocks.map((x) => block(lang, say, x)).join('\n')}
${date ? `<p class="soft">${esc(say('Last updated {date}', {date}))}</p>` : ''}
</main>
</body>
</html>
`;
}

/** Writes the four pages into dir and returns their names. fr is the {english: french} table of the build. */
export function writePages(dir, opts) {
  const written = [];
  for (const name of Object.keys(PAGES)) for (const lang of ['en', 'fr']) {
    fs.writeFileSync(path.join(dir, file(name, lang)), page(name, lang, opts));
    written.push(file(name, lang));
  }
  return written;
}
