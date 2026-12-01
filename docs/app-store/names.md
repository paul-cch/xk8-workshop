# The name

Paul's decision of 30 November 2026: the store app will not be an XK8-only app. It becomes a garage that can hold more
cars, with the XK8 and XKR as the first. So the name carries no car maker's or model's name, which also removes the
likeliest rejection (guidelines 4.1(c) and 5.2.1, another developer's product name in an app name).

**Chosen on 1 December 2026: Cutaway Garage.** Paul picked it from a second batch, below. The website takes the same name.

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

My pick from these five was Workshop Bay. Paul asked for more.

## A second batch

Searched the same way on 1 December 2026. None has an app with that exact name, or one that starts with it, in the
three stores. The names with a result in the last column were then searched again for a seller or developer whose name
contains them, in the UK, US, French, German and Turkish stores.

| Name | Length | Nearest results in the UK store | Note | Seller names |
|---|---|---|---|---|
| **Cutaway Garage** | 14 | Toolstation, Garage Matters, Garage Sale Locator | **Chosen.** Says the main trick, seeing inside the car | clean |
| Garage Atlas | 12 | BIG Garage, My Summer Garage, Atlas Auto AR Visualizer | An atlas of the car | **taken, see below** |
| Driveway Mechanic | 17 | mechanic games, an AI mechanic app | Says who it is for. A busier field | clean |
| Part by Part | 12 | fitness and drawing apps | No word for car or garage | clean |
| Spanner Bay | 11 | unrelated | "Spanner" is a wrench in the US | clean |
| Glass Garage | 12 | a glass identifier, a garage game | Could be read as about glass | clean |
| Bench & Bay | 11 | apps about benches | | clean |
| Wrench Bay, Bay One, Sump & Spanner, Marque Bay, Shed Mechanic, Car Apart, Nut & Bolt Garage | | | Clear, not shortlisted | not searched |

Dropped: "Open Garage" (an app called OpenGarage Web opens garage doors) and "Lift Bay" (search answers with Lyft).

**Garage Atlas was Paul's first choice, and it was withdrawn the same day.** The App Store has a developer whose company
name is Garage Atlas Tasarım Teknoloji A.Ş., a Turkish firm trading as Atlas Space. It sells four apps, and one, Atlas
Auto AR Visualizer, shows a car in 3D. The first search compared app names only, so it missed a clash in the seller's
name. Workshop Bay, Open Bonnet and Torque & Thread from the first batch were searched for seller names too and are clean.

A web search for "Cutaway Garage" on 1 December 2026 found no business, product or app of that name.

The same day it was searched in TMview, the joint search of the EUIPO network, which holds the UK, EU, French, US and
WIPO registers among others. "Cutaway Garage" and "Cutawaygarage" returned nothing. A control search, "Haynes manual",
returned its two marks, so the search was working. Forty marks contain "cutaway". The nearest to this app:

| Mark | Register | Classes | Status | Why it is noted |
|---|---|---|---|---|
| CUTAWAY (4723243) | France | 35, 41, 42 | registered | the one word, in class 41 (education and entertainment) |
| VIZ CUTAWAY (97598357) | United States | 9 | registered | software class, by a graphics firm |
| paracutaway (UK00909327941, 009327941) | UK and EU | 9, 15, 16 | registered | software class, a music product |

The rest are for crop chemicals, clothing, drink, guitars and skydiving. "Cutaway" is also the ordinary word for a
drawing or model with part of the casing removed, which is what the app shows. This is a register search, not legal
advice, and it does not cover unregistered names.

A subtitle carries what the app is, for example "3D repair guides for your car" (29 characters). The limit is 30
characters for each (App Store Connect reference, "App information").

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

The website is renamed with the apps: Paul chose one name everywhere on 1 December 2026, and the site was deployed with
the new name the same day.
