import SwiftUI
import WidgetKit

// MARK: - Deep-Link Router (`questos://`)

final class QuestRouter: ObservableObject {
    @Published var currentURL: URL
    @Published var reloadToken = UUID()
    @Published var isConnected = true
    @Published var showServerSheet = false

    init() {
        self.currentURL = QuestOSConfig.serverBaseURL
    }

    func reloadBaseURL() {
        currentURL = QuestOSConfig.serverBaseURL
        reloadToken = UUID()
    }

    func loadFallbackPWA() {
        currentURL = QuestOSConfig.fallbackPWAURL
        reloadToken = UUID()
    }

    /// Handles custom URL scheme deep links:
    /// - `questos://capture?text=<encoded>`
    /// - `questos://focus?minutes=25`
    /// - `questos://tab/<today|focus|journal|arcs|system>`
    /// - `questos://context?mode=<normal|exam_crunch|travel|recovery>`
    func handleIncomingURL(_ url: URL) {
        guard url.scheme?.lowercased() == "questos" else { return }

        let host = (url.host ?? "").lowercased()
        let components = URLComponents(url: url, resolvingAgainstBaseURL: false)
        let queryItems = components?.queryItems ?? []
        var targetComponents = URLComponents(url: QuestOSConfig.serverBaseURL, resolvingAgainstBaseURL: false)

        switch host {
        case "capture":
            if let text = queryItems.first(where: { $0.name == "text" || $0.name == "capture" })?.value {
                targetComponents?.queryItems = [URLQueryItem(name: "capture", value: text)]
            }

        case "focus":
            targetComponents?.fragment = "focus"
            if let mins = queryItems.first(where: { $0.name == "minutes" })?.value {
                targetComponents?.queryItems = [URLQueryItem(name: "focusMinutes", value: mins)]
            }

        case "tab":
            let tab = url.path.trimmingCharacters(in: CharacterSet(charactersIn: "/")).lowercased()
            if !tab.isEmpty {
                targetComponents?.fragment = tab
            }

        case "context":
            if let mode = queryItems.first(where: { $0.name == "mode" })?.value {
                targetComponents?.queryItems = [URLQueryItem(name: "contextMode", value: mode)]
            }

        default:
            break
        }

        if let resolved = targetComponents?.url {
            currentURL = resolved
            reloadToken = UUID()
        }
    }
}

// MARK: - App Entrypoint

@main
struct QuestOSApp: App {
    @Environment(\.scenePhase) private var scenePhase
    @StateObject private var router = QuestRouter()

    var body: some Scene {
        WindowGroup {
            QuestRootView(router: router)
                .preferredColorScheme(.dark)
                .onOpenURL { url in
                    router.handleIncomingURL(url)
                }
                .onChange(of: scenePhase) { _, phase in
                    if phase == .background {
                        WidgetCenter.shared.reloadAllTimelines()
                    }
                }
        }
    }
}

// MARK: - Root Container View

private struct QuestRootView: View {
    @ObservedObject var router: QuestRouter
    @State private var lanInput: String = QuestOSConfig.serverBaseURL.absoluteString
    @State private var fallbackInput: String = QuestOSConfig.fallbackPWAURL.absoluteString

    var body: some View {
        ZStack(alignment: .top) {
            QuestPalette.obsidian
                .ignoresSafeArea()

            QuestWebView(
                targetURL: router.currentURL,
                reloadToken: router.reloadToken,
                onConnectionStateChange: { connected in
                    DispatchQueue.main.async {
                        router.isConnected = connected
                    }
                }
            )
            .ignoresSafeArea(.container, edges: .bottom)

            if !router.isConnected {
                offlineBanner
                    .padding(.horizontal, 14)
                    .padding(.top, 8)
            }
        }
        .sheet(isPresented: $router.showServerSheet) {
            serverSettingsSheet
        }
    }

    private var offlineBanner: some View {
        HStack(spacing: 10) {
            Text("LAN OFFLINE")
                .font(.system(size: 10, weight: .bold, design: .monospaced))
                .foregroundColor(QuestPalette.commitments)

            Spacer()

            Button("RETRY") {
                router.reloadBaseURL()
            }
            .font(.system(size: 10, weight: .bold, design: .monospaced))
            .foregroundColor(QuestPalette.textPrimary)

            Button("FALLBACK") {
                router.loadFallbackPWA()
            }
            .font(.system(size: 10, weight: .bold, design: .monospaced))
            .foregroundColor(QuestPalette.textSecondary)

            Button("SERVER") {
                lanInput = QuestOSConfig.serverBaseURL.absoluteString
                fallbackInput = QuestOSConfig.fallbackPWAURL.absoluteString
                router.showServerSheet = true
            }
            .font(.system(size: 10, weight: .bold, design: .monospaced))
            .foregroundColor(QuestPalette.academics)
        }
        .padding(.horizontal, 12)
        .padding(.vertical, 9)
        .background(QuestPalette.surface)
        .overlay(
            RoundedRectangle(cornerRadius: 6)
                .stroke(QuestPalette.ruleStrong, lineWidth: 1)
        )
        .cornerRadius(6)
    }

    private var serverSettingsSheet: some View {
        NavigationStack {
            Form {
                Section("Mac LAN Bridge URL") {
                    TextField("http://192.168.1.42:8765", text: $lanInput)
                        .keyboardType(.URL)
                        .autocorrectionDisabled()
                        .textInputAutocapitalization(.never)
                        .font(.system(size: 13, design: .monospaced))
                }
                Section("Campus Offline Fallback URL (Optional GitHub Pages)") {
                    TextField("https://<user>.github.io/quest-os/", text: $fallbackInput)
                        .keyboardType(.URL)
                        .autocorrectionDisabled()
                        .textInputAutocapitalization(.never)
                        .font(.system(size: 13, design: .monospaced))
                }
            }
            .navigationTitle("QuestOS Bridge")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { router.showServerSheet = false }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Save") {
                        QuestOSConfig.saveServerBaseURL(lanInput)
                        QuestOSConfig.saveFallbackPWAURL(fallbackInput)
                        WidgetCenter.shared.reloadAllTimelines()
                        router.reloadBaseURL()
                        router.showServerSheet = false
                    }
                }
            }
        }
        .preferredColorScheme(.dark)
    }
}
