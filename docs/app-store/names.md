# The name

Paul's decision of 30 November 2026: the store app will not be an XK8-only app. It becomes a garage that can hold more
cars, with the XK8 and XKR as the first. So the name carries no car maker's or model's name, which also removes the
likeliest rejection (guidelines 4.1(c) and 5.2.1, another developer's product name in an app name).

## Five candidates

Each was searched on 30 November 2026 in the App Store search API, in the UK, US and French stores (top 30 results each).
"Clear" means no app has that exact name and none starts with it. This is not a trademark search: before the final choice,
search the UK IPO and EUIPO registers for the name in class 9 (software) and class 41 (education).

| Name | Length | App Store | Why it might fit | Against |
|---|---|---|---|---|
| **Workshop Bay** | 12 | clear | Keeps "Workshop" from the site people already know. Each car becomes a bay, which is how a second car would be shown. Holds a word people search for | Plain |
| Open Bonnet | 11 | clear | Memorable, says what the app does | "Bonnet" is a hood in the US, where many of these cars are |
| Garage Apart | 12 | clear | Says the main trick: the car comes apart | Reads oddly aloud |
| Torque & Thread | 15 | clear (searched as "Torque and Thread") | Sounds like a workshop, hints at the figures | Says nothing about 3D or taking apart |
| Axle Stand | 10 | clear | Short, a real object in every home garage | The top results are car games, so it may be read as one |

Dropped: "Teardown Garage", because Teardown is a well-known game.

**My pick is Workshop Bay.** A subtitle then carries what it is, for example "3D repair guides for your car" (29
characters). The limit is 30 characters for each (App Store Connect reference, "App information").

## Setting the name

1. Change `APP_NAME` in `src/brand.js`.
2. Run `npm run mobile:sync`. It runs `tools/app-name.mjs`, which copies the name into `capacitor.config.json`, the iPhone
   `Info.plist` (the name under the icon) and Android's `strings.xml`.
3. Run `npm test` and rebuild.

That one value reaches the top bar, the first screen, the page title, the printed and shared cards, the share card, the
privacy and help pages, the installable-website manifest and both phone projects.

It does not reach these, which name the car or the site and are separate decisions:

- The page description and the share card's second line, which describe the XK8 and XKR (`DOC_DESC` in `src/i18n.js`,
  `tools/og.mjs`). They are right while there is one car.
- The website's address, `xk8.paulcouach.com`, and the app's internal address, `xk8-workshop.localhost`. Both are listed
  in the feedback worker, so changing either means a worker deploy first.
- The heading of the private inbox in `worker/_worker.js`, which only Paul sees.
- Storage keys (`xk8-workshop`, `xk8-workshop-plan`, `xk8-feedback-queue`). Renaming them would lose saved state.
- `README.md`, `AGENTS.md` and the other docs.

One choice to make with the name: whether the website is renamed too. Today the site and the apps share the value. If the
site should stay "XK8 Workshop" while the apps take the garage name, the value has to become two, which is a small change
in `src/brand.js` (pick by `installed` from `src/mobile.js`).
