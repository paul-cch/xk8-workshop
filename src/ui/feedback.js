// The feedback button and its form. A message goes to a private inbox: worker/_worker.js takes it, and docs/status.md says how
// to read it. The app makes no request until someone presses Send, or until a message saved while offline can go.
//
//   mount(app, {top, before, dock})   puts the button in the top bar, and keeps the "Something wrong here?" link in a job step or
//                                     part panel. Those panels repaint themselves freely, so the link is put back after they do.
//   app.ui.feedback(here)             opens the form. here is {aboutKind, about, label}, from hereNow(), or nothing.
import {data, en, jobSteps} from '../data.js';
import {N, plural, t} from '../i18n.js';
import {feedbackKey as QUEUE_KEY, formatHash, variantCode} from '../state.js';
import {dialog, h, toast} from './widgets.js';

// The inbox is on the site that also holds the privacy and help pages.
const API = 'https://xk8.paulcouach.com/api/feedback';
const QUEUE_MAX = 20;
const MAX_MESSAGE = 2000, MAX_CONTACT = 200, MAX_PAGE = 500, MAX_ABOUT = 300; // as in worker/_worker.js
const SHOW_COUNT_FROM = 200; // characters left at which the count appears
const WAIT_MS = 15000;
const KINDS = [['wrong', N('Something is wrong')], ['idea', N('I have an idea')], ['thanks', N('Thank you')]];
const BUBBLE = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M4 4.5h16a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5H10l-5 4v-4H4A1.5 1.5 0 0 1 2.5 16V6A1.5 1.5 0 0 1 4 4.5Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M7 9h10M7 13h6.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>';

// ---- sending and the saved queue ------------------------------------------------------------------------------------------

