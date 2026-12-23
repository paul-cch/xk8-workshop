# Choosing a vehicle

The first launch opens the Jaguar. Tap the vehicle name at the top to switch. The detailed X100 controls below the
vehicle choices apply only to that Jaguar. Choosing a MINI, Porsche or Royal Enfield immediately opens its separate workshop.

| Coverage | MINI Cooper R50 | Porsche 911 Carrera 996.1 | Royal Enfield Classic 500 |
|---|---|---|---|
| Vehicle | 2002–2006 naturally aspirated 1.6 hatch | 1998–2001 rear-drive 3.4 coupé | 2016 Indian BS III twin-spark single, rear drum |
| Workshop reference | 2004 W10 | 1999 M96/01 | C5 EFI · 591822/C |
| Selectable parts and assemblies | 433 | 443 | 315 |
| Offline jobs and steps | 46 jobs, 216 steps | 50 jobs, 249 steps | 46 jobs, 216 steps |
| Videos and guides | 41 videos, 28 guides | 33 videos, 19 guides | 37 videos, 27 guides |
| Component reference sections | 68 | 65 | 18 |
| Fault code descriptions and symptom checks | 154 codes, 10 checks | 391 codes, 9 checks | 8 codes, 8 checks |
| Tightening, fluid and part-number rows | 169, 21, 91 | 149, 18, 85 | 52, 6, 72 |
| Buying inspection items | 13 | 15 | 15 |

## Using the workshop

- Tap a part or search across the workshop with the magnifier or Cmd/Ctrl K. Try a spaced part number or
  `P-0301`. Each diagnostic entry has a local description, initial checks and a link to the chart.
  The archive can mix controller versions. A chart alone cannot establish a fault or the equipment fitted.
- In **Run it**, pause the highlighted piston at any crank angle or jump between the four strokes.
  Compare the R65 five-speed with the G96/00 six-speed. The road-speed calculation assumes nominal tyre
  diameter and zero slip. The models have manual gearboxes. It does not predict driving performance.
- In **Jobs**, follow the camera to each step, separate a part for inspection, use hands-free or tick the
  checklist. Moving on leaves the check box unchanged. Each job links to at least one video or guide.
  External films and manuals need a connection. Descriptions and link checks do not verify video footage.
- **Specs** keeps angles, ranges and tolerances as published. Only plain Nm readings get an extra lb ft
  conversion. Check current factory instructions, fastener replacement and all stages of a tightening sequence.
  Some conflicting figures have been omitted. Check part numbers against market, options and supersessions.
- **Service** uses saved dates and mileage where the selected reference covers the year and market. It
  accepts manual deadlines for other cars. MINI coverage includes US service books for 2003–2005 and more
  limited owner information for 2002 and 2006. The Carrera schedule distinguishes US/Canadian model years
  1999–2000 from 2001 and includes selected UK guidance. A service milestone is a prompt to check history.
- The VIN helper runs on the phone. It reads a model year on supported VIN formats, checks the US digit
  and rejects known mismatches. Other MINI markets require manual year selection. It cannot confirm
  equipment, modifications or every body and transmission combination. The MINI, Porsche and Royal Enfield lookups discard the number.
  A candidate car has its own inspection, notes and PDF.

## Royal Enfield Bullet Classic 500

