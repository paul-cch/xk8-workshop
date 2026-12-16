# Cutaway Garage 1.0.0

**13 December 2026 · Ready for device testing. Hold store submission.**

The candidate is based on `177e5e6` (the build 8 merge). Both apps keep `com.paulcouach.garage`. iOS is set to
build 9 after the last recorded TestFlight upload. Android keeps version code 1 for its first Play upload. Check both
numbers in the store consoles before signing. This audit did not access either console.

## What changed

| Area | Finding and fix |
|---|---|
| Vehicle choice | Added the MINI Cooper R50 hatch and the Porsche 911 Carrera 996.1 coupé with independent progress, filtered tutorials, sourced specifications, printable checklists and original 3D models. Existing Jaguar links open the Jaguar. |
| Data recovery | An unreadable checklist stays read-only. A full reset after boot failure clears saved model preferences, progress and unsent feedback. |
| First launch | Closing the notice could count as acceptance. Only the acknowledgement button records that the owner read the notice. Language changes keep the notice open. |
| Car and job | The optional Brembo selection now survives relaunch and drives the parts, steps and model. Changing cars clears stale step shortcuts. A partial VIN edit cannot save the previous serial. |
| Buying checks | A car for sale could inherit the owner's mileage and specification. The checklist, copied report and PDF now use the candidate's VIN. Unknown fields keep possible checks visible and labelled. Damaged saves and impossible dates are handled. |
| Search | Entering `P-0300` could return brake parts. Spaces and hyphens now resolve to an exact code. Results respect the selected model year and offer an all-model search if needed. |
| Workshop in 3D | Six lift obstructions are cleared by making intervening parts translucent. The boot badge stays in frame on narrow screens. An opaque phone panel could hide the rendered car in Chromium. Removing the redundant background restores it. The piston label follows the moving pin. |
| Speech and feedback | A denied microphone falls back to read-aloud. Stale events cannot advance a job. Feedback requires a valid receipt before leaving the queue. Read-only storage no longer causes a resend loop in the same session. |
| Packaging | Android backup and transfer rules exclude local workshop data. Both bundles include the app licence. The build dependencies are updated and the English and French listing counts match the data. |

## Checks on this candidate

| Check | Result |
|---|---|
| Core and localisation | All eleven suites passed. All 10,825 French entries passed the automated checks. The search tests include all 411 distinct codes in the 564 source records. |
| Mobile regression tests | Four Chromium flows passed without WebGL. They exercise first launch, reopening a French job, switching cars, inspections, PDF content, queued feedback and 320 px large text. Browser PDF tests capture the input to the native plugin. |
| Additional cars | MINI has 433 selectable groups and 46 jobs. Porsche has 443 groups and 50 jobs. Across both, 465 offline steps link to model locations, with 121 tutorials including 74 videos. There are 318 torque rows, 39 fluid rows, 176 part references, 545 local code descriptions and 19 symptom checks. |
| Reference links | The 133 component and 545 fault-code URLs were checked for availability. Video links were matched to publisher metadata. Some archives challenge automated readers. Verify procedures and fitment before release. |
| MINI and Porsche geometry | The first pass found 293 solid crossings, counting both mesh densities. Bumpers and trim now separate outwards and intervening meshes fade until the part returns. All 1,752 sweeps of the 876 selectable groups passed the X100 test at the 3% threshold. Of those sweeps, 1,634 still meet translucent geometry. This is a visibility check in the assembled view. |
| Jaguar geometry | 4,328 lift sweeps over 16 configurations and two mesh densities found no solid crossing at the 3% ray threshold. The desktop and phone job walks each cover 86 runs of 43 jobs and 819 steps. They advance a virtual clock and skip drawing after boot. The checks still recorded 368 desktop and 374 phone intersections with translucent parts. |
| Jaguar catalogue | 397 of 399 catalogue parts are modelled, including all 139 parts referenced by job steps. The listing covers 43 jobs and 363 torque figures. |
| Browser layout | With drawing disabled for layout diagnostics, 52 screens had no clipped text and 290 French stops had no English strings flagged or page errors. Rendered checks covered part picking, the mobile sheet, the boot badge, the oil job and both torque units. |
| Native files | The five offline assets matched byte for byte in both synced projects. The iOS app, privacy and export plists parsed. Xcode is still required to compile and sign the candidate. |
| Android | Release AAB and debug APK built. Bundletool validated the unsigned bundle. The merged release manifest, APK debug signature and offline assets were verified. Android lint reported 0 errors and 14 warnings about launcher icons, unused resources and available Gradle and AppCompat updates. |
| Network | npm audit reported zero known vulnerabilities. The local support and privacy pages now describe the new vehicles and external links. The previously deployed pages predate these edits. Feedback and video tests used fixtures. No live feedback was sent. |

