# XK8 Workshop

A 3D workshop app for the Jaguar XK8 and XKR (X100, 1996 to 2006), for iPhone and Android. Its public name is Cutaway
Garage (`src/brand.js`); the repository keeps its first name. Vanilla ES modules and three.js, bundled by esbuild into
`dist/`, which Capacitor wraps as the two apps. Everything the workshop needs is in the app: it works with no
connection. There is no web version. A small site at https://xk8.paulcouach.com holds only the privacy and help pages
and, as a Cloudflare Pages worker, the private feedback inbox.

## Layout

```
src/main.js, state.js, data.js, i18n.js   boot, the store and URL hash, data access, the language system
src/brand.js                              the workshop's name, in one value
src/mobile.js                             what the phone does for the workshop: the saved state, Android Back, sharing a PDF
src/pages/    the words of the privacy and help pages, shared by the apps and the site
src/sim/      pure maths, no three.js: engine, gearing, suspension, steering
src/car/      the car, built from code, one module per area, plus the part registry
src/stage/    renderer, camera, picking, and pose.js, the only thing that moves parts
src/ui/       the interface, one file per mode, and the CSS
data/         the research data set, one JSON file per kind of record
i18n/         source/: extracted English strings. fr/: their French
worker/       _worker.js and _routes.json, the feedback server
android/, ios/   the Capacitor app projects. `capacitor.config.json` names the app and points them at `dist/`
tools/        build, tests, browser checks, app trials, screenshots, the site and its deploy. Each file starts with what it does and how to run it
docs/         architecture, interfaces, data contract, i18n contract, research, status, and app-store/ for the store listing
```

Start with `docs/architecture.md`, then `docs/interfaces.md` for the module APIs.

## Commands

Node 22 or later, then `npm ci`. Playwright's Chromium and WebKit are needed for the browser checks.

| Command | What it does | Time on an M3 |
|---|---|---|
| `npm run build` | writes `dist/`, the files both apps carry: `index.html`, `workshop.js`, `workshop.json`, `fr.js`, `licenses.txt` | 2 s |
| `npm test` | data, core, powertrain, chassis, feedback, speech, lift geometry, extracted strings and French | varies |
| `npm run test:ui` | builds, then real clicks and touches on those files in Chromium and WebKit: UI flows, French flows, sweep, French sweep, iPhone flows, phone check, clipped text | 8 min |
| `npm run test:jobs` | builds, then steps through every job and sweeps each lifted part with rendering on | 12 min |
| `npm run test:geometry` | desktop and phone job walks with virtual time and drawing disabled after boot. Checks cameras, part movement and visibility | varies |
| `npm run test:mobile` | Chromium regressions for first launch and saved state, buying inspections, feedback and narrow screens without WebGL | varies |
| `npm run release:check` | tests, native sync, site, package consistency and mobile regressions. See `docs/release-1.0.0.md` for remaining checks | varies |
| `npm run shots` | builds, then screenshots the default states to `dist-shots/`. Pass options after `--` | 20 s |
| `npm run mobile:sync` | copies the name from `src/brand.js` into both projects, builds `dist/` and copies it into `android/` and `ios/` | 3 s |
| `npm run site` | writes `dist-site/`: the home, privacy and help pages in both languages, the feedback server, and the `sw.js` that clears the old web workshop out of a browser that visited it | 1 s |
| `npm run deploy` | builds the site, then publishes it to Cloudflare Pages. Only when Paul asks, see Deploy | a few seconds |

There is no dev server, and `dist/index.html` does not open from a file. To look at a change, use `npm run shots` or a
simulator: see See a change.

Other tools, each run as `node tools/<name>.mjs`: `coverage` (modelled parts), `lift-solve` (rewrites `src/car/lifts.js`),
`assemble` (does each variant hold together), `perf`, `silhouette` (body against reference photos, needs `ref/`),
`sound-check`, `fr-shots`, `plain-shots`, `harness-powertrain`, `harness-chassis`, `android-trial` (real touches on the
installed Android app). `tools/ios-trial/` holds the same for iPhone, as Xcode UI tests.

