import Foundation
import SwiftUI

// MARK: - Shared App Group & Server Configuration

public enum QuestOSConfig {
    /// Update this identifier to match the App Group enabled on both
    /// the QuestOSApp target and the QuestOSWidgetExtension target in Xcode.
    public static let appGroupID = "group.com.mohnish.questos"
    public static let serverURLKey = "questos.serverBaseURL"
    public static let fallbackURLKey = "questos.fallbackPWAURL"
    public static let cacheFilename = "questos_widget_cache_v2.json"

    public static let defaultLANURL = "http://192.168.1.42:8765"
    public static let defaultFallbackURL = "http://192.168.1.42:8765"

    public static var sharedDefaults: UserDefaults {
        UserDefaults(suiteName: appGroupID) ?? .standard
    }

    public static var serverBaseURL: URL {
        let raw = sharedDefaults.string(forKey: serverURLKey) ?? defaultLANURL
        return URL(string: raw.trimmingCharacters(in: .whitespacesAndNewlines))
            ?? URL(string: defaultLANURL)!
    }

    public static var fallbackPWAURL: URL {
        let raw = sharedDefaults.string(forKey: fallbackURLKey) ?? defaultFallbackURL
        return URL(string: raw.trimmingCharacters(in: .whitespacesAndNewlines))
            ?? serverBaseURL
    }

    public static func saveServerBaseURL(_ urlString: String) {
        let trimmed = urlString
            .trimmingCharacters(in: .whitespacesAndNewlines)
            .replacingOccurrences(of: "/+$", with: "", options: .regularExpression)
        guard !trimmed.isEmpty else { return }
        sharedDefaults.set(trimmed, forKey: serverURLKey)
    }

    public static func saveFallbackPWAURL(_ urlString: String) {
        let trimmed = urlString
            .trimmingCharacters(in: .whitespacesAndNewlines)
            .replacingOccurrences(of: "/+$", with: "", options: .regularExpression)
        guard !trimmed.isEmpty else { return }
        sharedDefaults.set(trimmed, forKey: fallbackURLKey)
    }
}

// MARK: - Opal x Are.na Monochrome Palette

public enum QuestPalette {
    public static let obsidian = Color(hex: 0x08090C)
    public static let surface = Color(hex: 0x101218)
    public static let surfaceElevated = Color(hex: 0x151821)
    public static let rule = Color(hex: 0x232733)
    public static let ruleStrong = Color(hex: 0x323849)
    public static let hinge = Color(hex: 0x050608)

    public static let textPrimary = Color(hex: 0xF2F3F5)
    public static let textSecondary = Color(hex: 0x9DA3B0)
    public static let textMuted = Color(hex: 0x646B7A)

    // 6 Disciplined Muted Pillar Accents
    public static let vitality = Color(hex: 0x2EB88A)
    public static let academics = Color(hex: 0x7B8CFF)
    public static let commitments = Color(hex: 0xE5A93C)
    public static let philosophy = Color(hex: 0xD6C7A9)
    public static let aiFluency = Color(hex: 0xA58BFF)
    public static let joySocial = Color(hex: 0xE07268)

    // HabitKit Dark OLED 5-level monochrome ramp (0..4)
    public static let heatmapRamp: [Color] = [
        Color(hex: 0x161922),
        Color(hex: 0x2B3140),
        Color(hex: 0x555F75),
        Color(hex: 0x9AA3B5),
        Color(hex: 0xECEFF5),
    ]

    public static func pillarColor(for key: String?) -> Color {
        switch (key ?? "").lowercased() {
        case "vitality": return vitality
        case "academics": return academics
        case "commitments": return commitments
        case "philosophy": return philosophy
        case "ai_fluency": return aiFluency
        case "joy_social": return joySocial
        default: return textSecondary
        }
    }
}

