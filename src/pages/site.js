// Where the site lives and what its two plain pages are called in each language. Pure, safe in node: tools/pages.mjs
// writes the pages from these names, and the page and the apps link to them.
import {N} from '../i18n.js';

export const SITE = 'https://xk8.paulcouach.com';
export const PATHS = {privacy: {en: 'privacy', fr: 'confidentialite'}, support: {en: 'support', fr: 'assistance'}};
export const pageUrl = (name, lang) => `${SITE}/${PATHS[name][lang] ?? PATHS[name].en}`;

/** What the workshop is not. Shown under the home panel and every job, on the help page, and once when an app first opens. */
export const DISCLAIMER = N('Unofficial owner resource, not connected with or endorsed by Jaguar. Check anything that matters for safety against a Jaguar source before you rely on it. You work on your car at your own risk.');
