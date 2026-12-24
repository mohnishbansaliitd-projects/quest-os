import SwiftUI
import WidgetKit

// MARK: - Timeline Entry & Provider

struct QuestWidgetEntry: TimelineEntry {
    let date: Date
    let snapshot: WidgetSnapshot
    let isCached: Bool
}

struct QuestWidgetProvider: TimelineProvider {
    func placeholder(in context: Context) -> QuestWidgetEntry {
        QuestWidgetEntry(date: Date(), snapshot: .placeholder, isCached: false)
    }

    func getSnapshot(in context: Context, completion: @escaping (QuestWidgetEntry) -> Void) {
        if context.isPreview {
            completion(QuestWidgetEntry(date: Date(), snapshot: .placeholder, isCached: false))
            return
        }
        Task {
            let result = await WidgetAPIClient.fetchSnapshot(timeout: 4.0)
            completion(QuestWidgetEntry(date: Date(), snapshot: result.snapshot, isCached: result.isCached))
        }
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<QuestWidgetEntry>) -> Void) {
        Task {
            let result = await WidgetAPIClient.fetchSnapshot(timeout: 5.0)
            let now = Date()
            let entry = QuestWidgetEntry(date: now, snapshot: result.snapshot, isCached: result.isCached)
            let nextRefresh = Calendar.current.date(byAdding: .minute, value: 15, to: now) ?? now.addingTimeInterval(900)
            completion(Timeline(entries: [entry], policy: .after(nextRefresh)))
        }
    }
}

// MARK: - Reusable Opal x Are.na x Vestaboard x HabitKit Primitives

private struct HairlineRule: View {
    var color: Color = QuestPalette.rule

    var body: some View {
        Rectangle()
            .fill(color)
            .frame(height: 1)
    }
}

private struct ContextModeBadge: View {
    let mode: QuestContextMode
    var compact: Bool = false

    var body: some View {
        Text(compact ? mode.shortLabel : mode.badgeLabel)
            .font(.system(size: compact ? 8 : 9, weight: .bold, design: .monospaced))
            .foregroundColor(mode.accentColor)
            .padding(.horizontal, compact ? 5 : 6)
            .padding(.vertical, 2)
            .background(QuestPalette.surfaceElevated)
            .overlay(
                RoundedRectangle(cornerRadius: 4)
                    .stroke(mode.accentColor.opacity(0.55), lineWidth: 1)
            )
            .cornerRadius(4)
    }
}

private struct SplitFlapSunsetTile: View {
    let sunset: WidgetSunset

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(sunset.code)
                .font(.system(size: 7.5, weight: .bold, design: .monospaced))
                .foregroundColor(QuestPalette.textMuted)
                .lineLimit(1)

            // Mechanical Vestaboard horizontal split hinge
            Rectangle()
                .fill(QuestPalette.hinge)
                .frame(height: 1)

            Text("\(sunset.daysRemaining)D")
                .font(.system(size: 11, weight: .bold, design: .monospaced))
                .foregroundColor(QuestPalette.textPrimary)
                .lineLimit(1)
        }
        .padding(.horizontal, 6)
        .padding(.vertical, 4)
        .background(QuestPalette.surface)
        .overlay(
            RoundedRectangle(cornerRadius: 4)
                .stroke(QuestPalette.ruleStrong, lineWidth: 1)
        )
        .cornerRadius(4)
    }
}

private struct HeatmapStrip7d: View {
    let days: [WidgetHeatmapDay]
    let squareSize: CGFloat

    var body: some View {
        HStack(spacing: 3) {
            ForEach(0..<min(7, days.count), id: \.self) { idx in
                let level = min(4, max(0, days[idx].level))
                RoundedRectangle(cornerRadius: 2)
                    .fill(QuestPalette.heatmapRamp[level])
                    .frame(width: squareSize, height: squareSize)
                    .overlay(
                        RoundedRectangle(cornerRadius: 2)
                            .stroke(level == 0 ? QuestPalette.rule : Color.clear, lineWidth: 0.5)
                    )
            }
        }
    }
}

// MARK: - Widget Family Views (Zero Circular Gauges)