public extension Color {
    init(hex: UInt32, opacity: Double = 1.0) {
        let r = Double((hex >> 16) & 0xFF) / 255.0
        let g = Double((hex >> 8) & 0xFF) / 255.0
        let b = Double(hex & 0xFF) / 255.0
        self.init(.sRGB, red: r, green: g, blue: b, opacity: opacity)
    }
}

// MARK: - /api/widget Codable Models

public enum QuestContextMode: String, Codable, CaseIterable {
    case normal
    case examCrunch = "exam_crunch"
    case travel
    case recovery

    public init(from decoder: Decoder) throws {
        let raw = (try? decoder.singleValueContainer().decode(String.self)) ?? "normal"
        let normalized = raw
            .trimmingCharacters(in: .whitespacesAndNewlines)
            .lowercased()
            .replacingOccurrences(of: "-", with: "_")
            .replacingOccurrences(of: " ", with: "_")
        self = QuestContextMode(rawValue: normalized) ?? .normal
    }

    public var badgeLabel: String {
        switch self {
        case .normal: return "NORMAL"
        case .examCrunch: return "EXAM-CRUNCH"
        case .travel: return "TRAVEL"
        case .recovery: return "RECOVERY"
        }
    }

    public var shortLabel: String {
        switch self {
        case .normal: return "NORM"
        case .examCrunch: return "EXAM"
        case .travel: return "TRVL"
        case .recovery: return "RECV"
        }
    }

    public var accentColor: Color {
        switch self {
        case .normal: return QuestPalette.textSecondary
        case .examCrunch: return QuestPalette.academics
        case .travel: return QuestPalette.commitments
        case .recovery: return QuestPalette.vitality
        }
    }
}

public struct WidgetNextBlock: Codable, Equatable {
    public let title: String
    public let startTime: String?
    public let endTime: String?
    public let durationMin: Int?
    public let anchored: Bool
    public let pillar: String?

    public var windowLabel: String {
        if let start = startTime, !start.isEmpty, let end = endTime, !end.isEmpty {
            return "\(start)-\(end)"
        }
        if let start = startTime, !start.isEmpty {
            return start
        }
        if let mins = durationMin, mins > 0 {
            return "\(mins)M"
        }
        return "NEXT"
    }

    enum CodingKeys: String, CodingKey {
        case title, name, startTime, start, time, endTime, end, durationMin, duration, anchored, pillar
    }

    public init(
        title: String,
        startTime: String?,
        endTime: String?,
        durationMin: Int?,
        anchored: Bool,
        pillar: String?
    ) {
        self.title = title
        self.startTime = startTime
        self.endTime = endTime
        self.durationMin = durationMin
        self.anchored = anchored
        self.pillar = pillar
    }

    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        self.title = (try? c.decode(String.self, forKey: .title))
            ?? (try? c.decode(String.self, forKey: .name))
            ?? "Scheduled Block"
        self.startTime = (try? c.decode(String.self, forKey: .startTime))
            ?? (try? c.decode(String.self, forKey: .start))
            ?? (try? c.decode(String.self, forKey: .time))
        self.endTime = (try? c.decode(String.self, forKey: .endTime))
            ?? (try? c.decode(String.self, forKey: .end))
        self.durationMin = (try? c.decode(Int.self, forKey: .durationMin))
            ?? (try? c.decode(Int.self, forKey: .duration))
        self.anchored = (try? c.decode(Bool.self, forKey: .anchored)) ?? false
        self.pillar = try? c.decode(String.self, forKey: .pillar)
    }

    public func encode(to encoder: Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(title, forKey: .title)
        try c.encodeIfPresent(startTime, forKey: .startTime)
        try c.encodeIfPresent(endTime, forKey: .endTime)
        try c.encodeIfPresent(durationMin, forKey: .durationMin)
        try c.encode(anchored, forKey: .anchored)
        try c.encodeIfPresent(pillar, forKey: .pillar)
    }
}

