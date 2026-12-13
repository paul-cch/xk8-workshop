// The privacy text as a dialog, opened from Settings, and the notice the app shows the first time it opens.
// The words are in src/pages/, shared with the site's /privacy page.
//
//   openPrivacy(app)    the privacy text, in the reader's language. It works offline
//   firstNotice(app)    once per install: what the workshop is not, with the language choice beside it
import {APP_NAME} from '../brand.js';
import {fmtDate, t} from '../i18n.js';
import {PRIVACY} from '../pages/privacy.js';
import {DISCLAIMER, pageUrl} from '../pages/site.js';
import {dialog, h, seg} from './widgets.js';

const away = (href) => ({href, target: '_blank', rel: 'noopener noreferrer'});

function block(app, d, [kind, a, b]) {
  if (kind === 'h') return h('h3.lab', t(a));
  if (kind === 'p') return h('p', t(a, {app: APP_NAME}));
  if (kind === 'ul') return h('ul', a.map((x) => h('li', t(x, {app: APP_NAME}))));
  // Here the way to write to us is the feedback form, which also holds a message until the phone is online.
  if (a === '/support') return h('p', h('button.link', {type: 'button', onclick: () => { d().close(); app.ui.feedback(); }}, t('Send feedback')));
  return h('p', h('a', away(a.startsWith('/') ? pageUrl(a.slice(1), app.store.get().lang) : a), t(b)));
}

export function openPrivacy(app) {
  const d = dialog({title: t(PRIVACY.title), className: 'dlg-page', body: [
    PRIVACY.blocks.map((x) => block(app, () => d, x)),
    h('p.page-date', t('Last updated {date}', {date: fmtDate(new Date(`${PRIVACY.updated}T12:00`))})),
  ]});
  return d;
}

export function firstNotice(app) {
  const {store} = app;
  if (store.get().warned) return;
  const langs = seg({options: [{value: 'en', label: 'EN', aria: 'English'}, {value: 'fr', label: 'FR', aria: 'Français'}], value: store.get().lang, className: 'seg-lang', onChange: async (v) => {
    if (v === store.get().lang) return;
    await app.setLang(v);
    d.close();
  }});
  const ok = h('button.go.notice-ok', {type: 'button', onclick: () => { store.set({warned: true}); d.close(); }}, t('I understand'));
  // Closing to change language is not an answer. Only the button above records one.
  const d = dialog({title: t('Before you start'), className: 'dlg-notice', dismissible: false, body: [h('p', t(app.disclaimer ?? DISCLAIMER)), h('div.notice-row', [langs, ok])], onClose: () => firstNotice(app)});
  if (!matchMedia('(pointer: coarse)').matches) ok.focus();
}