The [2016 Indian handbook](https://www.royalenfield.com/content/dam/royal-enfield/ownersManual/Classic500_EFI_Owners_Manual_Domestic.pdf)
sets the specification and maintenance schedule. The [earlier UCE workshop manual](https://royalenfieldlesite.fr/spip/IMG/pdf/manualefi.pdf)
illustrates shared components. Check the frame number and exact fastener against the matching manual.
Export models, carburettors, ABS and the Classic 350 are outside this edition. The frame number helper reads
the year only. Automatic service reminders use kilometres and calendar months for the Indian edition.

The model has 142 engine and drive entries, 144 chassis entries and 29 electrical entries. Each selection
has a description and a source. For some small fittings the source shows the parent assembly. Profiles,
cable paths, timing and clearance are illustrative. The synthesised engine sound follows the selected speed.
Use **Assembly visibility** to fade or hide a group. Select **Just this part** to see the selected component
on its own in its original materials. Reset restores every group. Search for the two flash
counts in **What’s wrong**, for example `66`, or enter the corresponding code, `P0335`.

**Fix it** groups jobs and tutorials. **Upkeep** groups service, buying inspections and the shopping list.
**The bike** includes specifications. The **How it works** choice starts the single with the cylinder cut open at 1/40 speed.
The throttle returns to its set point on release. In gear the road speed control adjusts the revs, and
shifts preserve the road speed within the engine speed range. The two suspension sliders operate independently.

The 37 films include 31 with chapter, description or preview timecodes. The 103 cues cover 94 steps in 32 jobs.
A cue opens the film on a tap. Stepping forward or back seeks only if that film has a matching cue.
The links and previews establish what the footage shows. Use the handbook to check the procedure and model.
`tools/ui-c5-video.mjs` uses a stand-in player and tests both languages without contacting YouTube.

## Model and evidence limits

The right-hand-drive cars use reference proportions. Equipment includes illustrative options.
Part counts refer to selectable groups. Repeated fasteners can share one selection. The cutaway, exploded
views and guided camera moves show relationships. They do not establish access, removal order, lifting points
or tool clearance. Steering, suspension, connecting rods, valve timing and routing are schematic. The garage uses the same
triangle sweep and 3% cutoff as the X100 to check visible obstructions as a part separates. The check
starts at rest with the car assembled. Translucent parts can still overlap. The 911 and MINI are fixed
body styles. Automatic gearboxes and convertible roof mechanisms are outside the simulated configurations.

The [MINI](../../data/mini.json), [Porsche](../../data/porsche.json) and [Classic](../../data/c5.json) packs have separate identifiers.
Each has companion jobs, tutorials, specs and diagnosis files prefixed with `r50-`, `996-` or `c5-`.
[Planning](../../data/garage-planning.json) holds the car rules. The Classic pack carries its own rules.
A 2005 MINI can differ in length. The Porsche engine table gives 220 kW while one model summary gives 221 kW.
Some US 996 guides begin in 1999. No third-party film, manual page, logo or mesh is bundled.
Check safety-critical advice against current documentation. Independent technical and French reviews remain open.

## Architecture

- The separate workshops share the Three.js stage, the camera, reusable mesh builders, preferences, language,
  PDF export, privacy dialog and feedback. The original Jaguar catalogue stays separate. The new scene IDs
  name selectable assemblies within one model. They never act as Jaguar part numbers.
- The picker stores the choice in `xk8-workshop-car`. The garage adds `r50`, `996` or `c5` to
  `xk8-workshop-checks-`, `xk8-workshop-service-` and `xk8-workshop-supplies-`.
  The Classic also remembers the last job and step in `xk8-workshop-resume-c5`. Failed reads of checklists,
  service records and supplies disable editing. Jaguar state and service records keep their original keys.
- Each job step keeps its own `id`, `part` and bilingual `text` together. The original IDs match the old zero-based
  tick keys. Keep them when moving or editing a step and give each new step an unused ID. Page links still use
  the displayed step number.
- Tool IDs are shared across jobs for one car. Keep the ID when editing either language. The first IDs match
  the lower-case, hyphenated forms of the old English list entries so the app can still read them.
- Example links are `#/garage/r50/jobs/under-bonnet`, `#/garage/996/parts/engine` and `#/garage/c5/parts/c5-piston`. A link overrides the saved
  choice for that visit. Regular Jaguar hashes keep their old meaning. Changing workshop reloads the local
  document to release the previous GPU scene.
- Run `npm test` to validate the references, English and French pairs, links between records and geometry.
  Run `npm run test:mobile` for storage, switcher, navigation and PDF checks. Run `node tools/garage-walk.mjs` after a build for every offline step in both languages. After building, run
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
