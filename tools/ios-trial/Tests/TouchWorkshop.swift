import XCTest

final class TouchWorkshop: XCTestCase {
    let workshop = XCUIApplication(bundleIdentifier: "com.paulcouach.garage")
    func button(_ label: String) -> XCUIElement {
        workshop.buttons.matching(NSPredicate(format: "label == %@",label)).firstMatch
    }
    func labelled(_ label: String) -> XCUIElement {
        workshop.descendants(matching:.any).matching(NSPredicate(format:"label == %@",label)).firstMatch
    }
    func testTouchWorkshop() throws {
        continueAfterFailure = false
        XCUIDevice.shared.orientation = .portrait
        defer { XCUIDevice.shared.orientation = .portrait }
        workshop.launch()
        // A modal hides the settings button from accessibility on a fresh install.
        let start = workshop.buttons.matching(NSPredicate(format: "label IN %@", ["Settings", "Réglages", "I understand", "J'ai compris"])).firstMatch
        XCTAssertTrue(start.waitForExistence(timeout:75))
        let french = labelled("Français") // on a phone the language is the first thing in Settings
        // On a fresh install the notice is in the way. Garage.swift checks it; here it is only answered.
        for word in ["I understand", "J'ai compris"] where button(word).exists { button(word).tap() }
        let gear = workshop.buttons.matching(NSPredicate(format: "label IN %@", ["Settings", "Réglages"])).firstMatch
        XCTAssertTrue(gear.waitForExistence(timeout:15))
        if button("Réglages").waitForExistence(timeout:4) { button("Réglages").tap(); XCTAssertTrue(labelled("English").waitForExistence(timeout:10)); labelled("English").tap() }
        XCTAssertTrue(button("Settings").waitForExistence(timeout:15))
        for element in [button("Settings"), button("Search everything")] {
            XCTAssertGreaterThanOrEqual(element.frame.width,48)
            XCTAssertGreaterThanOrEqual(element.frame.height,48)
        }
        button("Settings").tap()
        XCTAssertTrue(french.waitForExistence(timeout:10)); french.tap()
        let fix = button("Réparer"); XCTAssertTrue(fix.waitForExistence(timeout:15)); fix.tap()
        let grip=workshop.buttons.matching(NSPredicate(format:"label BEGINSWITH %@", "Hauteur du panneau")).firstMatch
        XCTAssertTrue(grip.waitForExistence(timeout:15))
        let settings=button("Réglages")
        XCTAssertLessThan(grip.frame.minY-settings.frame.maxY,16)
        let settingsTop=settings.frame.minY
        let search=button("Tout rechercher");search.tap()
        let close=button("Fermer");XCTAssertTrue(close.waitForExistence(timeout:15))
        XCTAssertGreaterThanOrEqual(close.frame.minY,settingsTop-4)
        workshop.typeText("P0340")
        let hit=workshop.descendants(matching:.any).matching(NSPredicate(format:"label CONTAINS[c] %@ AND label CONTAINS[c] %@", "P0340", "code")).firstMatch
        XCTAssertTrue(hit.waitForExistence(timeout:12),workshop.debugDescription.suffix(8000).description)
        close.tap()
        settings.tap()
        let privacy=button("Confidentialité");XCTAssertTrue(privacy.waitForExistence(timeout:10));privacy.tap()
        XCTAssertTrue(labelled("Ce qui reste sur votre appareil").waitForExistence(timeout:10))
        close.tap()
        XCUIDevice.shared.orientation = .landscapeLeft
        let upkeep=button("Entretien");XCTAssertTrue(upkeep.waitForExistence(timeout:12))
        XCTAssertGreaterThanOrEqual(upkeep.frame.minX,workshop.frame.width/2-30)
        XCTAssertGreaterThanOrEqual(upkeep.frame.minY,workshop.frame.height/2)
        XCTAssertGreaterThanOrEqual(upkeep.frame.height,48)
        XCTAssertLessThanOrEqual(button("Réglages").frame.maxX,workshop.frame.width)
        upkeep.tap()
        XCUIDevice.shared.orientation = .portrait
        button("Réglages").tap()
        XCTAssertTrue(labelled("English").waitForExistence(timeout:10)); labelled("English").tap()
        button("The car").tap()
        let next=button("Fix it");XCTAssertTrue(next.exists)
        button("Your car. Change it").tap()
        let classic = workshop.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Royal Enfield Classic 500")).firstMatch
        XCTAssertTrue(classic.waitForExistence(timeout: 10))
        classic.tap()
        let run = button("Run it")
        XCTAssertTrue(run.waitForExistence(timeout: 60))
        run.tap()
        let startEngine = button("Start")
        XCTAssertTrue(startEngine.waitForExistence(timeout: 10))
        startEngine.tap()
        XCTAssertTrue(button("Stop").waitForExistence(timeout: 10))
        button("Stop").tap()
        button("The bike").tap()
        classic.tap()
        let jaguar = workshop.buttons.matching(NSPredicate(format: "label CONTAINS %@", "XK8/XKR")).firstMatch
        XCTAssertTrue(jaguar.waitForExistence(timeout: 10))
        jaguar.tap()
        XCTAssertTrue(next.waitForExistence(timeout: 60))
    }
}
