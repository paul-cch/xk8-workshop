# Choosing a vehicle

The first launch opens the Jaguar. Tap the car name at the top to switch. The detailed X100 controls below the
vehicle choices apply only to that Jaguar. Choosing a MINI or Porsche immediately opens its separate workshop.

| Model | Reference | Coverage |
|---|---|---|
| MINI Cooper R50, 2002–2006 | Naturally aspirated 1.6 hatch. The outline uses the 2004 US dimensions. | Engine bay, front and rear wipers, cabin and engine filters, plate light, parcel shelf |
| Porsche 911 Carrera 996.1, 1998–2001 | Standard 3.4 rear-wheel-drive coupé. | Vehicle identification, cabin and engine filters, cooling, tyres, bodywork and service records |

Each additional car has a selectable body, cabin and running gear, six camera angles, cutaway and exploded views.
Each checklist includes links, local progress and a printable PDF. The models use right-hand-drive interiors.
Body proportions follow the cited reference versions. Wheel placement, trim, plumbing, part shapes and clearances
are illustrative. The cars have no collision-tested teardown paths, torque tables, simulated driving, VIN decoding,
a diagnostic decision tree or an automatic service-due calculator. The Jaguar workshop remains the parity target.

## Evidence and validation

[MINI](../../data/mini.json) and [Porsche](../../data/porsche.json) contain the English and French text, the source
of each job, reference and specification, confidence labels, and known gaps. Check the stated year and market.
A 2005 MINI can differ in length. The Porsche engine table gives 220 kW while one model summary gives 221 kW.
The filters shown in some US 996 guides start at model year 1999. Do not infer compatibility from a similar body.

The 45 links include 28 YouTube videos. The links and channel metadata were checked. Content, safety and
applicability still need human review. No film, handbook page, logo or third-party mesh is bundled.
External guides open on their original sites. The checklists are original summaries.

## Architecture

- The separate workshops share the Three.js stage, the camera, reusable mesh builders, preferences, language,
  PDF export, privacy dialog and feedback. The original Jaguar catalogue stays separate. The new scene IDs
  name selectable assemblies within one model. They never act as Jaguar part numbers.
- The picker stores the choice in `xk8-workshop-car`. Checklists use `xk8-workshop-checks-r50` and
  `xk8-workshop-checks-996`. Service records use `xk8-workshop-service-r50` and
  `xk8-workshop-service-996`. Failed reads disable editing; queued writes preserve other tasks. Existing
  Jaguar state and service records keep their original keys.
- Example links are `#/garage/r50/jobs/under-bonnet` and `#/garage/996/parts/engine`. A link overrides the saved
  choice for that visit. Regular Jaguar hashes keep their old meaning. Changing workshop reloads the local
  document to release the previous GPU scene.
- Run `npm test` to validate the references, English and French pairs, links between records and geometry.
  Run `npm run test:mobile` for storage, switcher, navigation and PDF checks. After building, run
  `node tools/ui-garage-models.mjs --shots` and `node tools/ui-garage-models.mjs --webkit` for the WebGL flows.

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

## Expanded reference coverage

The MINI has 68 component reference sections and 154 diagnostic-code entries. The Porsche has 65 sections
and 391 code entries. The archived editions are 2004 W10 Cooper and 1999 Carrera 3.4 respectively. These
counts describe online references. They do not increase the seven offline checklists per car or the modelled
assembly count. Some archive pages mix variants, including later Porsche controllers. The interface states
that applicability needs checking before using a procedure. All 678 component and code URLs responded successfully in the 13 December 2026 link check.
This verifies availability, not technical accuracy or applicability. No workshop pages or diagrams are bundled.

Tutorials now include 28 videos across both models. The Workshop references filter opens component references.
Diagnose searches the code index, accepting spaces and hyphens. Service shows the source schedule and
saves completion dates and mileage independently per car. MINI intervals follow the 2004 US booklet.
Porsche intervals follow the US/Canadian PNA 000 162 B schedule, including the 2001 spark-plug difference.

Full Jaguar parity still requires component-level 3D detail, animated repair steps, repair instructions,
verified torque and fluid tables, symptom-led diagnostic trees, VIN filtering and automatic service planning.
The 133 references are the source inventory for that work, not a count of completed procedures.