**Rendered verification.** Both new workshops passed the Chromium and WebKit checks for the model,
camera reset, a guided oil change, component separation, animated powertrain, steering, suspension,
French and large text. The 320 px offline walk covered all 465 steps once in each language.
These checks establish route, label and model links. They cannot establish safe removal paths or
confirm that a linked procedure applies to a particular vehicle.

**Full UI rerun remains open.** The long Jaguar run passed 336 of 338 checks within `ui-flows` and
stopped on two sheet positions while the renderer was still moving the panel. Those tests now wait
for the transform to settle. All 28 checks in the targeted phone rerun passed, including both positions.
The separate Jaguar screenshot runner reported SwiftShader stall and unavailable parallel shader
compilation warnings. The full command has yet to pass end to end. Repeat on GPU hardware, then check
real device performance, offline speech and the native share sheet.

## Reproduce the checks

From a clean checkout with Node 22 or later, run the following commands. Finish the sync before starting Gradle.

```sh
npm ci
npx playwright install chromium webkit
npm run release:check
node tools/garage-lifts.mjs
node tools/garage-walk.mjs
node tools/ui-garage-models.mjs --shots
node tools/ui-garage-models.mjs --webkit
npm audit
node tools/coverage.mjs
npm run test:geometry
node tools/ui-job-picture.mjs
npm run test:ui
npm run test:jobs
node tools/job-walk.mjs --phone
(cd android && ./gradlew :app:lintRelease :app:assembleDebug :app:bundleRelease)
```

The Android build needs JDK 21 and the Android SDK. With no upload credentials the AAB remains unsigned.
Use the [native build instructions](../README.md#store-builds) for the signed packages. Keep credentials outside Git.

## Before submission

- [ ] Switch Jaguar → MINI → Porsche → Jaguar with a partially completed job on each car. Confirm separate
      progress after force quit. Check cutaway, camera reset and touch picking on each device.
- [ ] Verify the [new reference editions](app-store/garage.md) against actual cars. The 74 video links were
      checked against publisher metadata. Review the footage and confirm the two FCP Euro articles open
      from an installed app. Direct automated requests to those articles returned 403.
- [ ] Publish the revised support and privacy pages in English and French and verify the live versions.
- [ ] Run the [installed-app trials](../README.md#check-the-apps) on fresh installs. Use a separate test device or
      profile to protect saved work. Also upgrade from TestFlight 8 and check old progress.
- [ ] On an iPhone and an Android phone, launch in airplane mode. Change language, select a car, turn and tap the
      model, tick a job step, force quit and resume. Check Android Back, large text, the keyboard, readability in
      sunlight, engine animation and stability after repeated job changes.
- [ ] Open a job card, an inspection report and a shopping list through the system share sheet. Verify the correct
      vehicle, steps and units on the PDFs. Deny speech permission, leave the job, return and try again. Verify
      playback and external links online with real network conditions. The Android manifest contains no microphone
      permission. Expect read-aloud only there unless real device testing establishes otherwise.
- [ ] Have a mechanic review safety-critical values and wording, including the unresolved 4.0 Torca clamp conflict.
      The earlier 4.0 Brembo rear geometry reuses an illustrative four-piston shape. Confirm the dimensions and the
      badge position on the actual variants. No workshop specifications were invented to fill the gaps.
- [ ] Review French with a native reader familiar with cars. Check film content, timestamps and rights. The automated
      coverage figures measure references and string consistency, not mechanical accuracy.
- [ ] Review [store copy](app-store/listing.md), [review notes](app-store/review-notes.md), privacy disclosures,
      age rating, price, trader status and content rights. Recapture both languages using the
      [updated screenshot runner](app-store/screenshots.md). Check for a Play upload key before creating one.
- [ ] Sign on trusted machines. Verify the final Android signer, archive iOS in Xcode, then test signed candidates
      on the appropriate internal tracks before choosing a public release date.
