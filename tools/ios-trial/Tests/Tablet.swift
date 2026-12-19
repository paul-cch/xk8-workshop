import XCTest
import UIKit

// Run on a fresh English iPad simulator. Check the installed app, including
// the size iPadOS actually gives the web view and the native share popover.
final class Tablet: XCTestCase {
    func testWorkshop() throws {
        try XCTSkipUnless(UIDevice.current.userInterfaceIdiom == .pad)
        let app = XCUIApplication(bundleIdentifier: "com.paulcouach.garage")
        continueAfterFailure = false
        XCUIDevice.shared.orientation = .portrait
        defer { XCUIDevice.shared.orientation = .portrait }
        app.launch()

        func button(_ name: String) -> XCUIElement {
            app.buttons.matching(NSPredicate(format: "label == %@", name)).firstMatch
        }
        func tap(_ name: String) {
            let item = button(name)
            XCTAssertTrue(item.waitForExistence(timeout: 30), name)
            item.tap()
        }
        let notice = button("I understand")
        XCTAssertTrue(notice.waitForExistence(timeout: 90))
        notice.tap()
        tap("Fix it")
        let oil = app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] 'Engine oil and filter'")).firstMatch
        XCTAssertTrue(oil.waitForExistence(timeout: 20))
        oil.tap()
        tap("Start the job")
        tap("Next step")
        for orientation in [UIDeviceOrientation.portrait, .landscapeLeft, .portrait] {
            XCUIDevice.shared.orientation = orientation
            let next = button("Next step")
            XCTAssertTrue(next.waitForExistence(timeout: 15))
            let screen = app.frame
            XCTAssertGreaterThan(min(screen.width, screen.height), 690)
            XCTAssertEqual(screen.height > screen.width, orientation == .portrait)
            XCTAssertGreaterThanOrEqual(app.webViews.firstMatch.frame.width, screen.width - 4)
            XCTAssertTrue(next.isHittable)
            XCTAssertGreaterThanOrEqual(next.frame.height, 44)
            XCTAssertTrue(button("Previous step").isHittable)
            let shot = XCTAttachment(screenshot: app.screenshot())
            shot.lifetime = .keepAlways
            add(shot)
        }
        tap("Share PDF")
        XCTAssertTrue(app.otherElements["ActivityListView"].waitForExistence(timeout: 10) ||
                      app.buttons["Copy"].exists || app.buttons["Save to Files"].exists)
    }
}
