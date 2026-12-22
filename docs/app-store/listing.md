# Store listing

Paste into App Store Connect. Paul chose the name, Cutaway Garage, on 1 December 2026 ([names.md](names.md)). The subtitle
is my pick and is his to change. Limits, from the App Store Connect reference pages "App information" and "Platform version
information": name 30 characters, subtitle 30, promotional text 170, description 4,000, keywords 100 bytes.

Checked against the bundled data on 19 December 2026. The Jaguar has 43 jobs, 363 torque figures and 411 distinct
fault codes across 564 records. The model includes 397 of the 399 catalogue parts and all 139 referenced in job steps.
Recheck with `npm run release:check` and `node tools/coverage.mjs` after data or model changes.

## Fields that are the same in every language

| Field | Value |
|---|---|
| Bundle ID | `com.paulcouach.garage` |
| SKU | `cutaway-garage`, set when the record was created on 1 December 2026. Never shown, and fixed |
| Primary language | English (U.K.) |
| Primary category | Reference ("Apps that assist the user in accessing or retrieving information", which lists how-tos) |
| Secondary category | Lifestyle, or none |
| Price | Free, no in-app purchases |
| Copyright | `2026 Paul Couach` |
| Version | `1.0.0`, candidate build 9. Build 8 was the last recorded TestFlight upload |

## English (U.K.)

**Name:** `Cutaway Garage` (14)

**Subtitle:** `3D repair guides` (16). Two others that fit: `Take your car apart in 3D` (25),
`A 3D workshop for home garages` (30).

**Promotional text**

```
Explore three cars and a motorcycle in 3D. See what’s under the bodywork, follow offline checklists and find a guide for your model.
```

**Description:**

```
Cutaway Garage puts a 3D workshop on your phone, so you can see how it goes together before you pick up a spanner.

MINI, PORSCHE AND ROYAL ENFIELD
Explore the 2002–2006 MINI Cooper R50 1.6 hatch with 433 selectable parts and assemblies, or the 1998–2001 Porsche 911 Carrera 996.1 3.4 rear-wheel-drive coupé with 443 selectable parts and assemblies. Follow a piston through four strokes, change gear and move the steering and suspension. Each model has a cutaway and an exploded view.

The Royal Enfield Bullet Classic 500 has 315 selectable parts and assemblies. Follow the primary chain from the crankshaft to the clutch, listen to the single-cylinder engine or trace a warning light to its sensor. The model covers the 2016 Indian C5 EFI with twin spark plugs and a rear drum brake.

These three workshops include 142 offline checklists and 185 tutorial links, including 111 videos. Search fault codes and symptoms, look up torques and fluids, or add tools and parts to your list. Set the year and market to see available service intervals. Save a separate buying inspection.

JAGUAR WORKSHOP
The following repair, simulation, fault-finding and upkeep features cover the Jaguar XK8 and XKR (X100), built from 1996 to 2006. Choose the engine, body and year to see the details for your car.

TAKE IT APART
Explore 397 parts in 3D. Pull the car apart, look through the body and tap a part to see its name, location and specifications.

RUN IT
Watch the engine turn with the block cut open and slowed down. Change gear, open the roof, and see what the suspension and steering do.

FIX IT
43 repair jobs, step by step. See where parts fit and check the tools, warnings and available torque figures as you work. Tick steps off as you go. The app remembers where you stopped.

WHAT'S WRONG
Describe the fault in plain words, or type a fault code. Look up 411 codes and the weak spots this car is known for.

UPKEEP
The service schedule for your mileage, fluids and capacities, 363 torque figures, a buying inspection and a shopping list.

MADE FOR THE GARAGE
- Works with no connection. Films, external links and feedback need internet access. Some speech services also need a connection.
- Hands-free reads each step aloud, for when your hands are dirty.
- Large text, dark mode, Nm or lb ft.
- Share a job card as a PDF.
- English and French.
- No account, no adverts, no tracking.

HOW FAR TO TRUST IT
Every figure shows where it comes from and how sure it is. A value that could not be found is left blank, never guessed. Check anything that matters for safety against the maker's own documents before you rely on it.

Cutaway Garage is an unofficial owner resource. It is not connected with or endorsed by Jaguar, MINI, Porsche or Royal Enfield. You work on your vehicle at your own risk.
```

**Keywords** (two sets, each under 100 bytes; pick one):

```
xk8,xkr,x100,jaguar,repair,manual,torque,fault codes,obd,service,diy,mechanic,3d,car,workshop
```

```
car repair,manual,torque,fault codes,obd,service,diy,mechanic,3d,engine,workshop,classic car
```

The first set focuses on Jaguar-specific repair terms. Use the broader second set if required by review.

**Support URL:** `https://xk8.paulcouach.com/support`

**Privacy Policy URL:** `https://xk8.paulcouach.com/privacy`

**Marketing URL** (optional): `https://xk8.paulcouach.com`

