import SwiftUI
import UIKit
import WebKit
import WidgetKit

/// Native WKWebView wrapper for the QuestOS v2 PWA.
///
/// Features:
/// - Matte obsidian (#08090C) backdrop (zero white flash on cold launch)
/// - Native safe-area aware layout
/// - JS -> Native bridge (`window.webkit.messageHandlers.questOS.postMessage(...)`)
///   supporting haptics, Apple Shortcuts execution, WidgetKit refresh, and App Group cache sync
/// - Pull-to-refresh and automatic fallback when Mac LAN server is unreachable
public struct QuestWebView: UIViewRepresentable {
    public let targetURL: URL
    public let reloadToken: UUID
    public var onConnectionStateChange: ((Bool) -> Void)?

    public init(
        targetURL: URL,
        reloadToken: UUID = UUID(),
        onConnectionStateChange: ((Bool) -> Void)? = nil
    ) {
        self.targetURL = targetURL
        self.reloadToken = reloadToken
        self.onConnectionStateChange = onConnectionStateChange
    }

    public func makeCoordinator() -> Coordinator {
        Coordinator(parent: self)
    }

    public func makeUIView(context: Context) -> WKWebView {
        let contentController = WKUserContentController()
        contentController.add(context.coordinator, name: Coordinator.handlerName)

        // Inject native capability flag so the PWA can opt into iOS haptics & widget sync
        let bridgeScript = WKUserScript(
            source: """
            window.__QUESTOS_NATIVE_IOS__ = true;
            window.questOSNative = {
              haptic: (style) => window.webkit.messageHandlers.questOS.postMessage({ type: 'haptic', style: style || 'light' }),
              runShortcut: (url) => window.webkit.messageHandlers.questOS.postMessage({ type: 'shortcut', url }),
              reloadWidgets: () => window.webkit.messageHandlers.questOS.postMessage({ type: 'reloadWidgets' }),
              syncWidgetSnapshot: (snapshot) => window.webkit.messageHandlers.questOS.postMessage({ type: 'updateWidgetCache', payload: snapshot }),
              setServerUrl: (url) => window.webkit.messageHandlers.questOS.postMessage({ type: 'setServerUrl', url })
            };
            """,
            injectionTime: .atDocumentStart,
            forMainFrameOnly: true
        )
        contentController.addUserScript(bridgeScript)

        let config = WKWebViewConfiguration()
        config.userContentController = contentController
        config.allowsInlineMediaPlayback = true
        config.defaultWebpagePreferences.allowsContentJavaScript = true

        let webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = context.coordinator
        webView.isOpaque = false
        webView.backgroundColor = UIColor(red: 0.031, green: 0.035, blue: 0.047, alpha: 1.0)
        webView.scrollView.backgroundColor = UIColor(red: 0.031, green: 0.035, blue: 0.047, alpha: 1.0)
        webView.scrollView.contentInsetAdjustmentBehavior = .automatic
        webView.allowsBackForwardNavigationGestures = false

        let refreshControl = UIRefreshControl()
        refreshControl.tintColor = UIColor(white: 0.72, alpha: 1.0)
        refreshControl.addTarget(
            context.coordinator,
            action: #selector(Coordinator.handlePullToRefresh(_:)),
            for: .valueChanged
        )
        webView.scrollView.refreshControl = refreshControl

        context.coordinator.webView = webView
        context.coordinator.lastLoadedURL = targetURL
        context.coordinator.lastReloadToken = reloadToken
        webView.load(URLRequest(url: targetURL, cachePolicy: .returnCacheDataElseLoad, timeoutInterval: 10))
        return webView
    }

    public func updateUIView(_ webView: WKWebView, context: Context) {
        context.coordinator.parent = self
        let urlChanged = context.coordinator.lastLoadedURL != targetURL
        let forcedReload = context.coordinator.lastReloadToken != reloadToken
        if urlChanged || forcedReload {
            context.coordinator.lastLoadedURL = targetURL
            context.coordinator.lastReloadToken = reloadToken
            webView.load(URLRequest(url: targetURL, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 10))
        }
    }

