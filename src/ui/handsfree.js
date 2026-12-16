// Hands-free steps, for greasy hands. While it is on, each step is read aloud as it opens, the screen stays awake, and where the
// browser can listen a spoken word moves the job on: next, back, repeat, torque, done or stop, in English or French. A browser
// that cannot listen still reads each step aloud. Listening uses the browser's own speech service: in Chrome that sends the
// audio to Google, so the toast that turns it on says so.
//
//   handsFree.toggle(on)        turns it on or off and says what it can do
//   handsFree.use({next, ...})  the current step's actions, replaced on every render
//   handsFree.read(key, text)   the step on screen: read once, now if hands-free is on, or as soon as it comes on
import {getLang, t} from '../i18n.js';
import {toast} from './widgets.js';

const Listener = typeof window !== 'undefined' ? window.SpeechRecognition ?? window.webkitSpeechRecognition : null;
const COMMANDS = [ // the first that matches wins, so stop and back come before the rest
  ['stop', /\b(stop|arr[êe]te[rz]?)\b/i],
  ['back', /\b(back|previous|go back|pr[ée]c[ée]dent[e]?|retour)\b/i],
  ['next', /\b(next|suivant[e]?|apr[èe]s|continue[rz]?)\b/i],
  ['repeat', /\b(repeat|again|say again|r[ée]p[èe]te[rz]?|encore)\b/i],
  ['torque', /\b(torque|tighten|couple|serrage)\b/i],
  ['done', /\b(done|finished|fait|termin[ée]|fini)(?![\p{L}\p{N}_])/iu],
];

let on = false, listener = null, lock = null, actions = {}, readKey = null;
let readOnly = false, utterance = null, retry = null;
let speechTimer = null, failures = 0;
let current = null; // {key, text}: the step on screen, read as soon as hands-free comes on

const voiceLang = () => (getLang() === 'fr' ? 'fr-FR' : 'en-GB');

/** Units as a voice says them. On screen they stay Nm and lb ft. */
const spoken = (text) => text.replace(/\bNm\b/g, t('newton metres|spoken')).replace(/\blb ft\b/g, t('pound feet|spoken'));

function say(text) {
  if (!('speechSynthesis' in window) || !text) return;
  clearTimeout(speechTimer);
  utterance = null; // cancel may finish the previous step synchronously, or well after the next starts
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(spoken(text));
  utterance = u;
  u.lang = voiceLang();
  u.rate = 0.95;
  // The microphone would hear the voice: it rests while the phone talks.
  u.onstart = () => { if (utterance === u) stopListening(); };
  const finish = () => {
    if (utterance !== u) return;
    clearTimeout(speechTimer);
    utterance = null;
    listen();
  };
  u.onend = u.onerror = finish;
  // Some engines drop an utterance without an event. Allow a slow voice to finish, but
  // cancel even a stuck "speaking" flag before putting the microphone back in service.
  let seconds = 0;
  function check() {
    if (utterance !== u) return;
    if (!speechSynthesis.speaking && !speechSynthesis.pending) return finish();
    if (++seconds > 15 + u.text.length / 5) {
      speechSynthesis.cancel();
      finish();
    } else speechTimer = setTimeout(check, 1000);
  }
  speechTimer = setTimeout(check, 2000);
  try { speechSynthesis.speak(u); } catch { finish(); }
}

function stopListening() {
  clearTimeout(retry);
  const old = listener;
  listener = null; // late results and the end event must not run a command or restart the microphone
  old?.abort();
}

function unavailable(denied) {
  readOnly = true; // retry only if the user switches hands-free on again
  listener = null;
  toast(denied ? t('The microphone is blocked, so each step is read aloud instead.') : t('Hands-free on. This phone cannot listen, so each step is read aloud.'));
}

function listen() {
  if (!on || !Listener || listener || readOnly || document.hidden || utterance) return;
  try {
    const mic = new Listener();
    listener = mic;
    mic.lang = voiceLang();
    mic.continuous = true;
    mic.interimResults = false;
    let failed = false;
    mic.onresult = (e) => {
      if (listener !== mic || document.hidden || utterance) return;
      failures = 0;
      const heard = e.results[e.results.length - 1]?.[0]?.transcript ?? '';
      const hit = COMMANDS.find(([, re]) => re.test(heard));
      if (hit) actions[hit[0]]?.();
    };
    mic.onend = () => {
      if (listener !== mic) return;
      listener = null;
      // Chrome also ends after ordinary silence. Back off only on service failures.
      failures = failed ? Math.min(failures + 1, 5) : 0;
      retry = setTimeout(listen, 250 * 2 ** failures);
    };
    mic.onerror = ({error}) => {
      if (listener !== mic || error === 'no-speech' || error === 'aborted') return;
      if (error === 'not-allowed' || error === 'service-not-allowed') unavailable(true);
      else failed = true;
    };
    mic.start();
  } catch {
    unavailable(false);
  }
}

async function keepAwake(want) {
  if (!want) { lock?.release().catch(() => {}); lock = null; return; }
  try {
    const next = await navigator.wakeLock?.request('screen');
    if (!on || document.hidden || (lock && !lock.released)) await next?.release();
    else lock = next;
  } catch { /* the phone may deny the request in low power mode */ }
}

export const handsFree = {
  get on() { return on; },
  toggle(next = !on) {
    on = next;
    readKey = null;
    if (on) {
      readOnly = false;
      failures = 0;
      keepAwake(true);
      toast(Listener ? t('Hands-free on. Say next, back, repeat, torque or done. Your phone\'s speech service hears what you say.') : t('Hands-free on. This phone cannot listen, so each step is read aloud.'));
      listen();
      if (current) { readKey = current.key; say(current.text); }
    } else {
      keepAwake(false);
      stopListening();
      clearTimeout(speechTimer);
      utterance = null;
      if ('speechSynthesis' in window) speechSynthesis.cancel();
    }
    actions.changed?.();
  },
  /** The current step's actions. stop is added here: saying stop turns hands-free off. */
  use(next) { actions = {...next, stop: () => handsFree.toggle(false)}; },
  read(key, text) { current = {key, text}; if (on && key !== readKey) { readKey = key; say(text); } },
  say,
};

document.addEventListener('visibilitychange', () => {
  if (!on) return;
  keepAwake(!document.hidden);
  if (document.hidden) stopListening();
  else listen();
});