Run `npm test` before you finish any change. Run `npm run test:ui` after a change to `src/ui/` or anything a person sees.

## The apps

- `npm run build` writes plain files to `dist/`. `cap sync` copies them into both projects. Those copies are ignored by
  git, so run `npm run mobile:sync` after a checkout and after any change to `src/` or `data/`, before building either app.
- The phone's side of the workshop is `src/mobile.js`, through Capacitor's plugins: saved state in the phone's
  preferences store, Android's Back button, a job card shared as a PDF. There is no second code path for a browser.
- The browser checks open the same `dist/` files in Playwright, at the address the Android app runs at
  (`tools/app.mjs`). There the plugins fall back to the browser: the saved state is in `localStorage` under
  `CapacitorStorage.xk8-workshop`, and a stand-in for the PDF plugin keeps the card it was handed. The first-launch
  notice is already answered in those checks. Open the app in a tool with `launch()` and `APP` from `tools/app.mjs`.
- Hand edits in `android/` and `ios/` survive a sync, apart from the Capacitor files that say they are generated.
- After a change a phone user would notice, run the trials: `node tools/android-trial.mjs` against an emulator, and
  `tools/ios-trial/` on a Mac. Building, signing and store builds are in the README under "Run it on a phone".
- A source that is a copy of a Jaguar manual is named without a link (`isManualCopy()` in `src/data.js`).
- The feedback worker lists the apps' origins. An app can send feedback only once that worker is deployed.
- Signing keys never go in the repo. Android reads its upload key from `XK8_UPLOAD_KEYSTORE` and `XK8_UPLOAD_PASSWORD`.
- The bundle identifier, `com.paulcouach.garage`, cannot change once an app record exists at Apple or Google.
- The privacy text is `src/pages/privacy.js`. It must stay true to `worker/_worker.js` and `src/ui/feedback.js`, and in
  step with `ios/App/App/PrivacyInfo.xcprivacy` and `docs/app-store/app-privacy.md`. Change what is collected and all
  four change, with a new date on the page.
- The store listing drafts and what is still Paul's to decide are in `docs/app-store/`.

## Hard rules

- **Every word a person reads has French.** Wrap interface text in `t()` from `src/i18n.js`, and mark table entries with `N()`.
  Data text is translated through the `TRANSLATABLE` list in `src/data.js`. After changing strings, run
  `node tools/i18n-extract.mjs`: it rewrites `i18n/source/` and fails on English outside `t()`. Then add the French to
  `i18n/fr/<group>.json`. `tools/i18n-check.mjs`, part of `npm test`, fails on a missing translation, French left in English,
  or any number, code, part number or `{placeholder}` that differs from the English. The contract and glossary are in
  `docs/i18n.md`.
- **Never invent a value.** Every fact on the page comes from `data/*.json` with `src` and `conf`. A missing value is `null`
  plus a line in the file's `gaps`. Part ids are defined only in `data/parts.json`. See `docs/data-contract.md`.
  `npm test` runs the validator.
- **Keep private material local.** Never push `ref/`, `research/`, `docs/review-round*.json` or the `private-history` branch.
  `.gitignore` covers the first three.
- **No secrets in the repo.** The inbox password is not written anywhere here. Cloudflare holds only its SHA-256, as the
  `INBOX_HASH` secret. Nothing checks for secrets, so look before you commit.

## Interface style

Quiet, like Linear or Apple Notes. Before you add words or a control, check that it earns its place.

