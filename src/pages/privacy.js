// The privacy text, said once: Settings shows it inside the apps, and tools/pages.mjs writes it to
// /privacy and /confidentialite on the site. Every claim here follows worker/_worker.js and src/ui/feedback.js: change
// what those keep or send and this text changes with them, with a new date.
//
// A block is ['h', heading], ['p', text], ['ul', [text]] or ['a', address, label]. An address that starts with / is a page here.
// {app} in a text is the workshop's name, from src/brand.js.
import {N} from '../i18n.js';

export const PRIVACY = {
  title: N('Privacy'),
  updated: '2026-12-13',
  blocks: [
    ['p', N('{app} is made by Paul Couach. It has no accounts, no adverts and no analytics, and it does not track you. This page says what it keeps and what it sends.')],

    ['h', N('What stays on your device')],
    ['p', N('Your car, your settings and your progress are saved on your device, so they are there next time: the language, units and appearance, the steps and checks you have ticked, your shopping list, the mileage and dates in your service plan, and the name, VIN, price and notes of any car you inspect. None of it is sent to us.')],
    ['p', N('A job card you share is made on your device and goes only where you send it.')],
    ['p', N('To remove what is saved, delete the app.')],

    ['h', N('What you send us')],
    ['p', N('Nothing you write reaches us unless you press Send on the feedback form. Then we receive the kind of message, your words, your email address if you gave one, the screen you were on, the car you chose, the job step or part the message is about, and the time it arrived.')],
    ['p', N('Your email address is used only to reply to you. A message goes to a private inbox that only Paul can read, and stays there until he deletes it. It is not sold or passed on.')],
    ['p', N('A message that cannot be sent at once, because you are offline or the inbox is busy, waits on your device and is sent the next time the app is open and online.')],
    ['p', N('We do not store your IP address. To stop spam, the inbox counts the messages from one address each hour under a scrambled tag. The tag can be matched to an address only with a secret key held on the server, and we never do that. It is deleted an hour after your last message.')],

    ['h', N('Other companies')],
    ['ul', [
      N('Cloudflare hosts the inbox, and the web pages for help and privacy. Like any web host, it handles your IP address when you send a message or open one of those pages, and feedback messages are stored on its servers.'),
      N('For the Jaguar, YouTube receives your IP address when thumbnails load and when you play a film in its privacy-enhanced player. MINI and Porsche tutorials open externally. When you follow a link, the publisher or YouTube receives your IP address and its privacy policy applies.'),
      N('Hands-free is off until you turn it on. Reading a step aloud and listening for a spoken word use the speech service of your phone, which may send the text or the sound to its maker: Apple on an iPhone, usually Google on an Android phone. We never receive the sound.'),
    ]],
    ['a', 'https://www.cloudflare.com/privacypolicy/', N('Cloudflare\'s privacy policy')],
    ['a', 'https://policies.google.com/privacy', N('Google\'s privacy policy')],

    ['h', N('Your choices')],
    ['p', N('We handle a message because you sent it, and we have a legitimate interest in answering it and correcting the workshop. You can ask for a copy of a message you sent, or ask us to delete it. Send us a message and give the email address you used, or say roughly when you sent it and what it said, so we can find it.')],
    ['a', '/support', N('Help and contact')],
    ['p', N('You can also complain to the data protection authority of your country.')],
  ],
};
