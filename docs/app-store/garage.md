# From one car to a garage

Paul's direction of 30 November 2026: the store app becomes a garage that can hold more cars. This says how far the code
is from that, what was settled in this change, and what should wait. No multi-car code has been written.

## Recommendation

Ship the first store release as a garage with one car in it. The two things that can never be changed later, the name
and the bundle identifier, are now car-neutral or one edit from it. The refactor that lets a second car in should start
when a second car does, because the right shape for it depends on what that car shares with the first.

## Permanent identifiers

**The bundle identifier is `com.paulcouach.garage`** from this change on. It was `com.paulcouach.xk8workshop`. Apple
fixes it when the app record is created in App Store Connect, and Google Play fixes the application id at the first
upload, so it has to be right before either. It is never shown to users, so it does not need to match the name chosen.

It was changed in every place that holds it:

| Place | What |
|---|---|
| `capacitor.config.json` | `appId` |
| `ios/App/App.xcodeproj/project.pbxproj` | `PRODUCT_BUNDLE_IDENTIFIER`, Debug and Release |
| `android/app/build.gradle` | `namespace` and `applicationId` |
| `android/app/src/main/res/values/strings.xml` | `package_name` and `custom_url_scheme` |
| `android/app/src/main/java/com/paulcouach/garage/MainActivity.java` | the folder and the `package` line |
| `tools/android-trial.mjs`, `tools/ios-trial/Tests/*.swift` | the app the trials drive |

A phone or simulator that had the old build keeps it as a separate app. Uninstall `com.paulcouach.xk8workshop` by hand.

Not changed, because nothing permanent hangs on them and each has a cost:

| Thing | Where | Cost of changing |
|---|---|---|
| The app's internal address, `xk8-workshop.localhost` | `capacitor.config.json`, and the allowed origins in `worker/_worker.js` | The worker must be deployed with the new address first, or app feedback is refused |
| The site behind the apps, `xk8.paulcouach.com` | DNS, the Cloudflare Pages project `xk8-workshop`, `SITE` in `src/pages/site.js`, the feedback address in `src/ui/feedback.js` | A new address needs the worker and the store listing to follow, and apps already installed keep posting to the old one |
| Storage keys `xk8-workshop`, `xk8-workshop-plan`, `xk8-feedback-queue` | `src/state.js`, `src/ui/plan.js`, `src/ui/feedback.js` | Renaming loses what people have saved |
| `XK8_UPLOAD_KEYSTORE`, `XK8_UPLOAD_PASSWORD` | `android/app/build.gradle` | None, only names |
| The test hook `window.__xk8` | `src/main.js`, every tool in `tools/` | None for users. It is in 28 files |

## How car-specific the code is today

Measured on 30 November 2026.

| Layer | Size | How tied to the XK8 |
|---|---|---|
| The 3D car, `src/car/` | 6,932 lines in 16 files | Entirely. The car is built in code, one module per area, and `lifts.js` holds a solved exit path for each part. There is no model file to swap |
| The data, `data/` | 16 files, 2.3 MB: 399 parts, 43 jobs, 363 torques, 564 fault codes, 313 films and guides | Entirely. It is the research for this car. The layout of the files is general: `docs/data-contract.md` describes records that any car could fill |
| The simulation, `src/sim/` | 600 lines | The maths is general. The numbers it is fed come from `data/variants.json` |
| The stage, `src/stage/` | 1,300 lines | Not at all. It does not name the car once |
| The interface, `src/ui/` | 5,080 lines | In structure, little. In detail, about 40 places name the car or assume its shape: `carName()` writes "XK8" or "XKR", the picker offers 4.0 or 4.2, coupe or convertible |
| The store and links, `src/state.js` | 237 lines | The car in a link is `v=4.0-na-coupe-1999`. The pattern, the default car and the saved-value check are written for these engines and bodies |
| The words, `i18n/` | 10,270 strings | 649 name the car or the maker. Nearly all the rest are this car's data. About 1,100 are interface text |
| The feedback worker | 368 lines | One function turns the car code into words for the inbox. The rest is general |
| The app's files, `dist/` | 4.3 MB: code 1.15 MB, data 1.66 MB, French 1.37 MB | No size limit applies inside an app. The limit of 1 MB went with the web version on 4 December 2026 |

## The smallest "car as a pack" change

1. **Give a car a folder.** `cars/x100/` holding what is now `data/`, `src/car/`, and that car's description of its own
   variants: the choices, the code in a link, the default, the name to show. Everything outside the folder asks the
   pack instead of knowing.
2. **Load a pack on demand.** The app keeps the stage, the interface and the list of cars. A car's model and data
   are their own files inside the app, read when the car is chosen, the way French is today, so a phone parses only
   the car on show.
3. **Put the car in the link and in what is saved.** `#/x100/explore?v=...`, with old links read as the X100. Saved
   progress is kept per car.
4. **Move the forty or so mentions** in `src/ui/`, `src/data.js` and the worker behind the pack.
5. **Split the strings by car**, so a pack brings its own French.
6. **Add the choice of car** to the first screen. With packs in place this is small.

Steps 1 to 5 change no behaviour, so the existing checks (`npm test`, `npm run test:ui`, `npm run test:jobs`, both phone
trials) say whether they worked. I would expect several working sessions and a full run of the slow checks after each
step. That is an estimate, not a measurement.

The second car is the real cost. The XK8 took 6,932 lines of modelling and 2.3 MB of sourced data, and that work does not
transfer: another car is another model and another round of research.

## What the listing should say meanwhile

The drafts in [listing.md](listing.md) call the XK8 and XKR "the first car in the garage" and keep the unofficial
wording. Nothing in them promises a second car or a date.