private struct SmallWidgetView: View {
    let entry: QuestWidgetEntry

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                ContextModeBadge(mode: entry.snapshot.contextMode, compact: true)
                Spacer()
                Text("M\(entry.snapshot.momentumScore)")
                    .font(.system(size: 10, weight: .bold, design: .monospaced))
                    .foregroundColor(QuestPalette.textPrimary)
            }

            HairlineRule()

            if let reminder = entry.snapshot.activeReminders.first {
                Text("REMIND [\(reminder.dayBadge)]")
                    .font(.system(size: 8.5, weight: .bold, design: .monospaced))
                    .foregroundColor(QuestPalette.commitments)
                    .lineLimit(1)
                Text(reminder.title)
                    .font(.system(size: 11.5, weight: .medium))
                    .foregroundColor(QuestPalette.textPrimary)
                    .lineLimit(2)
            } else if let block = entry.snapshot.nextBlock {
                Text("\(block.windowLabel) \(block.anchored ? "LOCK" : "FLEX")")
                    .font(.system(size: 8.5, weight: .bold, design: .monospaced))
                    .foregroundColor(QuestPalette.pillarColor(for: block.pillar))
                    .lineLimit(1)
                Text(block.title)
                    .font(.system(size: 11.5, weight: .medium))
                    .foregroundColor(QuestPalette.textPrimary)
                    .lineLimit(2)
            } else {
                Text("OPEN WINDOW")
                    .font(.system(size: 8.5, weight: .bold, design: .monospaced))
                    .foregroundColor(QuestPalette.textMuted)
                Text("No scheduled block")
                    .font(.system(size: 11.5, weight: .medium))
                    .foregroundColor(QuestPalette.textSecondary)
            }

            Spacer(minLength: 2)

            Text(
                entry.snapshot.sunsets
                    .prefix(2)
                    .map { "\($0.code) \($0.daysRemaining)D" }
                    .joined(separator: " · ")
            )
            .font(.system(size: 8.5, weight: .regular, design: .monospaced))
            .foregroundColor(QuestPalette.textSecondary)
            .lineLimit(1)

            HStack {
                HeatmapStrip7d(days: entry.snapshot.heatmap7d, squareSize: 10)
                Spacer()
                if entry.isCached {
                    Text("CACHE")
                        .font(.system(size: 7.5, design: .monospaced))
                        .foregroundColor(QuestPalette.textMuted)
                }
            }
        }
        .padding(2)
    }
}

private struct MediumWidgetView: View {
    let entry: QuestWidgetEntry

    var body: some View {
        VStack(alignment: .leading, spacing: 7) {
            HStack(spacing: 8) {
                Text("QUESTOS // \(String(entry.snapshot.date.suffix(5)))")
                    .font(.system(size: 9.5, weight: .bold, design: .monospaced))
                    .foregroundColor(QuestPalette.textSecondary)
                ContextModeBadge(mode: entry.snapshot.contextMode, compact: false)
                Spacer()
                Text(entry.isCached ? "CACHE · M \(entry.snapshot.momentumScore)" : "M \(entry.snapshot.momentumScore)")
                    .font(.system(size: 9.5, weight: .bold, design: .monospaced))
                    .foregroundColor(QuestPalette.textPrimary)
            }

            HairlineRule()

            HStack(alignment: .top, spacing: 12) {
                // Left: Next Block + Advance Reminder
                VStack(alignment: .leading, spacing: 4) {
                    if let block = entry.snapshot.nextBlock {
                        Text("NEXT · \(block.windowLabel) [\(block.anchored ? "ANCHOR" : "FLEX")]")
                            .font(.system(size: 8.5, weight: .bold, design: .monospaced))
                            .foregroundColor(QuestPalette.pillarColor(for: block.pillar))
                            .lineLimit(1)
                        Text(block.title)
                            .font(.system(size: 12.5, weight: .semibold))
                            .foregroundColor(QuestPalette.textPrimary)
                            .lineLimit(2)
                    } else {
                        Text("NEXT · OPEN WINDOW")
                            .font(.system(size: 8.5, weight: .bold, design: .monospaced))
                            .foregroundColor(QuestPalette.textMuted)
                        Text("Use gap matcher for a 45m sprint")
                            .font(.system(size: 12, weight: .medium))
                            .foregroundColor(QuestPalette.textSecondary)
                            .lineLimit(2)
                    }

                    Spacer(minLength: 2)

                    if let reminder = entry.snapshot.activeReminders.first {
                        Text("[\(reminder.dayBadge)] \(reminder.title)")
                            .font(.system(size: 8.5, weight: .regular, design: .monospaced))
                            .foregroundColor(QuestPalette.commitments)
                            .lineLimit(1)
                            .padding(.horizontal, 6)
                            .padding(.vertical, 3)
                            .background(QuestPalette.surface)
                            .overlay(
                                RoundedRectangle(cornerRadius: 4)
                                    .stroke(QuestPalette.commitments.opacity(0.5), lineWidth: 1)
                            )
                            .cornerRadius(4)
                    } else {
                        Text(entry.snapshot.dailyPrompt.text)
                            .font(.system(size: 9.5))
                            .foregroundColor(QuestPalette.philosophy)
                            .lineLimit(2)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)

                // Right: Vestaboard Sunsets + HabitKit 7d Strip
                VStack(alignment: .leading, spacing: 8) {
                    HStack(spacing: 4) {
                        ForEach(entry.snapshot.sunsets.prefix(3)) { sunset in
                            SplitFlapSunsetTile(sunset: sunset)
                        }
                    }

                    VStack(alignment: .leading, spacing: 4) {
                        Text("7D MOMENTUM")
                            .font(.system(size: 8, weight: .bold, design: .monospaced))
                            .foregroundColor(QuestPalette.textMuted)
                        HeatmapStrip7d(days: entry.snapshot.heatmap7d, squareSize: 12)
                    }
                }
            }
        }
        .padding(2)
    }
}

private struct LockScreenRectangularView: View {
    let entry: QuestWidgetEntry

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text("[\(entry.snapshot.contextMode.badgeLabel)] M:\(entry.snapshot.momentumScore)")
                .font(.system(size: 10, weight: .bold, design: .monospaced))
                .lineLimit(1)