public struct WidgetReminder: Codable, Equatable, Identifiable {
    public var id: String { "\(date ?? "")-\(title)" }
    public let title: String
    public let date: String?
    public let startTime: String?
    public let daysUntil: Int

    public var dayBadge: String {
        if daysUntil <= 0 { return "TODAY" }
        return "\(daysUntil)D"
    }

    enum CodingKeys: String, CodingKey {
        case title, label, date, startTime, time, daysUntil
    }

    public init(title: String, date: String?, startTime: String?, daysUntil: Int) {
        self.title = title
        self.date = date
        self.startTime = startTime
        self.daysUntil = max(0, daysUntil)
    }

    public init(from decoder: Decoder) throws {
        if let single = try? decoder.singleValueContainer().decode(String.self) {
            self.title = single
            self.date = nil
            self.startTime = nil
            self.daysUntil = 0
            return
        }
        let c = try decoder.container(keyedBy: CodingKeys.self)
        self.title = (try? c.decode(String.self, forKey: .title))
            ?? (try? c.decode(String.self, forKey: .label))
            ?? "Upcoming Reminder"
        self.date = try? c.decode(String.self, forKey: .date)
        self.startTime = (try? c.decode(String.self, forKey: .startTime))
            ?? (try? c.decode(String.self, forKey: .time))
        self.daysUntil = max(0, (try? c.decode(Int.self, forKey: .daysUntil)) ?? 0)
    }

    public func encode(to encoder: Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(title, forKey: .title)
        try c.encodeIfPresent(date, forKey: .date)
        try c.encodeIfPresent(startTime, forKey: .startTime)
        try c.encode(daysUntil, forKey: .daysUntil)
    }
}

public struct WidgetSunset: Codable, Equatable, Identifiable {
    public var id: String { code }
    public let code: String
    public let title: String
    public let daysRemaining: Int

    enum CodingKeys: String, CodingKey {
        case code, title, label, name, daysRemaining, daysLeft, days
    }

    public init(code: String, title: String, daysRemaining: Int) {
        self.code = code
        self.title = title
        self.daysRemaining = max(0, daysRemaining)
    }

    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        let title = (try? c.decode(String.self, forKey: .title))
            ?? (try? c.decode(String.self, forKey: .label))
            ?? (try? c.decode(String.self, forKey: .name))
            ?? "ARC"
        self.title = title
        if let explicit = try? c.decode(String.self, forKey: .code), !explicit.isEmpty {
            self.code = String(explicit.uppercased().prefix(7))
        } else {
            let up = title.uppercased()
            if up.contains("PL") && up.contains("CAP") {
                self.code = "PL CAP"
            } else if up.contains("PROF") {
                self.code = "PROF"
            } else if up.contains("BSP") {
                self.code = "BSP"
            } else {
                self.code = String(up.prefix(6))
            }
        }
        let d = (try? c.decode(Int.self, forKey: .daysRemaining))
            ?? (try? c.decode(Int.self, forKey: .daysLeft))
            ?? (try? c.decode(Int.self, forKey: .days))
            ?? 0
        self.daysRemaining = max(0, d)
    }

    public func encode(to encoder: Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(code, forKey: .code)
        try c.encode(title, forKey: .title)
        try c.encode(daysRemaining, forKey: .daysRemaining)
    }
}

public struct WidgetHeatmapDay: Codable, Equatable {
    public let level: Int

    enum CodingKeys: String, CodingKey {
        case level, intensity, value, score
    }

    public init(level: Int) {
        self.level = min(4, max(0, level))
    }

    public init(from decoder: Decoder) throws {
        if let n = try? decoder.singleValueContainer().decode(Int.self) {
            self.level = n > 4 ? min(4, max(0, Int(round(Double(n) / 25.0)))) : min(4, max(0, n))
            return
        }
        let c = try decoder.container(keyedBy: CodingKeys.self)
        if let lvl = try? c.decode(Int.self, forKey: .level) {
            self.level = min(4, max(0, lvl))
        } else if let intensity = try? c.decode(Int.self, forKey: .intensity) {
            self.level = min(4, max(0, intensity))
        } else if let val = try? c.decode(Int.self, forKey: .value) {
            self.level = min(4, max(0, val))
        } else if let score = try? c.decode(Double.self, forKey: .score) {
            self.level = min(4, max(0, Int(round(score / 25.0))))
        } else {
            self.level = 0
        }
    }

