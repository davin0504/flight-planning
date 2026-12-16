// Flight Planning for macOS: a native window around the Flight Planning page.
// The page and its libraries are packed inside the app (Contents/Resources/web),
// so it runs without Claude. Data is saved to
// ~/Library/Application Support/Flight Planning/data.json on this Mac.
import Cocoa
import WebKit

final class AppDelegate: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKUIDelegate, WKNavigationDelegate {
    var window: NSWindow!
    var web: WKWebView!

    let dataURL: URL = {
        let dir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("Flight Planning", isDirectory: true)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir.appendingPathComponent("data.json")
    }()

    func applicationDidFinishLaunching(_ notification: Notification) {
        buildMenu()

        // Load saved data; only a valid JSON object is passed to the page.
        var json = "{}"
        if let d = try? Data(contentsOf: dataURL),
           (try? JSONSerialization.jsonObject(with: d)) is [String: Any],
           let s = String(data: d, encoding: .utf8) {
            json = s
        }

        let uc = WKUserContentController()
        uc.addUserScript(WKUserScript(source: "window.__nativeStore = \(json);",
                                      injectionTime: .atDocumentStart, forMainFrameOnly: true))
        for name in ["store", "save", "copy"] { uc.add(self, name: name) }
        let cfg = WKWebViewConfiguration()
        cfg.userContentController = uc

        web = WKWebView(frame: .zero, configuration: cfg)
        web.uiDelegate = self
        web.navigationDelegate = self

        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1180, height: 860),
                          styleMask: [.titled, .closable, .miniaturizable, .resizable],
                          backing: .buffered, defer: false)
        window.title = "Flight Planning"
        window.minSize = NSSize(width: 420, height: 600)
        window.contentView = web
        window.center()
        window.setFrameAutosaveName("FlightPlanningMain")
        window.makeKeyAndOrderFront(nil)

        let webDir = Bundle.main.resourceURL!.appendingPathComponent("web", isDirectory: true)
        web.loadFileURL(webDir.appendingPathComponent("index.html"), allowingReadAccessTo: webDir)
        NSApp.activate(ignoringOtherApps: true)
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    // Messages from the page
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        switch message.name {
        case "store":
            guard let s = message.body as? String, let d = s.data(using: .utf8),
                  (try? JSONSerialization.jsonObject(with: d)) is [String: Any] else { return }
            do { try d.write(to: dataURL, options: .atomic) }
            catch { showAlert("Could not save your data: \(error.localizedDescription)") }
        case "save":
            guard let b = message.body as? [String: Any],
                  let name = b["filename"] as? String,
                  let b64 = b["b64"] as? String,
                  let d = Data(base64Encoded: b64) else { return }
            let panel = NSSavePanel()
            panel.nameFieldStringValue = (name as NSString).lastPathComponent
            panel.directoryURL = FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask).first
            panel.beginSheetModal(for: window) { result in
                guard result == .OK, let url = panel.url else { return }
                do { try d.write(to: url, options: .atomic) }
                catch { self.showAlert("Could not save the file: \(error.localizedDescription)") }
            }
        case "copy":
            guard let s = message.body as? String else { return }
            NSPasteboard.general.clearContents()
            NSPasteboard.general.setString(s, forType: .string)
        default:
            break
        }
    }

    // File picker for "Upload bookings"
    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        let panel = NSOpenPanel()
        panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        panel.canChooseDirectories = false
        panel.beginSheetModal(for: window) { result in
            completionHandler(result == .OK ? panel.urls : nil)
        }
    }

    // Links to websites open in the default browser
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if action.navigationType == .linkActivated, let url = action.request.url,
           url.scheme == "https" || url.scheme == "http" {
            NSWorkspace.shared.open(url)
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }

    func showAlert(_ text: String) {
        let a = NSAlert()
        a.messageText = "Flight Planning"
        a.informativeText = text
        a.runModal()
    }

    @objc func reloadPage(_ sender: Any?) { web.reload() }

    func buildMenu() {
        let main = NSMenu()

        let appItem = NSMenuItem()
        let appMenu = NSMenu()
        appMenu.addItem(withTitle: "About Flight Planning", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: "Hide Flight Planning", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        appMenu.addItem(withTitle: "Quit Flight Planning", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        appItem.submenu = appMenu
        main.addItem(appItem)

        let editItem = NSMenuItem()
        let edit = NSMenu(title: "Edit")
        edit.addItem(withTitle: "Undo", action: Selector(("undo:")), keyEquivalent: "z")
        edit.addItem(withTitle: "Redo", action: Selector(("redo:")), keyEquivalent: "Z")
        edit.addItem(.separator())
        edit.addItem(withTitle: "Cut", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        edit.addItem(withTitle: "Copy", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        edit.addItem(withTitle: "Paste", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        edit.addItem(withTitle: "Select All", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        editItem.submenu = edit
        main.addItem(editItem)

        let viewItem = NSMenuItem()
        let view = NSMenu(title: "View")
        let reload = NSMenuItem(title: "Reload", action: #selector(reloadPage(_:)), keyEquivalent: "r")
        reload.target = self
        view.addItem(reload)
        viewItem.submenu = view
        main.addItem(viewItem)

        let winItem = NSMenuItem()
        let win = NSMenu(title: "Window")
        win.addItem(withTitle: "Minimize", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
        win.addItem(withTitle: "Close", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
        winItem.submenu = win
        main.addItem(winItem)

        NSApp.mainMenu = main
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