- **No explanatory subtitles.** A heading needs no sentence under it repeating the car or the order. Say a thing once, where it is used.
- **Say only what differs.** A tag, warning or note appears when it changes what someone would do: a film for another car, a job best left to a garage. "Yes, you can" and "Filmed on an XK8" go unsaid.
- **One way to each place.** The mode bar is the way in. Do not add buttons that repeat it.
- **Sentence case.** No spaced capitals. Mono only for values a person copies or compares: torques, part numbers, codes.
- **Soft controls.** Fills from `--fill` and `--fill-2`, corners from `--r-sm`, `--r` and `--r-lg`, hairlines from `--line-soft`. One ink-filled action per view: Next, Start the job, Send. The tokens are at the top of `src/ui/style.css`. Shared shapes and hover states are in `src/ui/system.css`, which loads last.
- **Settings stay out of the way.** Units and large text live behind the gear. On a phone, language is the first thing in Settings, with each language in its own name, and only the car, search and the gear sit over the picture. A wide screen (a tablet, a phone on its side) keeps a top bar with the language in it.
- **The car keeps its space on a phone.** Nothing sits on the picture that is not in use: the camera views open from one Views button, and the panel at its lowest shows the row that opens the car up, never an empty bar. There is no bar across the top either: the car's name, search and the gear float as three buttons and join the panel's paper when it is at full height. In a job's step only the gear stays. The first screen has no heading on the picture.
- **Ink is for the one thing to do next.** A page that can hold several of the same link, such as the jobs on a fault page, gives them the soft fill.
- **Dark (`html.dark`) is the same scale inverted.** Use the tokens, never a fixed colour, and check a change with the device set to dark. The 3D backdrop and floor shadow follow through `stage.setDark()`.
- **Large text (`html.garage`) undoes the softness**: black on white, solid outlines. Check it with `npm run shots` after any style change.

The CSS is inline in `dist/index.html`, `src/stage/stage.css` first so the loading screen is styled before the code runs. Shapes that test helpers rely on, such as 44 px touch targets and the feedback button's clearance, are checked in `tools/ui-flows.mjs`.

## See a change

```
npm run shots -- --states hero,engine-bay
npm run shots -- --viewport phone --states job
```

This writes `dist-shots/<viewport>-<state>.png` and `report.json`. Open the PNGs and look. Exit 0 only means no console
errors. The states are listed in `STATES` at the top of `tools/shots.mjs`. `tools/fr-shots.mjs` and `tools/plain-shots.mjs`
shoot the French screens and a newcomer's screens, at phone and wide sizes. Browser checks use a local image for film
thumbnails by default. Set `XK8_LIVE_THUMBNAILS=1` when a preview needs the real network images.

For the installed iPhone app, `tools/ios-trial/Tests/Tour.swift` walks every main screen on a simulator with real taps and
writes a picture and the screen's words at each stop. Run it before and after a change to the phone layout, and look at
the pictures: `TEST_RUNNER_TOUR=/tmp/tour xcodebuild test ... -only-testing:GarageTests/Tour`, with the rest of the
command in `tools/ios-trial/project.yml`.

## Deploy

Only when Paul asks. What goes up is the site behind the apps, never the workshop: the home, privacy and help pages and
the feedback server, by direct upload to the Cloudflare Pages project `xk8-workshop`.

```
CLOUDFLARE_API_TOKEN=<token> CLOUDFLARE_ACCOUNT_ID=<account> npm run deploy
```

`tools/deploy.mjs` runs `tools/site.mjs` into a folder of its own, gets an upload token, uploads the pages, then creates
the deployment on branch `main` with `_worker.js` and `_routes.json` attached as multipart fields, and prints its URL. The
API token needs Account > Cloudflare Pages > Edit. Without the two variables it says what it needs and exits 2. It refuses a
folder that lacks `_worker.js` or `_routes.json`, because a deployment without them switches the feedback server off, a
folder without `sw.js`, and a folder that holds the apps' files.

- `npm run deploy -- --dry-run` builds the site and prints the manifest and the size of each field, and sends nothing.
- `node tools/deploy.mjs <folder>` deploys a folder `tools/site.mjs` already wrote.
- The App Store listing points at `/privacy` and `/support` on this site, so those addresses must keep working.

The Pages project needs a KV namespace bound as `FEEDBACK` and the `INBOX_HASH` secret. Details, and how to read the inbox,
are in `docs/status.md`.
