# Store listing

Paste into App Store Connect. Paul chose the name, Cutaway Garage, on 1 December 2026 ([names.md](names.md)). The subtitle
is my pick and is his to change. Limits, from the App Store Connect reference pages "App information" and "Platform version
information": name 30 characters, subtitle 30, promotional text 170, description 4,000, keywords 100 bytes.

Counts in the text (43 jobs, 363 torque figures, 564 fault codes, 399 parts) are the record counts in `data/` on
30 November 2026. Recount before pasting if the data has changed.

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
| Version | `1.0.0`, build 1. The record was created with this version |

## English (U.K.)

**Name:** `Cutaway Garage` (14)

**Subtitle:** `3D repair guides for your car` (29). Two others that fit: `Take your car apart in 3D` (25),
`A 3D workshop for home garages` (30).

**Promotional text** (140 characters):

```
Take the car apart in 3D, follow each repair step by step, and find the right torque for your exact car. Works in the garage with no signal.
```

**Description:**

```
Cutaway Garage puts a working 3D car on your phone, so you can see how it goes together before you pick up a spanner.

The first car in the garage is the Jaguar XK8 and XKR (X100), built from 1996 to 2006: 4.0 and 4.2, coupe and convertible, with or without the supercharger. Choose yours and everything on screen is cut down to that car.

TAKE IT APART
A 3D model built part by part, 399 of them. Pull the car apart, look through the body, and tap any part to see what it is, where it sits and the numbers that go with it.

RUN IT
Watch the engine turn with the block cut open and slowed down. Change gear, open the roof, and see what the suspension and steering do.

FIX IT
43 repair jobs, step by step. Each step shows the part on the car, the tools, the torque and what to be careful of. Tick steps off as you go. The app remembers where you stopped.

WHAT'S WRONG
Describe the fault in plain words, or type a fault code. 564 codes and the weak spots this car is known for.

UPKEEP
The service schedule for your mileage, fluids and capacities, 363 torque figures, a buying inspection and a shopping list.

MADE FOR THE GARAGE
- Works with no connection. Only the repair films, links to other sites and sending feedback need the internet.
- Hands-free reads each step aloud, for when your hands are dirty.
- Large text, dark mode, Nm or lb ft.
- Share or print a job card as a PDF.
- English and French.
- No account, no adverts, no tracking.

HOW FAR TO TRUST IT
Every figure shows where it comes from and how sure it is. A value that could not be found is left blank, never guessed. Check anything that matters for safety against the maker's own documents before you rely on it.

Cutaway Garage is an unofficial owner resource. It is not connected with or endorsed by Jaguar. You work on your car at your own risk.
```

**Keywords** (two sets, each under 100 bytes; pick one):

```
xk8,xkr,x100,jaguar,repair,manual,torque,fault codes,obd,service,diy,mechanic,3d,car,workshop
```

```
car repair,manual,torque,fault codes,obd,service,diy,mechanic,3d,engine,workshop,classic car
```

The first names the car, which is what an owner types. Guideline 2.3.7 asks for "keywords that accurately describe your
app" and forbids packing metadata "with trademarked terms ... just to game the system". Naming the one car the app covers
is accurate, so my recommendation is the first set. If Apple objects, switch to the second: keywords can be changed with
any new version.

**Support URL:** `https://xk8.paulcouach.com/support`

**Privacy Policy URL:** `https://xk8.paulcouach.com/privacy`

**Marketing URL** (optional): `https://xk8.paulcouach.com`

None of the three loads the new pages until the site is deployed from this branch. Guideline 2.1(a) asks for "fully
functional URLs", so deploy first.

## French

**Name:** `Cutaway Garage` (14)

**Subtitle:** `Guides de réparation en 3D` (26). Two others that fit: `Votre voiture démontée en 3D` (28),
`L'atelier 3D du garage maison` (29).

**Promotional text** (158 characters):

```
Démontez la voiture en 3D, suivez chaque réparation étape par étape et trouvez le bon couple de serrage pour votre voiture. Fonctionne au garage, sans réseau.
```

**Description:**

```
Cutaway Garage met une voiture 3D qui fonctionne sur votre téléphone, pour voir comment elle est assemblée avant de prendre une clé.

La première voiture du garage est la Jaguar XK8 et XKR (X100), construite de 1996 à 2006 : 4.0 et 4.2, coupé et cabriolet, avec ou sans compresseur. Choisissez la vôtre et tout ce qui s'affiche est limité à cette voiture.

LA DÉMONTER
Un modèle 3D construit pièce par pièce, 399 au total. Écartez les pièces, regardez à travers la carrosserie, et touchez une pièce pour voir ce qu'elle est, où elle se trouve et les valeurs qui vont avec.

LA FAIRE TOURNER
Regardez le moteur tourner, bloc ouvert et au ralenti. Changez de rapport, ouvrez le toit, et voyez ce que font la suspension et la direction.

LA RÉPARER
43 interventions, étape par étape. Chaque étape montre la pièce sur la voiture, les outils, le couple de serrage et les précautions. Cochez les étapes au fur et à mesure. L'application retient où vous vous êtes arrêté.

QU'EST-CE QUI NE VA PAS
Décrivez la panne avec vos mots, ou saisissez un code défaut. 564 codes et les points faibles connus de cette voiture.

L'ENTRETIEN
Le plan d'entretien selon votre kilométrage, les fluides et les capacités, 363 couples de serrage, une inspection avant achat et une liste d'achats.

FAITE POUR LE GARAGE
- Fonctionne sans connexion. Seuls les vidéos de réparation, les liens vers d'autres sites et l'envoi d'un avis ont besoin d'Internet.
- Le mode mains libres lit chaque étape à voix haute, quand vos mains sont sales.
- Grand texte, mode sombre, Nm ou lb ft.
- Partagez ou imprimez une fiche d'intervention en PDF.
- En français et en anglais.
- Sans compte, sans publicité, sans suivi.

JUSQU'OÙ S'Y FIER
Chaque valeur indique d'où elle vient et son degré de certitude. Une valeur introuvable reste vide, jamais devinée. Vérifiez dans les documents du constructeur tout ce qui touche à la sécurité avant de vous y fier.

Cutaway Garage est une ressource non officielle de propriétaires, sans lien avec Jaguar et non approuvée par Jaguar. Vous travaillez sur votre voiture à vos risques et périls.
```

**Keywords:**

```
xk8,xkr,x100,jaguar,réparation,manuel,couple,code défaut,obd,entretien,mécanique,3d,auto
```

**Support URL:** `https://xk8.paulcouach.com/assistance`

**Privacy Policy URL:** `https://xk8.paulcouach.com/confidentialite`

The README says no French reader has read the app's French. That holds for this listing too.
