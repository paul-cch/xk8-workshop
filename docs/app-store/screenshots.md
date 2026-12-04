# Screenshots

Sizes from Apple's "Screenshot specifications" reference page, read on 30 November 2026. The page no longer labels
iPhones by inches, so what used to be called the 6.9 inch size is the row Apple now calls "iPhone with Dynamic Island (large display)".

## What Apple requires today

The page states the requirement twice, and the two do not agree, so meet both:

1. Its summary: "To submit your app, you must provide screenshots for the following required display sizes: iPhone: At
   least one screenshot for iPhone with Dynamic Island (medium display)."
2. Its table, against "iPhone with Face ID (large display)": "Required if app runs on iPhone and screenshots for iPhone
   with Dynamic Island (large display) aren't provided."

| Set | Accepted sizes, portrait (landscape is the same numbers reversed) | A simulator that produces it |
|---|---|---|
| iPhone with Dynamic Island, large display | 1320 x 2868, 1290 x 2796 or 1260 x 2736 | iPhone 17 Pro Max |
| iPhone with Dynamic Island, medium display | 1206 x 2622 or 1179 x 2556 | iPhone 17 Pro, the simulator already on the Mac |

Other rules on the page:

- One to ten screenshots per size, as `.jpeg`, `.jpg` or `.png`. "Images can't include alpha channels or transparencies."
- Smaller iPhone sizes are filled in by scaling these down.
- iPad: "iPad (if your app supports iPadOS): At least one screenshot for iPad 13-inch display." The first release is
  iPhone only, so none are owed. If iPad is added later the sizes are 2064 x 2752 or 2048 x 2732.
- "iPhone Duo": the page says its screenshots (1398 x 2034 and 2007 x 2853) "will be required for any app using the iOS
  27.1 SDK or later" from April 2027. The release archive built on 1 December 2026 uses the iOS 27.2 SDK, so a build
  submitted from April 2027 will owe them.

## Taking them

`tools/ios-trial/Tests/StoreShots.swift` takes them from the installed app with real taps, so they can be taken again
after any change. On the Mac, with the app built and freshly installed on a booted simulator (the simulator's own
language left in English):

```
xcrun simctl status_bar booted override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3 --dataNetwork wifi
cd tools/ios-trial && xcodegen generate
TEST_RUNNER_STORE_SHOTS=/tmp/store-shots TEST_RUNNER_STORE_LANG=en xcodebuild test -project GarageTrial.xcodeproj \
  -scheme GarageTrial -destination 'platform=iOS Simulator,name=<simulator>' -only-testing:GarageTests/StoreShots
```

Uninstall and reinstall the app, then run it again with `TEST_RUNNER_STORE_LANG=fr` for the French set. A run takes
under two minutes. Without `TEST_RUNNER_STORE_SHOTS` the test is skipped, so the ordinary trial run is unchanged. If a
label it presses has changed, it stops and writes what was on the screen to `missing.txt` in the same folder.

Each picture is a PNG at the simulator's full size, with no alpha channel: 1206 x 2622 on the iPhone 17 Pro. For the
large-display set, run it on an iPhone 17 Pro Max simulator.

## The pictures

Seven for each language, numbered in the order a buyer should see them. Guideline 2.3.3 wants the app in use, not a
title card, and these are the app itself.

| File | What it shows |
|---|---|
| `1-home` | The whole car, with the four ways in |
| `2-apart` | The car pulled apart, a part chosen with its panel open |
| `3-engine` | The engine running, cut open, with the four strokes named |
| `4-job-step` | A step of the oil change: the part lit on the car, the words, Done and Next |
| `4b-job-torque` | The same step raised to its tightening figure and where it comes from |
| `5-fault-code` | Fault code P0171: how urgent, and the causes, most likely first |
| `6-service-plan` | The service plan at 84,000 miles, in dark |

Both sets were taken on 1 December 2026 on the iPhone 17 Pro simulator, from the code as merged that day. They are not
in the repository. They are in `~/xk8-app-store/screenshots/` on the workstation and `~/Documents/xk8-store-shots/` on
the Mac. Once a car is chosen, none of the seven shows the app's name, so a rename does not make them stale.

My advice is to add no headline over the pictures that names the maker: the car's name in the app's own top bar is the
app in use, and a banner is marketing.

## Out of date since 1 December 2026

The fourteen pictures were taken before the phone layout changed (branch `t3/phone-declutter`). They show EN/FR and a
feedback button in a solid top bar, the four newcomer cards on the home screen, the row of camera buttons across the car,
and the car's name repeated in the home panel. The top bar is now three floating buttons. Take them again with the run above before submitting, once the layout is
settled. `1-home` will then show the car, the Views button and the row that opens the car up, not the four ways in.
