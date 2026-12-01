# Compliance answers

## Export compliance

`Info.plist` now sets `ITSAppUsesNonExemptEncryption` to `NO`, so App Store Connect does not ask on every upload.

Apple's "Complying with encryption export regulations" says to set it to `NO` when the app and the libraries it links
use no encryption, or only encryption that is exempt from the documentation requirement, and that encryption built into
the operating system, such as an HTTPS connection made through URLSession, is typically exempt. The app's only
encryption is the HTTPS the system makes for the feedback message, the films and their thumbnails. It ships no
cryptography of its own.

Two things remain Paul's: the declaration is his to make, and Apple's page says an app using exempt encryption "might
alternatively be required to submit a year-end self-classification report to the U.S. government". Read that section
once before the first release.

## EU Digital Services Act: trader status

App Store Connect > Business > Agreements > Compliance > Digital Services Act. Apple asks every developer, "even if you
don't distribute apps in the EU".

Apple will not decide it: "You must assess whether you're a trader for EU law purposes." The factors it lists are
revenue from the app, commercial practices towards consumers, VAT registration, and whether the app is developed "in
connection with your trade, business, craft, or profession".

The draft answer is **"This is not a trader account"**: the app is free, has no adverts or purchases, and is a personal
project. A non-trader gives no public contact details. EU users are told that consumer-protection law does not apply to
contracts with the developer. If the app is later charged for, or becomes part of paid work, the answer changes.

## Content rights

App Store Connect asks whether the app contains, shows or accesses third-party content, and whether you have the rights.
Answer **Yes, it does**, and that you are permitted:

- Repair films are shown in YouTube's own embedded player. A film the data marks as not embeddable opens in YouTube
  instead. Nothing is downloaded or saved (guideline 5.2.3).
- Figures are facts gathered from the sources each one names, written in the app's own words (`docs/data-contract.md`).
- Since this change, the app names a copy of a Jaguar manual by title and document number and does not link to it. The
  rule also catches the one copy of ZF's gearbox manual. The website still links. Paul approved the app change on
  30 November 2026; the website is a separate choice, and the switch is one condition in `showProvenance()` in
  `src/ui/widgets.js` (drop `installed &&`).
- JagRepair.com's own how-to pages, and all forum, vendor and official links, are kept.

## Devices

The first release is **iPhone only** (`TARGETED_DEVICE_FAMILY = 1`), so no iPad screenshots are owed. This was a
default taken while preparing, not Paul's decision. To reverse it, set the value back to `"1,2"` in both build configurations of
`ios/App/App.xcodeproj/project.pbxproj` and add iPad screenshots.

An iPhone-only app can still be opened on an iPad in compatibility mode, and guideline 2.4.1 says "iPhone apps should run
on iPad whenever possible". It has not been tried there.

`UIRequiredDeviceCapabilities` is now `arm64`. It was `armv7`, the 32-bit value from an old template.

## Before uploading

- The team in the Xcode project is `62L3SH9232`. It must be the team that joined the Developer Program.
- Set `MARKETING_VERSION` to the release version and raise `CURRENT_PROJECT_VERSION` for each upload.
- Build the release on the Mac. Uploads were said to need Xcode 26 and the iOS 26 SDK or later; the Mac has Xcode
  27.2. Check Apple's current minimum on the day.
