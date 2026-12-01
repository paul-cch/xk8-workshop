import XCTest

final class Garage: XCTestCase {
    let workshop = XCUIApplication(bundleIdentifier: "com.paulcouach.garage")
    func press(_ names: [String], contains: Bool = false) throws {
        let predicate = contains ? "label CONTAINS[c] %@" : "label ==[c] %@"
        let matches = names.map { NSPredicate(format: predicate, $0) }
        let element = workshop.descendants(matching: .any).matching(NSCompoundPredicate(orPredicateWithSubpredicates: matches)).firstMatch
        guard element.waitForExistence(timeout: 60) else {
            print("UI tree:", workshop.debugDescription)
            XCTFail("Missing control: \(names)"); throw NSError(domain:"GarageTrial", code:1)
        }
        element.tap()
    }
    // On a phone the language is the first thing in Settings.
    func language(_ name: String) throws { try press(["Settings", "Réglages"]); try press([name]) }
    func testGarage() throws {
        continueAfterFailure = false
        workshop.launch()
        // A fresh install opens on the notice. Nothing behind it can be pressed until it is answered.
        let understood = workshop.buttons["I understand"]
        XCTAssertTrue(understood.waitForExistence(timeout: 75), "A fresh install shows the first-launch notice")
        XCTAssertTrue(workshop.debugDescription.contains("not connected with or endorsed by Jaguar"))
        understood.tap()
        try language("Français")
        try language("English")
        try press(["Fix it"])
        try press(["Engine oil and filter"], contains: true)
        try press(["Start the job"])
        let done = workshop.descendants(matching:.any).matching(NSPredicate(format:"label == %@", "Step done")).firstMatch
        XCTAssertTrue(done.waitForExistence(timeout:20)); done.tap()
        try press(["Next step"])
        try language("Français")
        workshop.terminate()
        workshop.launch()
        try press(["Reprendre"], contains:true)
        XCTAssertFalse(workshop.buttons["J'ai compris"].exists || understood.exists, "The notice shows once")
        XCTAssertTrue(workshop.staticTexts.containing(NSPredicate(format:"label CONTAINS[c] %@", "Ouverture du remplissage")).firstMatch.exists || workshop.debugDescription.contains("Ouverture du remplissage"))
        try language("English")
        try press(["Previous step"])
        XCTAssertEqual(done.value as? String, "1")
        try press(["Next step"])
        try press(["Share PDF"])
        sleep(2)
        print("Native share sheet:", workshop.debugDescription.prefix(5000))
    }
}