/** What became of a send. sent: it is there. offline, down, busy: worth another try later. refused: it will never be taken. */
async function post(item) {
  if (navigator.onLine === false) return 'offline';
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), WAIT_MS);
  try {
    const r = await fetch(API, {method: 'POST', mode: 'cors', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer', headers: {'content-type': 'application/json'}, body: JSON.stringify(item), signal: stop.signal});
    // Only the worker's receipt counts. An HTML fallback or an empty 200 would lose a saved message.
    if (r.ok) return (await r.json())?.ok === true ? 'sent' : 'down';
    if (r.status === 429) return 'busy';
    return r.status === 400 || r.status === 413 ? 'refused' : 'down';
  } catch {
    return 'down';
  } finally {
    clearTimeout(timer);
  }
}

function readQueue() {
  try {
    const q = JSON.parse(localStorage.getItem(QUEUE_KEY) ?? '[]');
    return Array.isArray(q) ? q : null;
  } catch { return null; } // Never overwrite a queue we could not read.
}
function writeQueue(q) {
  try {
    if (q.length) localStorage.setItem(QUEUE_KEY, JSON.stringify(q)); else localStorage.removeItem(QUEUE_KEY);
    return true;
  } catch { return false; }
}
/** False when this device cannot hold it: the person has to hear that, because the message is about to go. */
function keep(item) {
  const q = readQueue();
  return !!q && q.length < QUEUE_MAX && writeQueue([...q, item]);
}

let flushing = false, acknowledged = null, retryTimer;
// A dropped connection can recover while the app stays open without an 'online' event. The worker's limit
// resets on the hour. A hidden app waits for visibilitychange instead of polling in the background.
function retryLater(reason) {
  if (reason === 'offline' || document.hidden || retryTimer) return;
  const delay = reason === 'busy' ? 3600000 - Date.now() % 3600000 + 1000 : 300000;
  retryTimer = setTimeout(flush, delay);
}
/** Sends what was saved, oldest first, and stops at the first one that cannot go yet. */
async function flush() {
  clearTimeout(retryTimer);
  retryTimer = null;
  if (flushing || navigator.onLine === false || document.hidden) return;
  flushing = true;
  let sent = 0, lost = 0;
  try {
    for (;;) {
      const q = readQueue();
      if (!q) break;
      // If storage became read-only after a receipt, retry removing that one item before any more posts.
      // Read the queue again after each request: someone may have added another message in the meantime.
      if (acknowledged !== null) {
        if (JSON.stringify(q[0]) === acknowledged && !writeQueue(q.slice(1))) break;
        acknowledged = null;
        continue;
      }
      if (!q.length) break;
      const item = q[0];
      const result = item && typeof item.message === 'string' ? await post(item) : 'refused';
      if (result !== 'sent' && result !== 'refused') { retryLater(result); break; }
      acknowledged = JSON.stringify(item);
      if (result === 'sent') sent++; else lost++;
    }
  } finally {
    flushing = false;
  }
  if (lost) toast(plural(lost, 'A saved message could not be sent, and was removed.', '{n} saved messages could not be sent, and were removed.'));
  else if (sent) toast(plural(sent, 'Your saved message has been sent.', 'Your {n} saved messages have been sent.'));
}

// ---- what the message is about ----------------------------------------------------------------------------------------------

/** The job step or part on screen, or null. about is English, for the inbox. label is in the reader's language, for the form. */
function hereNow(s) {
  if (s.mode === 'jobs' && s.job?.step != null) {
    const job = data.jobs.byId.get(s.job.id);
    const st = job && jobSteps(job, s.variant)[s.job.step];
    if (st) return {aboutKind: 'step', about: `${en(job, 'title')} > ${s.job.step + 1} > ${en(st, 'title')}`, label: t('{job}, step {n}', {job: job.title, n: s.job.step + 1})};
  }
  const part = s.mode === 'explore' && s.selected ? data.parts.byId.get(s.selected) : null;
  return part ? {aboutKind: 'part', about: `${en(part, 'name')} (${part.id})`, label: part.name} : null;
}

// ---- the form -------------------------------------------------------------------------------------------------------------

function outcome(kind) {
  switch (kind) {
    case 'sent': return [t('Message sent'), t('Thank you. Your message has reached us.')];
    case 'offline': return [t('Saved for later'), t('You are offline. Your message is saved on this device and will be sent next time you are online.')];
    case 'busy': return [t('Saved for later'), t('Too many messages have come from here this hour. Yours is saved on this device and will be sent later.')];
    default: return [t('Saved for later'), t('We could not reach the inbox just now. Your message is saved on this device and will be sent later.')];
  }
}

function openForm(app, here) {
  const s = app.store.get();
  const choices = KINDS.map(([value, label]) => h('label.fb-choice', [h('input', {type: 'radio', name: 'fb-kind', value, checked: !!here && value === 'wrong'}), h('span', t(label))]));
  const message = h('textarea.fb-input.fb-text', {id: 'fb-message', rows: 4, maxLength: MAX_MESSAGE});
  const contact = h('input.fb-input', {id: 'fb-contact', type: 'email', autocomplete: 'email', maxLength: MAX_CONTACT});
  const trap = h('input', {type: 'text', name: 'website', tabIndex: -1, autocomplete: 'off'}); // only a robot fills this in
  const left = h('p.fb-left', {'aria-live': 'polite'});
  const problem = h('p.fb-problem', {role: 'alert', id: 'fb-problem', hidden: true});
  const send = h('button.btn.fb-send', {type: 'submit'}, t('Send'));
  const kinds = h('fieldset.fb-kinds', [h('legend.vh', t('What kind of message is this?')), choices]);
  const say = (text, field) => {
    for (const el of [kinds, message, contact]) el.removeAttribute('aria-describedby');
    if (field) {
      field.after(problem);
      field.setAttribute('aria-describedby', problem.id);
    }
    problem.textContent = text;
    problem.hidden = !text;
    if (text) {
      (field === kinds ? choices[0].querySelector('input') : field)?.focus();
      problem.scrollIntoView({block: 'nearest'});
    }
  };
  const chosen = () => choices.map((c) => c.querySelector('input')).find((i) => i.checked)?.value;

  message.addEventListener('input', () => {
    const n = MAX_MESSAGE - message.value.length;
    left.textContent = n <= SHOW_COUNT_FROM ? plural(n, '{n} character left', '{n} characters left') : '';
  });

  const fields = h('div.fb', [
    here && h('p.fb-about', t('About: {what}', {what: here.label})),
    kinds,
    h('label.fb-label', {for: 'fb-message'}, t('Your message')),
    message,
    left,
    h('label.fb-label', {for: 'fb-contact'}, t('Your email, if you would like a reply (optional)')),
    contact,
    h('label.vh', {'aria-hidden': 'true'}, [t('Leave this empty'), trap]),
    h('p.fb-note', t('We receive your message, the screen you were on and which vehicle you chose. Your email is used only to reply. We do not keep your IP address: a scrambled tag that stops spam is wiped within an hour.')),
    problem,
  ]);
  const form = h('form.fb-form', {noValidate: true}, [fields, h('div.fb-actions', send)]);
  form.addEventListener('input', () => { if (!problem.hidden) say(''); });
  const d = dialog({title: t('Send feedback'), className: 'dlg-feedback', body: form});

  const finish = (result) => {
    const [title, text] = outcome(result);
    const done = h('button.btn.fb-send', {type: 'button', onclick: () => d.close()}, t('Close'));
    form.replaceWith(h('div.fb.fb-done', {role: 'status'}, [h('p.fb-done-title', title), h('p', text), done]));
    done.focus();
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (send.disabled) return;
    const kind = chosen();
    const text = message.value.trim();
    if (!kind) return say(t('Choose one of the three first.'), kinds);
    if (!text && kind !== 'thanks') return say(t('Please write a few words first.'), message);
    if (!contact.validity.valid) return say(t('Check your email address or leave it blank.'), contact);
    say('');
    fields.inert = true;
    send.disabled = true;
    send.textContent = t('Sending');
    const item = {
      kind, message: text, contact: contact.value.trim(), page: (app.pack ? app.ui.path() : formatHash(s)).slice(0, MAX_PAGE),
      car: app.pack ? app.pack.series : s.chosen || s.linked ? variantCode(s.variant) : '',
      aboutKind: here?.aboutKind ?? '', about: here?.about.slice(0, MAX_ABOUT) ?? '', website: trap.value,
    };
    const result = await post(item);
    if (result === 'sent') { finish('sent'); flush(); return; }
    if (result !== 'refused' && keep(item)) { finish(result); retryLater(result); return; }
    // Nothing was kept, so the words stay on screen where the person can still copy them.
    fields.inert = false;
    fields.append(problem);
    say(result === 'refused' ? t('That could not be sent. Your words are still here: please check them and try again.') : t('That could not be sent or saved on this device. Your words are still here: please try again later.'));
    send.disabled = false;
    send.textContent = t('Send');
  });
  // A ring round the first choice reads as chosen on a phone, and focus on the box would throw the keyboard up.
  if (!matchMedia('(pointer: coarse)').matches) (here ? message : choices[0].querySelector('input')).focus();
}