The bundled support and privacy copy changed on 20 December. Publish and recheck both languages before submission.

## French

**Name:** `Cutaway Garage` (14)

**Subtitle:** `Guides de réparation en 3D` (26). Two others that fit: `Votre voiture démontée en 3D` (28),
`L'atelier 3D du garage maison` (29).

**Promotional text**

```
Explorez trois voitures et une moto en 3D. Regardez sous la carrosserie, suivez les fiches hors ligne et trouvez un tutoriel pour votre modèle.
```

**Description:**

```
Avec Cutaway Garage, explorez votre véhicule en 3D sur votre téléphone avant de sortir les outils.

MINI, PORSCHE ET ROYAL ENFIELD
Explorez la MINI Cooper R50 1,6 l de 2002 à 2006 et ses 433 éléments sélectionnables, ou la Porsche 911 Carrera 996.1 3,4 l, coupé à propulsion de 1998 à 2001, et ses 443 éléments sélectionnables. Suivez un piston pendant les quatre temps, changez de rapport et actionnez la direction et les suspensions. Chaque modèle propose une vue en coupe et un éclaté.

La Royal Enfield Bullet Classic 500 compte 315 éléments sélectionnables. Suivez la chaîne primaire du vilebrequin à l’embrayage, écoutez le monocylindre ou remontez du voyant moteur au capteur concerné. Le modèle représente la C5 EFI indienne de 2016 à double allumage et frein arrière à tambour.

Ces trois ateliers proposent 142 listes de contrôle hors ligne et 185 liens vers des tutoriels, dont 111 vidéos. Recherchez un code défaut ou un symptôme, vérifiez les couples et les fluides ou ajoutez des pièces et des outils à votre liste. Sélectionnez le millésime et le marché pour afficher les échéances disponibles. Enregistrez un contrôle avant achat séparément.

ATELIER JAGUAR
Les fonctions de réparation, simulation, diagnostic et entretien ci-dessous concernent les Jaguar XK8 et XKR (X100) produites de 1996 à 2006. Choisissez la motorisation, la carrosserie et l’année pour afficher les informations correspondant à votre modèle.

LA DÉMONTER
Explorez 397 pièces en 3D. Affichez la vue éclatée ou rendez la carrosserie transparente. Touchez une pièce pour découvrir son nom, son emplacement et ses caractéristiques.

LA FAIRE TOURNER
Regardez le moteur tourner, bloc ouvert et au ralenti. Changez de rapport, ouvrez le toit, et voyez ce que font la suspension et la direction.

LA RÉPARER
43 interventions, étape par étape. Repérez les pièces sur la voiture et consultez les outils nécessaires, les précautions et les couples de serrage disponibles. Cochez les étapes au fur et à mesure. L'application retient où vous vous êtes arrêté.

TROUVER UNE PANNE
Décrivez la panne avec vos mots, ou saisissez un code défaut. Consultez les 411 codes et les points faibles connus de ce modèle.

L'ENTRETIEN
Le plan d'entretien selon votre kilométrage, les fluides et les capacités, 363 couples de serrage, une inspection avant achat et une liste d'achats.

FAITE POUR LE GARAGE
- Fonctionne sans connexion. Les vidéos, les liens externes et l’envoi de commentaires nécessitent une connexion, tout comme certains services vocaux.
- Le mode mains libres lit chaque étape à voix haute, quand vos mains sont sales.
- Grand texte, mode sombre, Nm ou lb ft.
- Partagez une fiche d'intervention en PDF.
- En français et en anglais.
- Sans compte, sans publicité, sans suivi.

JUSQU'OÙ S'Y FIER
Chaque valeur indique d'où elle vient et son degré de certitude. Une valeur introuvable reste vide, jamais devinée. Vérifiez dans les documents du constructeur tout ce qui touche à la sécurité avant de vous y fier.

Cutaway Garage est un guide indépendant destiné aux propriétaires. Jaguar, MINI, Porsche et Royal Enfield ne participent pas au projet et ne l’ont pas approuvé. Vous travaillez sur votre véhicule à vos risques et périls.
```

**Keywords:**

```
xk8,xkr,x100,jaguar,réparation,manuel,couple,code défaut,obd,entretien,mécanique,3d,auto
```

**Support URL:** `https://xk8.paulcouach.com/assistance`

**Privacy Policy URL:** `https://xk8.paulcouach.com/confidentialite`

Have a native French reader review both the listing and the app before submission.

## Google Play draft

Use the same title, long descriptions and privacy links as above. Short descriptions for review follow.

- English (UK) — Explore Jaguar, MINI, Porsche and Royal Enfield in 3D with offline checklists.
- French — Jaguar, MINI, Porsche et Royal Enfield en 3D avec des fiches hors ligne.

Check the final Android build against the Play Console forms. Review optional feedback, the contact address,
third-party video requests and speech availability separately from the Apple privacy draft.
