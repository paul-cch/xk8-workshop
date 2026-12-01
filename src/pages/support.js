// The help page of the site, /support and /assistance. tools/pages.mjs writes it with a contact form that posts to the
// same inbox as the feedback button. Only the site shows it: the page and the apps have the feedback button itself.
// Blocks are as in privacy.js.
import {N} from '../i18n.js';
import {DISCLAIMER} from './site.js';

export const SUPPORT = {
  title: N('Help and contact'),
  blocks: [
    ['p', N('{app} is a free 3D workshop guide for owners of the Jaguar XK8 and XKR built from 1996 to 2006. It runs as a website and as a phone app.')],

    ['h', N('Common questions')],
    ['ul', [
      N('It works without a connection. Only the repair films, links to other sites and sending feedback need the internet.'),
      N('Your car, settings and progress are saved on your device. Nothing needs an account.'),
      N('Change the language with EN and FR in the top bar. Units, appearance and large text are behind the gear.'),
      N('A job card can be printed from the website, or shared as a PDF from the app.'),
      N('If a figure looks wrong, open the part or the job step and press Something wrong here? so the message says where you were.'),
    ]],

    ['h', N('Write to us')],
    ['form'],

    ['p', DISCLAIMER],
    ['a', '/privacy', N('Privacy')],
  ],
};

/** The words of the form. The kinds are the three the feedback button offers. */
export const FORM = {
  kinds: [['wrong', N('Something is wrong')], ['idea', N('I have an idea')], ['thanks', N('Thank you')]],
  kind: N('What kind of message is this?'),
  message: N('Your message'),
  contact: N('Your email, if you would like a reply (optional)'),
  noscript: N('This form needs JavaScript, which is switched off in your browser.'),
  note: N('We receive your message and, if you give it, your email address, which is used only to reply.'),
  send: N('Send'),
  sending: N('Sending'),
  empty: N('Please write a few words first.'),
  sent: N('Thank you. Your message has reached us.'),
  failed: N('That could not be sent. Your words are still here: please try again later.'),
  busy: N('Too many messages have come from here this hour. Please try again later.'),
};
