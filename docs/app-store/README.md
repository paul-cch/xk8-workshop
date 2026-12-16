# App Store submission

The last recorded TestFlight upload is 1.0.0 (8). The [candidate checklist](../release-1.0.0.md) covers build 9 and
the first Android bundle. The listing and declarations are drafts. Recheck them against the submitted build and the
current store forms. The privacy and support pages in English and French matched the live site on 12 December 2026.

| File | What it is for |
|---|---|
| [names.md](names.md) | Five candidate names, checked against the App Store, and how to set the one chosen |
| [garage.md](garage.md) | How far the code is from holding more than one car, and the permanent identifiers |
| [listing.md](listing.md) | Subtitle, promotional text, description, keywords, category, addresses, in English and French |
| [review-notes.md](review-notes.md) | The notes for App Review: no login, offline test steps, PDF sharing, where content comes from |
| [app-privacy.md](app-privacy.md) | The App Privacy answers, matching `PrivacyInfo.xcprivacy` and the privacy page |
| [age-rating.md](age-rating.md) | The age rating questionnaire, answer by answer |
| [compliance.md](compliance.md) | Export compliance, the EU trader declaration, content rights, price, devices |
| [screenshots.md](screenshots.md) | The screenshot sizes Apple asks for today, how the pictures are taken, and where they are |

## Decided, and still to decide

1. **The name is Cutaway Garage.** Paul chose it on 1 December 2026, for the apps and the website alike. It is
   `APP_NAME` in `src/brand.js`. A search of the trademark registers the same day found no mark of that name: see [names.md](names.md).
2. **The bundle identifier is `com.paulcouach.garage`.** Paul confirmed it on 1 December 2026. Apple fixes it for good
   when the app record is created, and Google does the same with the first upload. See [garage.md](garage.md).
3. **The subtitle.** The drafts carry my pick, "3D repair guides for your car". It can be changed with any version.
4. **One car or two at launch.** [garage.md](garage.md) says what a second car would take. My recommendation is to ship the
   garage name with the XK8 and XKR as its first car.
5. **The version is 1.0.0.** Paul chose it on 1 December 2026. It is `MARKETING_VERSION` in the Xcode project,
   `versionName` in `android/app/build.gradle` and `version` in `package.json`.

## Done on 1 December 2026

1. Paul joined the Apple Developer Program as an individual and signed Xcode in on the Mac. The team is the one the
   project names, `62L3SH9232`.
2. A signed release archive built, and `xcodebuild -exportArchive` wrote an App Store package from it: 2.0 MB, named
   Cutaway Garage, signed "Apple Distribution" with a cloud-managed certificate and the profile "iOS Team Store
   Provisioning Profile: com.paulcouach.garage", both valid to 1 December 2027. The commands are in the
   [README](../../README.md#run-it-on-a-phone).
3. The app record was created, with Paul's go-ahead, from Xcode's Distribute App window: name Cutaway Garage, bundle
   identifier `com.paulcouach.garage`, SKU `cutaway-garage`, primary language English (U.K.), first version 1.0.0. Its
   Apple ID is 6841594371. The name is now reserved and the identifier fixed.
4. Build 1.0.0 (1) was uploaded with `xcodebuild -exportArchive` and the destination set to `upload`. Apple accepted
   it with no warnings and began processing it. Its archive is in Xcode's Organizer on the Mac.

Xcode's window reported an error straight after creating the record, because Apple's list of apps had not caught up a
second later. The record was there: the upload that followed found it.

## Still to do, in order

1. Complete the hardware and content checks in the [candidate checklist](../release-1.0.0.md).
2. Confirm build 9 is available. Archive on the Mac, review its privacy report and test the signed candidate via TestFlight.
3. Capture both languages again with [StoreShots](screenshots.md). Review the text, price, rights, privacy and age
   rating in App Store Connect before submitting the selected build.

## What a reviewer is most likely to question

| Guideline | Risk | What was done |
|---|---|---|
| 5.1.1(i) privacy policy | was certain rejection | `/privacy` on the site, the same text inside the app under Settings, App Privacy answers drafted |
| 4.1(c) and 5.2.1 another maker's name in the app name | check trademark use | The name is Cutaway Garage. The description identifies the cars covered |
| 5.2.2 third-party content | medium | In the app, a copy of a Jaguar manual is named with its document number and not linked. Films play in YouTube's own player |
| 2.1 completeness | medium | Simulator trials pass. A real iPhone run is still owed |
| 4.2 more than a website | low | There is no web version. Works with no connection, saves to the phone, shares a job card as a PDF. Review notes point at each |
| 1.4 physical harm | low | A notice on first launch, the same words under every job, loud warnings on safety-critical torques |
| 2.4.1 iPhone apps should run on iPad | low | The first release is iPhone only by choice. It has not been tried in iPad compatibility mode |
