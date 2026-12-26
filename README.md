# Cutaway Garage

A 3D workshop for iPhone, iPad and Android. Tap the vehicle name at the top to switch vehicles. Each saves its own progress.
The models, checklists and English and French text work offline. External films and guides need a connection.

| Vehicle | In the app |
|---|---|
| Jaguar XK8 and XKR (X100) | 397 modelled parts, 43 repair jobs, diagnostics, service planning and torque tables |
| MINI Cooper (R50, 2002–2006) | 1.6 hatch, 433 selectable parts and assemblies, 46 jobs, 41 videos and 28 guides |
| Porsche 911 Carrera (996.1, 1998–2001) | 3.4 rear-wheel-drive coupé, 443 selectable parts and assemblies, 50 jobs, 33 videos and 19 guides |
| Royal Enfield Bullet Classic 500 (C5 EFI, 2016) | Indian BS III twin-spark single, rear drum, 315 selectable parts and assemblies, 46 jobs, 37 videos and 27 guides |

In the MINI, 911 or Classic 500, choose **Run it** to follow a piston through all four strokes, select a gear or move
the steering and suspension. Search by fault code, part number or symptom. Open a job to follow its steps in
3D, listen hands-free, collect the tools and share a PDF. Enter the model year, market and odometer in
**Service** for applicable maintenance reminders. A buying inspection keeps a candidate’s details separate.

## Royal Enfield Bullet Classic 500

<p>
  <img src="docs/media/classic-500.png" alt="The Classic 500 and its four starting choices in French" width="260">
  <img src="docs/media/classic-500-job.png" alt="The crankcase highlighted at the first step of an oil change" width="260">
</p>

The Classic 500 uses the Jaguar’s five modes. On a phone, drag the panel up for the full list or down for the model.

- In **The bike**, open **Assembly visibility** to fade the fuel tank or hide the frame. Select a part to isolate it or share its sheet.
- In **Run it**, open the cylinder, follow the valve gear, then switch to **Drivetrain**. Start the engine and select first gear to watch both chains.
- **Fix it** includes jobs and tutorials. Where a film matches the step, tap **Watch this step** to jump to it. A bookmark on **The bike** takes you back to an unfinished job.
- In **What’s wrong**, search for `P0335` or the flash counts `66` to find the crankshaft sensor.
- **Upkeep** includes **Service**, the buying inspection and the shopping list. Find **Specs** in **The bike**. Distances are in kilometres. Check your handbook if you have an export model, ABS or a different engine.

[Vehicle coverage and sources](docs/app-store/garage.md) explains the editions and limitations.

## Jaguar workshop

[![The car turning, coming apart and showing a part](docs/media/tour.gif)](docs/media/tour.mp4)

*The full 26-second tour, with the engine cut open and a repair step: [docs/media/tour.mp4](docs/media/tour.mp4)*

Take the car apart in 3D, watch the engine run, and follow 43 repair jobs step by step with the torques, parts and tools for
your exact car. It also covers fault finding, servicing and buying checks. It is made for a phone beside the car, in
English or French, and works without a connection.

