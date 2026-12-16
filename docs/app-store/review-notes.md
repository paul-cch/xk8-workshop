# Notes for App Review

Paste into "App Review Information > Notes". The contact name, phone and email in that section are Paul's own and are
shown only to Apple. Sign-in required: **No**.

```
Cutaway Garage is a 3D workshop guide for car owners. It opens on the Jaguar XK8 and XKR (1996 to 2006).

NO ACCOUNT
There is no login and no purchase. Everything is available from the first screen.

FIRST LAUNCH
A notice says the app is unofficial, is independent of Jaguar, MINI and Porsche, and that the owner works at their own risk. Tap "I understand". It is shown once. The safety guidance remains available in the workshop.

IT WORKS OFFLINE
The 3D model, all the data and both languages are inside the app. To check:
1. Turn on Airplane Mode and open the app.
2. Tap "Fix it", choose "Engine oil and filter", tap "Start the job".
3. Tick "Done", tap "Next", then close the app from the app switcher.
4. Open it again. "Carry on" returns to the step you left.
Films and thumbnails, external links and feedback use the network. The phone's speech service may also require internet access.

WHAT IS NATIVE
- Saved state (car, settings, job progress) is kept in the phone's own preferences store, not in web storage.
- In a job, "Share PDF" makes a PDF of the job card on the device and opens the iOS share sheet.
- The 3D car is drawn on the device. Nothing is streamed.

SWITCH CARS
Tap the car name at the top to choose the MINI Cooper R50 or Porsche 911 Carrera 996.1. Tap Engine in Parts, open a checklist in Jobs and tick a step. Switch cars and return to see saved progress. Tutorials includes links to videos and original references. Specs shows sources. These two cars have a smaller set of features. The repair catalogue, diagnostics, VIN lookup, service planner and speech features are for the Jaguar.

MICROPHONE AND SPEECH
These are asked for only if the user turns on "Hands-free" inside a job. It reads each step aloud and, if speech recognition is available and permitted, listens for six words (next, back, repeat, torque, done, stop). The app itself never records, stores or receives audio: recognition is done by the phone's own speech service.

CONTENT
The 3D models are built in code for this app. The text is written for this app, in its own words. Each figure shows its source and a confidence level. Where a source is a copy of a manufacturer's document, the app names the document and its number and does not link to the copy. The app uses no logo or badge of any car maker.

PRIVACY
Settings (the gear) > Privacy shows the full policy inside the app. The only data the app sends to us is a feedback message the user chooses to send, with an email address if they want a reply. The Jaguar loads video thumbnails and its player from YouTube. MINI and Porsche tutorials open externally when selected.

CONTACT
Open Settings (the gear) and tap "Send feedback". There is also a form at https://xk8.paulcouach.com/support
```

Before pasting, check three things against the build being submitted:

1. The button labels quoted above. The accessible names for Done and Next are Step done and Next step.
2. That "Share PDF" appears in a job step on a real iPhone. It passed on the simulator.
3. That hands-free listens on a real iPhone. It is unproven in the iOS web view. If it only reads aloud, change the
   sentence to say so, and consider removing the microphone and speech strings from `Info.plist`.
