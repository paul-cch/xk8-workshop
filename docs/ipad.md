# Cutaway Garage on iPad

Build 9 declared support for iPhone alone. iPadOS gave it an iPhone window with a magnification
control. Build 10 includes device families 1 and 2 in Debug and Release. The app keeps its identifier,
saved workshop and four iPad orientations. Rotation and resizing use the same running workshop.

## Design decisions

1. [Designing for iPadOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-ipados)
   recommends keeping related information visible together. During a repair the highlighted part stays
   in sight while you scroll the instructions. The model sits above the steps in portrait and beside
   them in landscape.
2. [Layout](https://developer.apple.com/design/human-interface-guidelines/layout) and
   [multitasking](https://developer.apple.com/design/human-interface-guidelines/multitasking)
   recommend adapting to the current window. At 700 CSS pixels across there is room for the persistent
   workshop. A narrow window falls back to the compact controls. Short landscape phones keep their
   existing layout. The width is a workshop design choice, not an Apple requirement.
3. [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
   gives 44 by 44 points as the default iPad control size. The toolbar reserves at least that much
   space per button and moves the modes to a second row when space is tight. The app’s large text
   setting remains separate from system Dynamic Type.
4. [Gestures](https://developer.apple.com/design/human-interface-guidelines/gestures) recommends
   alternatives to gestures. Camera buttons provide preset views, and Previous and Next remain
   available without swiping. Command-K opens search with a physical keyboard.

The Jaguar, MINI and Porsche use the same five modes, settings and step controls. On the MINI and
Porsche, The car includes Specs, Fix it includes Tutorials, and Upkeep includes the shopping list.
The camera positions, job instructions, service records and checklists belong to the selected car.

## Checks

Run `npm run mobile:sync` and `node tools/ui-tablet.mjs` for the responsive workshop. The browser test
changes window size in the middle of an oil change. Run the Tablet test in [the native trial](../tools/ios-trial/project.yml)
on a fresh English iPad simulator to check the actual web view and system share sheet. Confirm the
[13-inch screenshot requirement](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/)
before public submission.
