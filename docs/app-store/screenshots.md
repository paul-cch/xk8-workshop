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

On the Mac, with the app installed on a booted simulator:

```
xcrun simctl io booted screenshot shot-1.png
```

A simulator screenshot is a PNG at the device's full pixel size. If App Store Connect refuses it for an alpha channel,
flatten it: `sips -s format jpeg shot-1.png --out shot-1.jpg`.

## A shot list

Six, in the order a buyer should see them. Guideline 2.3.3 wants the app in use, not a title card.

1. The first screen: the whole car, with the four ways in.
2. The car pulled apart, a part selected with its panel open.
3. The engine running with the block cut open.
4. A job step: the part lit on the car, the torque, "Step done".
5. A fault code looked up in "What's wrong".
6. The service plan for a mileage, in dark mode.

Choose a car first, so the top bar shows a real model year. My advice is to add no headline over the pictures that
names the maker: the car's name in the app's own top bar is the app in use, and a banner is marketing.