| | |
|---|---|
| ![The car taken apart](docs/media/takeapart.jpg) | ![The engine cut open, with the four strokes named](docs/media/engine.jpg) |
| **Take it apart.** Explore 397 parts and look up available numbers and torques | **Run it.** The engine cut open and slowed down |
| ![A brake pad job step](docs/media/job.jpg) | ![What's wrong, searching for a misfire](docs/media/diagnose.jpg) |
| **Fix it.** Step by step, with a film at the right moment | **What's wrong.** Plain words or a fault code |

<p align="center"><img src="docs/media/phone-dark.jpg" width="300" alt="A job step on a phone in dark mode, with hands-free on"><br><b>On a phone</b>, in dark mode, with hands-free reading each step out</p>

## How far to trust it

This is an unofficial owner resource created with AI assistance. It is independent of Jaguar, MINI, Porsche and Royal Enfield. Check safety-critical values against a
factory source before relying on them. You work on your vehicle at your own risk.

The reference tables identify their sources. Nearly all Jaguar torques come from Jaguar's own technical data.
Check the edition, applicability and full procedure before using a figure. See the Jaguar research gaps in
[docs/research-summary.md](docs/research-summary.md). No mechanic has read the plain-language advice, no French reader has
read the French, and the linked films were chosen from their titles and captions, not watched. If you find a wrong value, please open an issue with your source.

## Build it

Needs Node 22 or later. From the repository root, run this after a checkout and after any change to the workshop:

```sh
npm ci
npm run mobile:sync
```

This copies the offline build into both native projects. To check a release candidate, install Chromium with
`npx playwright install chromium`, then run `npm run release:check`. It runs the core and mobile regression tests,
syncs both apps, builds the separate help site and checks the packaged files. It runs locally without signing or uploading.

See [the 1.0.0 release checklist](docs/release-1.0.0.md) for the audit, device tests and outstanding reviews.
Other commands are in [AGENTS.md](AGENTS.md).

## Run it on a phone

The apps carry the 3D car, the workshop data, English and French. Films, links to other sites and sending feedback use
the network. Your car, service mileage and job progress are saved on the phone.

- **Android** — Open `android/` in Android Studio and run **app** on a device or emulator. With JDK 21 and the Android SDK
  configured, `cd android && ./gradlew assembleDebug` builds `app/build/outputs/apk/debug/app-debug.apk`.
- **iPhone and iPad** — On a Mac, open `ios/App/App.xcodeproj` in Xcode 26 or later. Choose the **App** scheme and an iPhone or iPad
  simulator. For hardware, select your development team in Signing & Capabilities, then select your device and run.

For a garage trial, install the app and turn on airplane mode before opening it. Switch languages, turn the car with a
finger and open **Fix it → Engine oil and filter**. Start the job, mark the first step done and advance. Close the app
and reopen it. **Carry on** should open the same step with the first tick saved. **Share PDF** opens the phone’s share sheet with the job card attached.
Inspection reports and shopping lists use the same action.

The app's name is one value, `APP_NAME` in `src/brand.js`: `npm run mobile:sync` copies it into both projects.

### The site behind the apps

[Cutaway Garage](https://xk8.paulcouach.com) offers the signed Android APK, privacy and help pages, and
the feedback inbox. The workshop itself runs on the phone. Android users can install updates over the existing
app if the package identifier and signing key stay the same.

`npm run site` builds `dist-site/`. It downloads the current public APK and checks its SHA-256 digest.
For an offline build or a new release, set `XK8_APK` to the signed file outside the repository. For a new
release, increase the Android version code, reuse the direct download signing key, verify the signature with
`apksigner verify --print-certs`, then update the filename, version, byte count and digest in
`tools/android-download.mjs`.

`XK8_APK=/path/to/release.apk npm run deploy -- --dry-run` checks the upload without publishing.
See [Publishing](docs/status.md) for Cloudflare credentials and deployment.

### Check the apps

Both checks drive the installed app with real touches: the first-launch notice, touch target sizes, French, search, the
privacy text, and turning and tapping the car. Each expects a fresh install, so uninstall the app first.

- **Android** — With the debug app open on an emulator or a phone that `adb devices` lists, run
  `node tools/android-trial.mjs`.
- **iPhone** — On a Mac with [XcodeGen](https://github.com/yonaskolb/XcodeGen), install the app fresh on a booted
  simulator, then:

  ```sh
  cd tools/ios-trial && xcodegen generate
  xcodebuild test -project GarageTrial.xcodeproj -scheme GarageTrial -destination 'platform=iOS Simulator,name=<simulator>'
  ```

For the [iPad layout](docs/ipad.md), run `node tools/ui-tablet.mjs` after building. On a fresh English
iPad simulator, use the Xcode command above with `-only-testing:GarageTests/Tablet` to check the installed app.

### Store builds

This candidate keeps version 1.0.0 on both platforms. Build 9 ran as an iPhone app. The Xcode project
now targets both iPhone and iPad from build 10. Android uses `versionCode` 1 for the first Play upload. Check both consoles before signing and increase
any build number already used. Change the public version only for a new version.

- **Google Play** — Make an upload key once and keep it, and its password, outside the repository:

  ```sh
  keytool -genkeypair -keystore ~/xk8-upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
  ```

  Supply `XK8_UPLOAD_KEYSTORE` (absolute path) and `XK8_UPLOAD_PASSWORD` from a local secret store. Run
  `cd android && ./gradlew bundleRelease` to produce `app/build/outputs/bundle/release/app-release.aab`.
  Without the key the bundle is unsigned. Verify the signer before uploading.
- **App Store** — The Xcode project names its development team. Sign in to that Apple account under Xcode > Settings >
  Accounts, then use Product > Archive and Distribute App, or these two commands. Use your own team for a fork.

  ```sh
  xcodebuild archive -project ios/App/App.xcodeproj -scheme App -configuration Release \
    -destination 'generic/platform=iOS' -archivePath /tmp/Garage.xcarchive -allowProvisioningUpdates
  xcodebuild -exportArchive -archivePath /tmp/Garage.xcarchive -exportPath /tmp/garage-export \
    -exportOptionsPlist ios/ExportOptions.plist -allowProvisioningUpdates
  ```

  The second writes a signed `App.ipa` and uploads nothing. Run both in a Terminal on the Mac's own desktop: over SSH
  the login keychain is locked and signing fails. The listing text, privacy answers and review notes are drafted in
  [docs/app-store/](docs/app-store/README.md).

## Docs

- [Architecture](docs/architecture.md) and [interfaces](docs/interfaces.md): how the code fits together
- [Data contract](docs/data-contract.md): the rules every fact follows
- [Research summary](docs/research-summary.md) and [data conflicts](docs/data-conflicts.md): sources, gaps and disagreements
- [French](docs/i18n.md): the translation contract
- [Status](docs/status.md): what is tested, known problems, publishing

## Credits and licence

The method follows [teardown](https://github.com/elvarofficial/teardown), and the shader warm-up comes from
[claude-motion](https://github.com/whaleyxbt/claude-motion). Built with [three.js](https://threejs.org). Their licences are
in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Code and original text are under the MIT licence. Facts and specifications remain facts, and the sources cited in `data/`
keep their own rights. Jaguar, MINI, Porsche and their model names are trademarks of their owners and are used here only to identify
the cars.
