import XCTest

// The App Store screenshots, taken from the installed app with real taps. It is not a check, and it is skipped unless
// it is told where to put the pictures. On a fresh install, with the simulator's own language left in English:
//   TEST_RUNNER_STORE_SHOTS=/tmp/store-shots TEST_RUNNER_STORE_LANG=fr xcodebuild test ... -only-testing:GarageTests/StoreShots
// Each PNG is the simulator's full size: 1206 x 2622 on an iPhone 17 Pro, 1320 x 2868 on an iPhone 17 Pro Max.
// docs/app-store/screenshots.md has the whole run, with the clean status bar.
final class StoreShots: XCTestCase {
    let workshop = XCUIApplication(bundleIdentifier: "com.paulcouach.garage")
    var folder = ""
    var french = false

    // The French of every label pressed below. A label that changes in i18n/fr changes here.
    let inFrench = [
        "Got it": "Compris", "Your car. Change it": "Votre voiture. La changer", "Use this": "Utiliser cette",
        "Run it": "En marche", "Cut the engine open": "Ouvrir le moteur en coupe", "The car": "La voiture",
        "Panel height": "Hauteur du panneau", "peek": "aperçu", "Take it apart": "La démonter",
        "What's wrong": "Pannes", "Settings": "Réglages", "Dark": "Sombre", "Auto": "Auto", "Close": "Fermer",
        "Upkeep": "Entretien", "Current mileage": "Kilométrage actuel", "Fix it": "Réparer",
        "Engine oil and filter": "Huile moteur et filtre", "Start the job": "Commencer l'intervention", "Next step": "Étape suivante",
    ]
    func say(_ label: String) -> String { french ? inFrench[label]! : label }
    func find(_ label: String, contains: Bool = false) -> XCUIElement {
        workshop.descendants(matching: .any).matching(NSPredicate(format: contains ? "label CONTAINS[c] %@" : "label ==[c] %@", say(label))).firstMatch
    }
    func press(_ label: String, contains: Bool = false) throws {
        let element = find(label, contains: contains)
        guard element.waitForExistence(timeout: 30) else {
            try? workshop.debugDescription.write(toFile: "\(folder)/missing.txt", atomically: true, encoding: .utf8)
            XCTFail("Missing control: \(say(label)). The screen is described in missing.txt")
            throw NSError(domain: "StoreShots", code: 1)
        }
        element.tap()
    }
    func shot(_ name: String) throws {
        sleep(4) // the camera settles and the panel finishes sliding
        try XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: "\(folder)/\(french ? "fr" : "en")-\(name).png"))
    }
    func appearance(_ name: String) throws {
        try press("Settings"); try press(name); try press("Close")
    }

    func testStoreShots() throws {
        let env = ProcessInfo.processInfo.environment
        guard let out = env["STORE_SHOTS"] else { throw XCTSkip("Set TEST_RUNNER_STORE_SHOTS to a folder to take the screenshots.") }
        folder = out
        french = env["STORE_LANG"] == "fr"
        try FileManager.default.createDirectory(atPath: folder, withIntermediateDirectories: true)
        continueAfterFailure = false
        XCUIDevice.shared.orientation = .portrait
        workshop.launch()
        let language = workshop.descendants(matching: .any).matching(NSPredicate(format: "label == %@", french ? "Français" : "English")).firstMatch
        XCTAssertTrue(language.waitForExistence(timeout: 75))
        for word in ["I understand", "J'ai compris"] {
            let ok = workshop.buttons[word]
            if ok.exists { ok.tap() }
        }
        language.tap()
        sleep(2)
        for word in ["Got it", "Compris"] { // the hint was drawn before the language changed
            let ok = workshop.buttons[word]
            if ok.exists { ok.tap() }
        }
        // A real car in the top bar: the one the chooser opens on.
        try press("Your car. Change it"); try press("Use this", contains: true)

        // 1. The first screen.
        try shot("1-home")

        // 3. The engine running, cut open. Taken before a part is chosen, so nothing else is on the picture.
        try press("Run it"); try press("Cut the engine open")
        try shot("3-engine")
        try press("Cut the engine open"); try press("The car")

        // 2. The car pulled apart, with a part chosen. The panel is raised to reach the slider.
        if find("peek", contains: true).exists { try press("Panel height", contains: true) }
        sleep(2)
        let apart = workshop.sliders[say("Take it apart")]
        XCTAssertTrue(apart.waitForExistence(timeout: 10))
        apart.coordinate(withNormalizedOffset: CGVector(dx: 0.04, dy: 0.5)).press(forDuration: 0.2, thenDragTo: apart.coordinate(withNormalizedOffset: CGVector(dx: 0.7, dy: 0.5)))
        sleep(2)
        workshop.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.3)).tap()
        try shot("2-apart")

        // 5. A fault code that has a linked fault, causes and jobs.
        try press("What's wrong")
        workshop.searchFields.firstMatch.tap(); workshop.typeText("P0171")
        let code = workshop.buttons.matching(NSPredicate(format: "label CONTAINS[c] %@", "P0171")).firstMatch
        XCTAssertTrue(code.waitForExistence(timeout: 15)); code.tap()
        try shot("5-fault-code")

        // 6. The service plan for a mileage, in dark.
        try appearance("Dark")
        try press("Upkeep")
        let miles = workshop.textFields[say("Current mileage")]
        XCTAssertTrue(miles.waitForExistence(timeout: 15)); miles.tap(); workshop.typeText("84000")
        let done = workshop.toolbars.buttons["Done"] // the keyboard's own bar, in the simulator's language
        if done.waitForExistence(timeout: 5) { done.tap() }
        try shot("6-service-plan")
        try appearance("Auto")

        // 4. A job step: the part lit on the car, then its torque. Last, because an open job leaves a banner on every other screen.
        try press("Fix it"); try press("Engine oil and filter", contains: true)
        try press("Start the job")
        for _ in 1...5 { try press("Next step"); sleep(1) }
        try shot("4-job-step")
        let panel = workshop.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.72))
        panel.press(forDuration: 0.1, thenDragTo: workshop.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.6))) // raises the panel to the figure
        try shot("4b-job-torque")
    }
}
