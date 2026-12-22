// Where the site lives and what its pages are called in each language. The site is the home of the privacy and help
// pages and of the feedback inbox: the workshop itself is only in the apps. Pure, safe in node: tools/pages.mjs writes the
// pages from these names, and the apps link to them.
import {N} from '../i18n.js';

export const SITE = 'https://xk8.paulcouach.com';
export const PATHS = {home: {en: 'index', fr: 'accueil'}, privacy: {en: 'privacy', fr: 'confidentialite'}, support: {en: 'support', fr: 'assistance'}};
export const pageUrl = (name, lang) => `${SITE}/${PATHS[name][lang] ?? PATHS[name].en}`;

/** What the workshop is not. Shown under the home panel and every job, on the site's pages, and once when the app first opens. */
export const DISCLAIMER = N('Independent owner guide, not connected with or endorsed by Jaguar, MINI, Porsche or Royal Enfield. Models are illustrative. Check safety information in the manufacturer’s instructions for your vehicle. You work on your vehicle at your own risk.');
