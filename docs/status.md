# Status

Cutaway Garage is an iPhone and Android app. The iPhone app is on TestFlight, builds 1.0.0 (1) to (7). Neither app is in
a store yet.

## App only, since 4 December 2026

Paul asked for the repository to be the app and not a website. The web version of the workshop is gone from the code:
the single-file page, its service worker, manifest, icons and share card, printing from a browser, and the branch in the
code that told an app from a website. `npm run build` writes only the files the apps carry. What is left online is the
site behind the apps: a home page, the privacy and help pages, and the feedback inbox, built by `npm run site`.

The site went live on 5 December 2026, deployment `f0d26ecf`, when Paul said to: https://xk8.paulcouach.com now serves
the home, privacy and help pages, and the feedback server no longer takes messages from a copy of the old page saved to
disk. TestFlight build 1.0.0 (7) was archived from the same code that day.

The site also carries a `sw.js`. The old web workshop kept itself in the browser's cache through a service worker and
answered from that cache first, so a browser that had visited would have gone on showing the old workshop at the home
address. This `sw.js` takes that worker's place, empties the cache, removes itself and loads the page again. Tried in
Chromium against a copy of the old site: the old workshop shows once more, then the home page, with no worker and no
cache left. Keep it in the site: `tools/deploy.mjs` refuses a folder without it.

The sections below this one are a record of earlier work. Where they speak of the website, the page or a release build,
they describe what existed then.

## Mobile app trial

Version 0.1.0 ran on an Android 15 emulator and an iPhone 17 Pro simulator on 19 November 2026.
Both opened the bundled 3D car and French workshop offline. Android used airplane mode. On iOS, Web Inspector
blocked HTTP and HTTPS during a fresh load with caching disabled, and a separate test request confirmed the block.

