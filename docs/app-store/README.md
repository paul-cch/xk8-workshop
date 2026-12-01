# App Store submission

Drafts to paste into App Store Connect, and the decisions that are still Paul's. Nothing here has been sent to Apple.
The website was deployed on 1 December 2026, so the privacy and help addresses in the listing load.
Apple's rules were read on 30 November 2026; each file names the page it relies on, so check that page again on the day.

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
   `APP_NAME` in `src/brand.js`. It has not been searched in a trademark register: see [names.md](names.md).
2. **The bundle identifier is `com.paulcouach.garage`.** Paul confirmed it on 1 December 2026. Apple fixes it for good
   when the app record is created, and Google does the same with the first upload. See [garage.md](garage.md).
3. **The subtitle.** The drafts carry my pick, "3D repair guides for your car". It can be changed with any version.
4. **One car or two at launch.** [garage.md](garage.md) says what a second car would take. My recommendation is to ship the
   garage name with the XK8 and XKR as its first car.

## Only Paul can do

1. Join the Apple Developer Program as an individual. It cannot be done for him: Apple asks for his own device, a photo
   of his identity document, his agreement to its licence and a payment from his Apple Account. From Apple's "Enrolling
   in the app" page, read on 1 December 2026:
   1. Install Apple's "Apple Developer" app on the iPhone (or the Mac) and open its Account tab.
   2. Sign in with the Apple Account that will own the app. Two-factor authentication must be on.
   3. Press Enroll Now. Give the legal name, exactly as on the document: it is shown on the App Store as the seller.
   4. Photograph a passport or driving licence when asked.
   5. Choose Individual, agree to the Apple Developer Program License Agreement, and press Subscribe. Apple's price is
      99 US dollars a year, shown in pounds at that step. It renews each year until cancelled in Settings.
   6. Afterwards, check the team in Xcode against the one the project names (`62L3SH9232`), and change the project if
      they differ.
2. Sign Xcode in on the Mac, archive, and upload the build. An unsigned release archive already builds.
3. Create the app record with the chosen name and the bundle identifier above, paste these drafts, and add the
   screenshots ([screenshots.md](screenshots.md) says where they are).
4. Install the TestFlight build on a real iPhone and try it, hands-free included, before pressing Submit. No real phone
   has run the app yet.

## What a reviewer is most likely to question

| Guideline | Risk | What was done |
|---|---|---|
| 5.1.1(i) privacy policy | was certain rejection | `/privacy` on the site, the same text inside the app under Settings, App Privacy answers drafted |
| 4.1(c) and 5.2.1 another maker's name in the app name | high while the name holds "XK8" | Name to be a car-neutral garage name. The car is named in the description as what the app covers |
| 5.2.2 third-party content | medium | In the app, a copy of a Jaguar manual is named with its document number and not linked. Films play in YouTube's own player |
| 2.1 completeness | medium | Simulator trials pass. A real iPhone run is still owed |
| 4.2 more than a website | low to medium | Works with no connection, saves to the phone, shares a job card as a PDF. Review notes point at each |
| 1.4 physical harm | low | A notice on first launch, the same words under every job, loud warnings on safety-critical torques |
| 2.4.1 iPhone apps should run on iPad | low | The first release is iPhone only by choice. It has not been tried in iPad compatibility mode |