    public func encode(to encoder: Encoder) throws {
        var container = encoder.singleValueContainer()
        try container.encode(level)
    }
}

public struct WidgetDailyPrompt: Codable, Equatable {
    public let text: String
    public let author: String

    enum CodingKeys: String, CodingKey {
        case text, quote, prompt, author, source
    }

    public init(text: String, author: String) {
        self.text = text
        self.author = author
    }

    public init(from decoder: Decoder) throws {
        if let plain = try? decoder.singleValueContainer().decode(String.self) {
            self.text = plain
            self.author = "QuestOS"
            return
        }
        let c = try decoder.container(keyedBy: CodingKeys.self)
        self.text = (try? c.decode(String.self, forKey: .text))
            ?? (try? c.decode(String.self, forKey: .quote))
            ?? (try? c.decode(String.self, forKey: .prompt))
            ?? "Focus on what is in your control."
        self.author = (try? c.decode(String.self, forKey: .author))
            ?? (try? c.decode(String.self, forKey: .source))
            ?? "Stoic Note"
    }

    public func encode(to encoder: Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(text, forKey: .text)
        try c.encode(author, forKey: .author)
    }
}

public struct WidgetSnapshot: Codable, Equatable {
    public let date: String
    public let contextMode: QuestContextMode
    public let momentumScore: Int
    public let nextBlock: WidgetNextBlock?
    public let activeReminders: [WidgetReminder]
    public let sunsets: [WidgetSunset]
    public let heatmap7d: [WidgetHeatmapDay]
    public let dailyPrompt: WidgetDailyPrompt

    enum CodingKeys: String, CodingKey {
        case date, contextMode, momentumScore, nextBlock, activeReminders, sunsets, heatmap7d, dailyPrompt
    }

    public init(
        date: String,
        contextMode: QuestContextMode,
        momentumScore: Int,
        nextBlock: WidgetNextBlock?,
        activeReminders: [WidgetReminder],
        sunsets: [WidgetSunset],
        heatmap7d: [WidgetHeatmapDay],
        dailyPrompt: WidgetDailyPrompt
    ) {
        self.date = date
        self.contextMode = contextMode
        self.momentumScore = min(100, max(0, momentumScore))
        self.nextBlock = nextBlock
        self.activeReminders = activeReminders
        self.sunsets = sunsets
        self.heatmap7d = heatmap7d
        self.dailyPrompt = dailyPrompt
    }

    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        self.date = (try? c.decode(String.self, forKey: .date)) ?? WidgetSnapshot.placeholder.date
        self.contextMode = (try? c.decode(QuestContextMode.self, forKey: .contextMode)) ?? .normal
        let score = (try? c.decode(Int.self, forKey: .momentumScore)) ?? 0
        self.momentumScore = min(100, max(0, score))
        self.nextBlock = try? c.decodeIfPresent(WidgetNextBlock.self, forKey: .nextBlock)
        self.activeReminders = (try? c.decode([WidgetReminder].self, forKey: .activeReminders)) ?? []
        let decodedSunsets = (try? c.decode([WidgetSunset].self, forKey: .sunsets)) ?? []
        self.sunsets = decodedSunsets.isEmpty ? WidgetSnapshot.placeholder.sunsets : decodedSunsets
        let decodedHeat = (try? c.decode([WidgetHeatmapDay].self, forKey: .heatmap7d)) ?? []
        if decodedHeat.isEmpty {
            self.heatmap7d = Array(repeating: WidgetHeatmapDay(level: 0), count: 7)
        } else {
            let suffix = Array(decodedHeat.suffix(7))
            let pad = Array(repeating: WidgetHeatmapDay(level: 0), count: max(0, 7 - suffix.count))
            self.heatmap7d = pad + suffix
        }
        self.dailyPrompt = (try? c.decode(WidgetDailyPrompt.self, forKey: .dailyPrompt))
            ?? WidgetSnapshot.placeholder.dailyPrompt
    }

    public static let placeholder = WidgetSnapshot(
        date: "2026-12-24",
        contextMode: .normal,
        momentumScore: 82,
        nextBlock: WidgetNextBlock(
            title: "DSA Timed Set + Complexity Notes",
            startTime: "10:00",
            endTime: "11:30",
            durationMin: 90,
            anchored: false,
            pillar: "academics"
        ),
        activeReminders: [
            WidgetReminder(
                title: "Extra COL1101 Tutorial",
                date: "2026-12-26",
                startTime: "15:00",
                daysUntil: 2
            ),
        ],
        sunsets: [
            WidgetSunset(code: "PL CAP", title: "PL Capital", daysRemaining: 38),
            WidgetSunset(code: "PROF", title: "Prof Research", daysRemaining: 38),
            WidgetSunset(code: "BSP", title: "BSP Term", daysRemaining: 97),
        ],
        heatmap7d: [2, 3, 4, 3, 2, 4, 3].map(WidgetHeatmapDay.init(level:)),
        dailyPrompt: WidgetDailyPrompt(
            text: "Concentrate every minute on doing what is in front of you with precise seriousness.",
            author: "Marcus Aurelius"
        )
    )
}