// ---- the button and the link --------------------------------------------------------------------------------------------

export function feedbackButton(app) {
  const button = h('button.toggle.fb-btn', {type: 'button', onclick: () => app.ui.feedback()});
  button.innerHTML = BUBBLE;
  button.title = t('Send feedback');
  button.setAttribute('aria-label', button.title);
  return button;
}

export function mount(app, {top, before, dock}) {
  const {store} = app;
  const button = feedbackButton(app);
  top.insertBefore(button, before);

  const link = h('button.link.fb-here', {type: 'button', onclick: () => app.ui.feedback(hereNow(store.get()))});
  const paintWords = () => {
    button.setAttribute('aria-label', t('Send feedback'));
    button.title = t('Send feedback');
    link.textContent = t('Something wrong here?');
  };

  /** The end of the step or part on screen, or null. */
  const home = () => {
    const s = store.get();
    if (!hereNow(s)) return null;
    if (s.mode === 'jobs') {
      const scroll = dock.querySelector('.panel[data-mode=jobs] .ws-scroll');
      return scroll?.dataset.key?.startsWith('step-') ? scroll : null;
    }
    return dock.querySelector('.panel[data-mode=explore] .part-prov')?.parentElement ?? null;
  };
  const place = () => {
    const to = home();
    if (!to) link.remove();
    else if (to.lastElementChild !== link) to.append(link);
  };

  connectFeedback(app);
  paintWords();
  new MutationObserver(place).observe(dock, {childList: true, subtree: true});
  store.subscribe((s, changed) => {
    if (changed.has('lang')) paintWords();
    place();
  }, ['lang', 'mode', 'job', 'selected', 'variant']);
  place();
}

export function connectFeedback(app) {
  app.ui.feedback = (here = null) => openForm(app, here);
  // A message saved earlier goes when the network comes back, or when the page next opens or is looked at again.
  window.addEventListener('online', flush);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) flush(); });
  flush();
}