            if let reminder = entry.snapshot.activeReminders.first {
                Text("!\(reminder.dayBadge) \(reminder.title)")
                    .font(.system(size: 11.5, weight: .semibold))
                    .lineLimit(1)
            } else if let block = entry.snapshot.nextBlock {
                Text("\(block.startTime ?? "NEXT") \(block.title)")
                    .font(.system(size: 11.5, weight: .semibold))
                    .lineLimit(1)
            } else {
                Text("OPEN WINDOW")
                    .font(.system(size: 11.5, weight: .semibold))
                    .lineLimit(1)
            }

            Text(
                entry.snapshot.sunsets
                    .prefix(3)
                    .map { "\($0.code.split(separator: " ").first ?? Substring($0.code)) \($0.daysRemaining)D" }
                    .joined(separator: " · ")
            )
            .font(.system(size: 9.5, design: .monospaced))
            .opacity(0.8)
            .lineLimit(1)
        }
    }
}

// MARK: - Widget Entry View & Configuration

struct QuestOSWidgetEntryView: View {
    @Environment(\.widgetFamily) private var family
    let entry: QuestWidgetEntry

    var body: some View {
        Group {
            switch family {
            case .accessoryRectangular:
                LockScreenRectangularView(entry: entry)
            case .systemSmall:
                SmallWidgetView(entry: entry)
            default:
                MediumWidgetView(entry: entry)
            }
        }
        .widgetURL(URL(string: "questos://tab/today"))
    }
}

struct QuestOSWidget: Widget {
    let kind: String = "QuestOSWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: QuestWidgetProvider()) { entry in
            QuestOSWidgetEntryView(entry: entry)
                .containerBackground(QuestPalette.obsidian, for: .widget)
        }
        .configurationDisplayName("QuestOS Telemetry")
        .description("Context Mode, Next Block, 48h Advance Reminders, Vestaboard Sunsets, and 7D Momentum.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular])
    }
}

@main
struct QuestOSWidgetBundle: WidgetBundle {
    var body: some Widget {
        QuestOSWidget()
        // Phase 2: Uncomment once ActivityKit capability (`NSSupportsLiveActivities = YES`) is enabled:
        // QuestFocusLiveActivity()
    }
}

// MARK: - Phase 2: ActivityKit Dynamic Island Live Activity (Stub)

#if canImport(ActivityKit)
import ActivityKit

/// Phase 2 Hook: Dynamic Island & Lock Screen Focus Sanctuary live countdown.
/// Enable by adding `NSSupportsLiveActivities = YES` in Info.plist and
/// registering `QuestFocusLiveActivity()` inside `QuestOSWidgetBundle`.
@available(iOS 16.2, *)
public struct QuestFocusAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        public var endTime: Date
        public var isPaused: Bool
        public var contextMode: String
    }

    public var questTitle: String
    public var pillar: String
}

@available(iOS 16.2, *)
struct QuestFocusLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: QuestFocusAttributes.self) { context in
            // Lock Screen Live Activity Banner (linear hairline layout, zero circular rings)
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text("FOCUS // \(context.state.contextMode.uppercased())")
                        .font(.system(size: 9, weight: .bold, design: .monospaced))
                        .foregroundColor(QuestPalette.textMuted)
                    Text(context.attributes.questTitle)
                        .font(.system(size: 13, weight: .semibold))
                        .foregroundColor(QuestPalette.textPrimary)
                        .lineLimit(1)
                }
                Spacer()
                Text(timerInterval: Date()...context.state.endTime, countsDown: true)
                    .font(.system(size: 18, weight: .bold, design: .monospaced))
                    .foregroundColor(QuestPalette.textPrimary)
                    .multilineTextAlignment(.trailing)
            }
            .padding(14)
            .activityBackgroundTint(QuestPalette.obsidian)
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Text("QUESTOS")
                        .font(.system(size: 10, weight: .bold, design: .monospaced))
                        .foregroundColor(QuestPalette.textSecondary)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Text(timerInterval: Date()...context.state.endTime, countsDown: true)
                        .font(.system(size: 14, weight: .bold, design: .monospaced))
                        .foregroundColor(QuestPalette.textPrimary)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    Text(context.attributes.questTitle)
                        .font(.system(size: 12, weight: .medium))
                        .foregroundColor(QuestPalette.textPrimary)
                        .lineLimit(1)
                }
            } compactLeading: {
                Text("Q")
                    .font(.system(size: 11, weight: .bold, design: .monospaced))
                    .foregroundColor(QuestPalette.commitments)
            } compactTrailing: {
                Text(timerInterval: Date()...context.state.endTime, countsDown: true)
                    .font(.system(size: 11, weight: .bold, design: .monospaced))
                    .frame(width: 44)
            } minimal: {
                Text("Q")
                    .font(.system(size: 10, weight: .bold, design: .monospaced))
            }
        }
    }
}
#endif