    public static func dismantleUIView(_ webView: WKWebView, coordinator: Coordinator) {
        webView.configuration.userContentController.removeScriptMessageHandler(forName: Coordinator.handlerName)
    }

    // MARK: - Coordinator (WKNavigationDelegate + WKScriptMessageHandler)

    public final class Coordinator: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
        public static let handlerName = "questOS"

        var parent: QuestWebView
        weak var webView: WKWebView?
        var lastLoadedURL: URL?
        var lastReloadToken: UUID?

        init(parent: QuestWebView) {
            self.parent = parent
        }

        @objc func handlePullToRefresh(_ sender: UIRefreshControl) {
            webView?.reload()
        }

        // MARK: WKScriptMessageHandler

        public func userContentController(
            _ userContentController: WKUserContentController,
            didReceive message: WKScriptMessage
        ) {
            guard message.name == Self.handlerName,
                  let body = message.body as? [String: Any],
                  let type = body["type"] as? String else { return }

            switch type {
            case "haptic":
                triggerHaptic(style: body["style"] as? String ?? "light")

            case "shortcut":
                if let raw = body["url"] as? String, let url = URL(string: raw) {
                    DispatchQueue.main.async {
                        UIApplication.shared.open(url)
                    }
                }

            case "reloadWidgets":
                WidgetCenter.shared.reloadAllTimelines()

            case "updateWidgetCache":
                if let payload = body["payload"],
                   JSONSerialization.isValidJSONObject(payload),
                   let data = try? JSONSerialization.data(withJSONObject: payload) {
                    WidgetCacheStore.saveRawJSON(data)
                    WidgetCenter.shared.reloadAllTimelines()
                }

            case "setServerUrl":
                if let raw = body["url"] as? String {
                    QuestOSConfig.saveServerBaseURL(raw)
                    WidgetCenter.shared.reloadAllTimelines()
                }

            default:
                break
            }
        }

        private func triggerHaptic(style: String) {
            DispatchQueue.main.async {
                switch style.lowercased() {
                case "medium":
                    UIImpactFeedbackGenerator(style: .medium).impactOccurred()
                case "heavy":
                    UIImpactFeedbackGenerator(style: .heavy).impactOccurred()
                case "selection":
                    UISelectionFeedbackGenerator().selectionChanged()
                case "success":
                    UINotificationFeedbackGenerator().notificationOccurred(.success)
                case "warning":
                    UINotificationFeedbackGenerator().notificationOccurred(.warning)
                case "error":
                    UINotificationFeedbackGenerator().notificationOccurred(.error)
                default:
                    UIImpactFeedbackGenerator(style: .light).impactOccurred()
                }
            }
        }

        // MARK: WKNavigationDelegate

        public func webView(
            _ webView: WKWebView,
            decidePolicyFor navigationAction: WKNavigationAction,
            decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
        ) {
            guard let url = navigationAction.request.url else {
                decisionHandler(.allow)
                return
            }

            // Route shortcuts://, tel:, mailto:, or external non-QuestOS URLs to iOS
            if let scheme = url.scheme?.lowercased(), scheme != "http" && scheme != "https" && scheme != "about" {
                UIApplication.shared.open(url)
                decisionHandler(.cancel)
                return
            }

            decisionHandler(.allow)
        }

        public func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            webView.scrollView.refreshControl?.endRefreshing()
            parent.onConnectionStateChange?(true)
        }

        public func webView(
            _ webView: WKWebView,
            didFailProvisionalNavigation navigation: WKNavigation!,
            withError error: Error
        ) {
            webView.scrollView.refreshControl?.endRefreshing()
            parent.onConnectionStateChange?(false)
        }
    }
}