The oil-and-filter job resumed at step two after a relaunch. Both platforms opened the system share sheet with
the three-page A4 job card attached. Android also produced an inspection report and a shopping list as PDFs,
and retained the selected car and service mileage.
On Android, the system Back button closed Settings, returned from a job to its list, and returned home from the first screen.
The [README](../README.md#run-it-on-a-phone) has the build and trial commands.

On 20 November 2026 the touch trials passed on both: `node tools/android-trial.mjs` on the Android 15 emulator in airplane
mode, and both tests in `tools/ios-trial/` on the iPhone 17 Pro simulator. A release bundle for Google Play built and
signed with a throwaway key. `npm run test:ui` passed 8 of 8 on the Mac the same day.

The feedback worker that accepts the two app origins went live on 20 November 2026. The current page followed on
21 November, deployment `b0076689`: every file on the live address matched the release, the worker answered both app
origins and refused an unknown one, and `/inbox` loaded.

Not done yet, and each needs Paul:

- No physical phone has run either app.
- There is no Google Play upload key and no listing in either store.

Paul joined the Apple Developer Program on 1 December 2026 and signed Xcode in on the Mac. The version became 1.0.0 the
same day. A signed release archive built, the app record "Cutaway Garage" was created in App Store Connect (Apple ID
6841594371), and build 1.0.0 (1) was uploaded: 2.0 MB, signed "Apple Distribution" for team `62L3SH9232`. Apple accepted
the upload; whether it finished processing was not checked. The build has not run on a phone, and the simulator trials
were not repeated after the version change, which touches no code. The Android app was not rebuilt.

## App Store preparation

Done on 30 November 2026, to clear what App Review would reject, and merged and deployed on 1 December. Nothing has been
sent to Apple. The drafts for the listing, and the list of what is Paul's to decide and do, are in
[docs/app-store/](app-store/README.md).

- **Privacy and help pages.** A website build now writes `/privacy` and `/support`, and `/confidentialite` and
  `/assistance` in French. The help page has a form that posts to the feedback inbox. Settings has a Privacy link that
  opens the same text inside the page and the apps.
- **First launch.** An installed app opens once on a notice with the disclaimer and the language choice.
- **Manual copies.** In the apps, a source that is a copy of a Jaguar manual or bulletin on jagrepair.com or archive.org
  is named and not linked: 247 source entries, 137 distinct documents. That site's own how-to pages, and forum, vendor
  and official links, are kept. The website still links to all of them.
- **The name is one value**, `APP_NAME` in `src/brand.js`, copied into both phone projects by `npm run mobile:sync`.
  Since 1 December 2026 it is "Cutaway Garage", Paul's choice for the apps and the website. It was "XK8 Workshop".
  Checked with the new name on the Mac: both iPhone trials, an unsigned release archive, and `npm run test:ui` 8 of 8.
  The Android app was not rebuilt; only its name string changed.
- **The bundle identifier is `com.paulcouach.garage`**, on both platforms. It was `com.paulcouach.xk8workshop`.
- **iPhone project.** iPhone only, `arm64` as the required capability, the export-compliance key set to no, and a
  privacy manifest that declares the feedback form's email address and message.
- **Send was unreadable.** The feedback form's Send button had white words on a pale fill in light mode, on the website
  too. It is ink-filled again.

Checked the same day:

- `npm test`: 7 of 7, with new checks that a stored message holds exactly the fields the privacy page lists, that the
  help page's form is accepted by the worker, and that the manual-copy rule catches every factory copy on the two hosts.
- `npm run test:ui` on the Mac: 8 of 8.
- The iPhone app built for the simulator with Xcode 27.2, and both tests in `tools/ios-trial/` passed on the iPhone 17
  Pro simulator from a fresh install: the notice, the job that survives a relaunch, the share sheet, touch targets,
  search, the privacy text in French, landscape.
- `node tools/android-trial.mjs` passed on the Android 15 emulator from a fresh install of a fresh debug build: the
  notice, touch targets, French, search and Back, the privacy text, three manual copies named without a link, pinch,
  drag and tap. The emulator was online this time, not in airplane mode.
- The four plain pages were opened in Chromium at phone width, in light and dark.

Reviewed on 1 December 2026 by a second agent that had not written the change. It found one claim on the privacy page
that went too far, and smaller gaps. All were fixed before the merge:

- The page said the spam tag "cannot be turned back into the address". The tag is keyed with `INBOX_HASH`, so whoever
  holds that key could test addresses against it. The page now says the tag can be matched to an address only with the
  server's secret key, and that this is never done.
- The page now lists the name, VIN, price and notes of a car being inspected among what stays on the device, says a
  message also waits when the inbox is busy, and gives the reason a message is handled.
- The App Review notes and the App Privacy answers said the same things as the page again: the privacy-enhanced
  YouTube player, the phone's own speech service, and film pictures loading from YouTube.
- The help page's form is hidden until its script runs, so a browser without JavaScript no longer puts the message in
  the address bar. Its request gives up after 20 seconds.
- The date under the in-app privacy text no longer shows a day early west of Greenwich. Tapping the language already
  chosen on the first-launch notice no longer redraws it. `tools/app-name.mjs` survives a double quote in the name.

Checked again on the fixed code, the same day: `npm test` 7 of 7, `npm run test:ui` 8 of 8 on the Mac, and both iPhone
trials on the simulator from a fresh install. A release archive for a real iPhone was also built for the first time,
unsigned (`xcodebuild archive`, Release, `CODE_SIGNING_ALLOWED=NO`): it compiles, is 5.5 MB, `arm64` only, built with the
iOS 27.2 SDK, and holds the app's privacy manifest and Capacitor's two. Its version is 0.1.0, build 1.

Deployed on 1 December 2026, after the merge, with a token Paul supplied for it: deployment `65b653d8`. `/privacy`,
`/confidentialite`, `/support` and `/assistance` answer 200 on https://xk8.paulcouach.com and match the release build
byte for byte, as do the page, `fr.js`, the service worker and the share card. The worker answers the site's and the
iPhone app's origins with 204 and a stranger's with 403. No message was sent through the live help form.

The site was deployed again that afternoon with the new name, deployment `2a1099c7`, when Paul said to: the page, the
four plain pages, `fr.js`, the service worker, the share card and the manifest match the release build byte for byte, and
the worker answers as before.

The App Store screenshots were taken the same day, in English and French, by `tools/ios-trial/Tests/StoreShots.swift`.
`docs/app-store/screenshots.md` says how to take them again and where they are.

Still open:

- Whether outside links leave the app for Safari on an iPhone was not tried. The age rating answer on web access
  depends on it.
- Hands-free listening is unproven in the iOS web view. The microphone and speech strings are in `Info.plist` for it.
- The app has not been opened on an iPad in compatibility mode.
- The Capacitor frameworks' own privacy manifests were read in the npm copy, not in the built app. Xcode's privacy
  report on the first archive will show them.

## Last full check

Run on 2 and 3 November 2026 on an Apple M3. The commands are in `AGENTS.md`.

| Check | Result |
|---|---|
| `npm test`: data, core, powertrain, chassis, feedback, French check | pass. French: 10,228 of 10,228 strings match English on digits, codes and placeholders |
| UI flows: Chromium desktop and phone, WebKit iPhone profile | 269 pass, 0 fail |
| French flows, iPhone flows, phone check | pass |
| Sweep | 80 visits, 0 console errors |
| French sweep | 293 stops, 0 strings left in English, 0 page errors, 0 layout problems |
| Job walk, desktop | 86 runs of 43 jobs, 819 steps, 0 issues |
| Job walk, phone | 10 runs of 5 jobs, 103 steps, 0 issues |
| Assembly, all variants | 0 console errors |
| Size inside the apps | `workshop.js` 1.15 MB, `workshop.json` 1.66 MB, `fr.js` 1.37 MB, `index.html` 93 KB |
| Phone tier, emulated | interactive 1.9 s, whole car 2.4 s, 60 fps |

`tools/job-walk.mjs` still exits 1 because of the lift crossings below.

## Known problems

- Physical phones still need a garage trial.
- `npm run test:ui` wants a Mac. On the Linux box on 20 November 2026, `ui-flows` timed out on a click under software
  rendering, with the Android emulator running beside it.
- On the Mac, with Node 26 and Playwright 1.58.2, `npx playwright install` downloads Chromium and then stops while
  unpacking it. On 30 November 2026 the browsers were fetched with `curl` from the addresses that
  `npx playwright install --dry-run chromium webkit` prints, unzipped into the folders it names, and each folder given
  an empty `INSTALLATION_COMPLETE` file.
- The Android emulator on the Linux box needs the `kvm` group, which the user is not in. It also takes minutes to load
  the car when the machine is busy, and a system "not responding" dialog then swallows the Back key and fails the trial.
- Phone boot, emulated: the interface is up at 1.9 s and the first frame drawn at about 2.05 s. The body build is the largest part left, 0.5 s.
- Lift paths cross a solid part: coil and intake pipe through the cam cover, drive belt through the tensioner, vertical link
  through the ball joint. 367 more pairs pass through ghosted parts. The radiator top panel through the bonnet left this
  list on 5 December 2026, when `src/car/lifts.js` was written again by `tools/lift-solve.mjs`: the bonnet now thins for
  that step.
- Tail lamps come to too much of a point. Hood mid-travel shows bars and teeth, and a faint ripple remains on the boot lid.
- Search for sat nav finds nothing.
- Socket sizes are unsourced where the steps say so.
- The cutaway labels point at estimated places, and the piston label stays still while the piston moves.
- The first-screen job count and the job list can differ after a change of car. Both are right, but nothing says why.
- `node tools/i18n-sweep.mjs --pseudo` reports 13 marked strings as unmarked: steps split into numbered lines, which the plain
  sweep does not see.
- On the feedback form the car name clips at 320 px, and the iPhone keyboard is unproven.
- The 4.0 Torca exhaust clamps stay unresolved, 60-80 Nm or 50-60 Nm, and the page says so. See `docs/data-conflicts.md`.
- Data gaps are in `docs/research-summary.md`.

## Not checked by a person

- **French.** No native French reader or mechanic has read it. Rare terms such as spring assister and cancellation cassette
  module are best guesses. The tutorial `why` and `caution` text and the plain-language strings had no second reader. Film
  titles stay as published, so an English title on a French page is expected.
- **Films.** 313 tutorials link jobs, steps, faults, weak spots, parts and the basics. Nobody watched them: they were judged
  from titles, descriptions and captions, with captions read for 85 and title and description only for 64. Step start times
  come from published chapters or captions, never estimates, but nobody confirmed the picture matches. A real film played on
  the live site in Chromium on 3 November 2026. Automated checks use a fake player. On an iPhone a film needs a second tap on
  YouTube's own button, probably again after Next. Neither was tried on a real iPhone. In French, French films come first, so
  a general video on another car can sit above an English film of an X100. Whether YouTube's own controls follow `hl=fr` was not
  checked with a real player.
- **Plain-language advice.** It was written from the job data, not by a mechanic, and a simulated novice has not retested
  the last round of fixes. Three things are editorial judgement, not sourced fact, and a mechanic should look at them first:
  - the advice on a `soon` fault ("Not an emergency. If it still drives normally, take it gently to a garage"), and the
    stricter line for brakes, steering, suspension and wheels;
  - `no-crank` and `no-start-cranks` moved from `stop` to `soon`, because a car that will not start has nothing to drive;
  - `tools` on 216 steps were filled in by rule from the step text, so a step's list may be incomplete.
- **Boot keyhole.** Its place comes from the 2003-06 workshop manual: "between the X and K of the XK8 badge on the RH side of
  the trunk rear panel". It was not checked on a 4.0 car or an XKR badge.
- **Review fixes.** Two review rounds found 86 and then 41 open items. A fixer closed nearly all of them, and the fixes pass
  the checks above and were read in screenshots, but no independent tester has re-run them.

## Feedback inbox

The speech-bubble button in the top bar opens the private feedback form. On phones narrower than 360 CSS pixels, open
Settings and tap **Send feedback**. A job step or part panel also has a "Something
wrong here?" link, which fills in what the message is about.

1. Open https://xk8.paulcouach.com/inbox.
2. Enter the password. It is not written anywhere in this repository. Cloudflare holds only its SHA-256, as the `INBOX_HASH`
   secret on the Pages project.
3. Messages show newest first, 50 to a page, with kind, time, car, step or part, a reply address if given, and the page the
   person was on.
4. Delete removes a message for good. A session lasts eight hours.

A new message can take up to a minute to appear, because Cloudflare KV settles slowly. Five wrong passwords lock that
connection out for up to an hour.

To change the password, make a long random one (`python3 -c 'import secrets; print(secrets.token_urlsafe(24))'`), set
`INBOX_HASH` to its hex SHA-256 and redeploy. That signs everyone out. Only the hash goes to Cloudflare. A short password is
not safe, because a plain hash of one can be guessed offline.

What is kept: the message, the optional email, the page, the car and the step or part, until you delete them. No IP address
is kept. To limit each sender to 10 messages an hour, the worker keeps a hash of the address that changes every hour and
expires within the hour. The form says so.

Tested live on 3 November 2026: a message sent in French on the iPhone profile arrived, stored text came back escaped, a
wrong password got 401, a delete with a bad token got 403, and a real delete worked.

`node tools/test-feedback.mjs` runs the worker in node with a fake KV. `tools/ui-flows.mjs` tests the form with the network
mocked.

## Publishing

What is published is the site behind the apps, never the workshop.

```
CLOUDFLARE_API_TOKEN=<token> CLOUDFLARE_ACCOUNT_ID=<account> npm run deploy    # site, upload, deployment
npm run deploy -- --dry-run                                                  # what would be sent, with no token
```

`tools/deploy.mjs` builds the site with `tools/site.mjs`, gets an upload token from
`GET /accounts/{account_id}/pages/projects/xk8-workshop/upload-token`, uploads the pages with the functions in
`tools/deploy-pages.mjs`, then sends `POST /accounts/{account_id}/pages/projects/xk8-workshop/deployments` as multipart with
`manifest`, `branch=main`, `_worker.js` and `_routes.json`, and prints the deployment URL. The API token needs Account >
Cloudflare Pages > Edit. Without the two variables it exits 2. Pass a folder, `node tools/deploy.mjs <folder>`, to deploy a
site already built.

The site builds on any machine: it no longer draws a share card, which needed a Mac.

With no token on the machine, Executor's Cloudflare tools can still create a deployment, but since 20 November 2026 they
no longer give the upload token, so they cannot upload new files. That leaves one thing they can do: put a new
`_worker.js` live while the site's files stay as they are. Download the live files, work out their manifest with
`assetFiles` and `manifestOf` from `tools/deploy-pages.mjs`, and create the deployment through Executor with that
manifest, `_worker.js` and `_routes.json`. Try it on another branch first, which gives a preview address, then on `main`.
A new page needs the token.

The feedback server needs more:

- The Pages project needs a KV namespace bound as `FEEDBACK` and a secret `INBOX_HASH`. Without them the app keeps messages
  on the person's device and retries, and `/inbox` says it is not set up.
- `tools/site.mjs` puts `_worker.js` and `_routes.json` in the output folder. They are not static files, and
  `tools/deploy-pages.mjs` leaves them out of the upload and the manifest. They go in the deployment request as multipart
  fields named `_worker.js` and `_routes.json`. A deployment without them switches the feedback server off, so
  `tools/deploy.mjs` refuses a folder that lacks either.