// MARK: - App Group Cache & Network Client

public enum WidgetCacheStore {
    private static var cacheURL: URL? {
        if let groupURL = FileManager.default.containerURL(
            forSecurityApplicationGroupIdentifier: QuestOSConfig.appGroupID
        ) {
            return groupURL.appendingPathComponent(QuestOSConfig.cacheFilename)
        }
        return FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)
            .first?
            .appendingPathComponent(QuestOSConfig.cacheFilename)
    }

    public static func save(_ snapshot: WidgetSnapshot) {
        guard let url = cacheURL,
              let data = try? JSONEncoder().encode(snapshot) else { return }
        try? data.write(to: url, options: .atomic)
    }

    public static func saveRawJSON(_ data: Data) {
        guard let decoded = try? JSONDecoder().decode(WidgetSnapshot.self, from: data) else { return }
        save(decoded)
    }

    public static func load() -> WidgetSnapshot? {
        guard let url = cacheURL,
              let data = try? Data(contentsOf: url),
              let decoded = try? JSONDecoder().decode(WidgetSnapshot.self, from: data) else {
            return nil
        }
        return decoded
    }
}

public enum WidgetAPIClient {
    public struct FetchResult {
        public let snapshot: WidgetSnapshot
        public let isCached: Bool
    }

    public static func fetchSnapshot(timeout: TimeInterval = 5.0) async -> FetchResult {
        let endpoint = QuestOSConfig.serverBaseURL.appendingPathComponent("api/widget")
        var request = URLRequest(url: endpoint, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: timeout)
        request.setValue("application/json", forHTTPHeaderField: "Accept")

        do {
            let (data, response) = try await URLSession.shared.data(for: request)
            if let http = response as? HTTPURLResponse, (200..<300).contains(http.statusCode) {
                let decoded = try JSONDecoder().decode(WidgetSnapshot.self, from: data)
                WidgetCacheStore.save(decoded)
                return FetchResult(snapshot: decoded, isCached: false)
            }
        } catch {
            // Fall through gracefully to App Group cache when off LAN (campus offline mode)
        }

        if let cached = WidgetCacheStore.load() {
            return FetchResult(snapshot: cached, isCached: true)
        }
        return FetchResult(snapshot: .placeholder, isCached: true)
    }
}
