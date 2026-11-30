// The privacy page, said once: Settings shows it inside the page and the apps, and tools/pages.mjs writes it to
// /privacy and /confidentialite on the site. Every claim here follows worker/_worker.js and src/ui/feedback.js: change
// what those keep or send and this text changes with them, with a new date.
//
// A block is ['h', heading], ['p', text], ['ul', [text]] or ['a', address, label]. An address that starts with / is a page here.
// {app} in a text is the workshop's name, from src/brand.js.
import {N} from '../i18n.js';

export const PRIVACY = {
  title: N('Privacy'),
  updated: '2026-11-30',
  blocks: [
    ['p', N('{app} is made by Paul Couach. It has no accounts, no adverts and no analytics, and it does not track you. This page says what it keeps and what it sends, on the website and in the phone apps.')],

    ['h', N('What stays on your device')],
    ['p', N('Your car, your settings and your progress are saved on your device, so they are there next time: the language, units and appearance, the steps and checks you have ticked, your shopping list, and the mileage and dates in your service plan. The website keeps them in your browser and the apps keep them on the phone. None of it is sent to us.')],
    ['p', N('A job card you print or share is made on your device and goes only where you send it.')],
    ['p', N('To remove what is saved, clear this site\'s data in your browser, or delete the app.')],

    ['h', N('What you send us')],
    ['p', N('Nothing you write reaches us unless you press Send on the feedback form. Then we receive the kind of message, your words, your email address if you gave one, the page you were on, the car you chose, the job step or part the message is about, and the time it arrived.')],
    ['p', N('Your email address is used only to reply to you. A message goes to a private inbox that only Paul can read, and stays there until he deletes it. It is not sold or passed on.')],
    ['p', N('A message written while you are offline waits on your device and is sent when you are next online.')],
    ['p', N('We do not store your IP address. To stop spam, the inbox counts the messages from one address each hour under a scrambled tag that cannot be turned back into the address. The tag is deleted an hour after your last message.')],

    ['h', N('Other companies')],
    ['ul', [
      N('Cloudflare hosts the website and the inbox. Like any web host, it handles your IP address to deliver each page, and feedback messages are stored on its servers.'),
      N('YouTube, which belongs to Google, supplies the repair films. The small picture of each film loads from YouTube when a panel that lists films opens, and a film loads only after you tap it, in YouTube\'s privacy-enhanced player. Either way YouTube receives your IP address.'),
      N('Hands-free is off until you turn it on. Reading a step aloud and listening for a spoken word use the speech service of your browser or phone, which may send the text or the sound to its maker: Google in Chrome, Apple on an iPhone. We never receive the sound.'),
    ]],
    ['a', 'https://www.cloudflare.com/privacypolicy/', N('Cloudflare\'s privacy policy')],
    ['a', 'https://policies.google.com/privacy', N('Google\'s privacy policy')],

    ['h', N('Your choices')],
    ['p', N('You can ask for a copy of a message you sent, or ask us to delete it. Send us a message and give the email address you used, or say roughly when you sent it and what it said, so we can find it.')],
    ['a', '/support', N('Help and contact')],
    ['p', N('You can also complain to the data protection authority of your country.')],
  ],
};
