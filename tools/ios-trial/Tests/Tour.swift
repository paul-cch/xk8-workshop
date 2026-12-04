import XCTest

// A walk through every main screen of the installed app, with a picture and the screen's words at each stop. It is not
// a check: it is for looking at the phone layout before and after a change. Skipped unless it is told where to write.
// On a fresh install, with the simulator's own language left in English:
//   TEST_RUNNER_TOUR=/tmp/tour xcodebuild test ... -only-testing:GarageTests/Tour
// A control it cannot find is written to `missing.txt` and the walk carries on.
final class Tour: XCTestCase {
    let workshop = XCUIApplication(bundleIdentifier: "com.paulcouach.garage")
    var folder = ""
    var count = 0

    func find(_ label: String, contains: Bool = false) -> XCUIElement {
        workshop.descendants(matching: .any).matching(NSPredicate(format: contains ? "label CONTAINS[c] %@" : "label ==[c] %@", label)).firstMatch
    }
    @discardableResult func press(_ label: String, contains: Bool = false, wait: TimeInterval = 8) -> Bool {
        let element = find(label, contains: contains)
        guard element.waitForExistence(timeout: wait), element.isHittable else {
            let line = "after stop \(count): \(label)\n"
            let path = "\(folder)/missing.txt"
            try? ((try? String(contentsOfFile: path, encoding: .utf8)) ?? "").appending(line).write(toFile: path, atomically: true, encoding: .utf8)
            return false
        }
        element.tap()
        return true
    }
    func stop(_ name: String) {
        sleep(3) // the camera settles and the panel finishes sliding
        count += 1
        let stem = "\(folder)/\(String(format: "%02d", count))-\(name)"
        try? XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: "\(stem).png"))
        try? workshop.debugDescription.write(toFile: "\(stem).txt", atomically: true, encoding: .utf8)
    }
    func drag(from: CGFloat, to: CGFloat) {
        workshop.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: from)).press(forDuration: 0.05, thenDragTo: workshop.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: to)))
    }
    func raise() { press("Panel height", contains: true, wait: 3) }

    func testTour() throws {
        guard let out = ProcessInfo.processInfo.environment["TOUR"] else { throw XCTSkip("Set TEST_RUNNER_TOUR to a folder to take the tour.") }
        folder = out
        try FileManager.default.createDirectory(atPath: folder, withIntermediateDirectories: true)
        XCUIDevice.shared.orientation = .portrait
        workshop.launch()
        _ = find("I understand").waitForExistence(timeout: 75)
        stop("notice")
        press("I understand")
        stop("first-screen")
        press("Got it", wait: 3)
        stop("first-screen-no-hint")
        press("Settings"); stop("settings"); press("Close")
        press("Your car. Change it"); stop("car-chooser")
        press("Use this", contains: true)
        stop("home")
        press("Camera views", wait: 3); stop("views-open")
        press("Close the camera views", wait: 3)
        workshop.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.42)).tap()
        stop("part")
        raise(); stop("part-raised")
        drag(from: 0.75, to: 0.35); stop("part-scrolled")
        drag(from: 0.75, to: 0.2); drag(from: 0.75, to: 0.2); stop("part-end")
        press("Search everything"); stop("search")
        if workshop.searchFields.firstMatch.waitForExistence(timeout: 5) || workshop.textFields.firstMatch.exists { workshop.typeText("oil") }
        stop("search-oil")
        press("Close", wait: 3)
        drag(from: 0.3, to: 0.8); drag(from: 0.3, to: 0.8); drag(from: 0.3, to: 0.8); press("All parts", wait: 3) // back up the part page to its way out
        raise(); stop("home-raised")
        raise(); stop("home-raised-again")
        drag(from: 0.75, to: 0.35); stop("home-scrolled")

        press("Run it"); stop("run")
        raise(); stop("run-raised")
        press("Cut the engine open", wait: 3); stop("run-cut") // before the scroll: it is at the top of the panel
        drag(from: 0.75, to: 0.35); stop("run-scrolled")

        press("What's wrong"); stop("wrong")
        drag(from: 0.75, to: 0.35); stop("wrong-scrolled")
        let box = workshop.searchFields.firstMatch
        if box.waitForExistence(timeout: 5) { box.tap(); workshop.typeText("P0171") }
        stop("wrong-typed")
        let code = workshop.buttons.matching(NSPredicate(format: "label CONTAINS[c] %@", "P0171")).firstMatch
        if code.waitForExistence(timeout: 10) { code.tap() }
        stop("code")
        drag(from: 0.75, to: 0.35); stop("code-scrolled")
        drag(from: 0.75, to: 0.35); stop("code-scrolled-more")

        press("Upkeep"); stop("upkeep")
        let miles = workshop.textFields["Current mileage"]
        if miles.waitForExistence(timeout: 10) { miles.tap(); workshop.typeText("84000") }
        let done = workshop.toolbars.buttons["Done"]
        if done.waitForExistence(timeout: 5) { done.tap() }
        stop("upkeep-84000")
        drag(from: 0.75, to: 0.35); stop("upkeep-scrolled")
        drag(from: 0.75, to: 0.35); stop("upkeep-scrolled-more")

        press("Fix it"); stop("fix")
        drag(from: 0.75, to: 0.35); stop("fix-scrolled")
        drag(from: 0.35, to: 0.75) // back to the top of the list, where the job is in reach
        press("Engine oil and filter", contains: true); stop("job")
        drag(from: 0.75, to: 0.35); stop("job-scrolled")
        drag(from: 0.75, to: 0.35); stop("job-scrolled-more")
        press("Start the job"); stop("step")
        press("Next step"); press("Next step"); press("Next step"); press("Next step"); press("Next step"); stop("step-6")
        raise(); stop("step-6-raised")

    }
}
