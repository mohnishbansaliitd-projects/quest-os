# QuestOS v2 — Native iOS SwiftUI Wrapper & WidgetKit Scaffold

Deploy QuestOS v2 as a native iPhone 16 app (`WKWebView` + Haptic/Shortcut Bridge + Native Home & Lock Screen `WidgetKit` widgets) for **₹0** using your free Personal Apple ID in Xcode on Mac.

## Files Included

| File | Target Membership | Role |
|---|---|---|
| `QuestOSApp.swift` | `QuestOSNative` (App) | App entrypoint, `questos://` URL scheme router, offline LAN banner & server sheet |
| `QuestWebView.swift` | `QuestOSNative` (App) | Obsidian `WKWebView` wrapper + `WKScriptMessageHandler` (`haptic`, `shortcut`, `reloadWidgets`, `updateWidgetCache`) |
| `SharedWidgetModels.swift` | **Both** App + Widget Extension | App Group config, Opal × Are.na palette, `/api/widget` `Codable` models, offline cache & `URLSession` client |
| `QuestOSWidget.swift` | `QuestOSWidgetExtension` | Native `WidgetKit` Small, Medium & Lock Screen Rectangular widgets + Phase 2 ActivityKit Dynamic Island stub |

---

## 5-Step Xcode Setup & iPhone 16 Deploy

1. **Create the Xcode Project**
   - Open **Xcode** on Mac -> **File -> New -> Project -> iOS -> App**.
   - Product Name: `QuestOSNative`, Interface: **SwiftUI**, Language: **Swift**, Deployment Target: **iOS 17.0+** (iPhone 16 ships with iOS 18+).
   - Delete Xcode's starter `ContentView.swift` and `QuestOSNativeApp.swift`, then drag `QuestOSApp.swift`, `QuestWebView.swift`, and `SharedWidgetModels.swift` into the app group.

2. **Add the WidgetKit Extension Target**
   - **File -> New -> Target -> iOS -> Widget Extension**.
   - Product Name: `QuestOSWidgetExtension` (leave *Include Live Activity* unchecked for Phase 1).
   - Replace the generated widget `.swift` files with `QuestOSWidget.swift`, and check **Target Membership** on `SharedWidgetModels.swift` so it compiles in **both** `QuestOSNative` and `QuestOSWidgetExtension`.

3. **Enable Shared App Group & Local Networking**
   - On **both** targets (`Signing & Capabilities -> + Capability -> App Groups`), add `group.com.mohnish.questos` (update `QuestOSConfig.appGroupID` in `SharedWidgetModels.swift` if you pick a different reverse-DNS prefix).
   - In `QuestOSNative` target **Info** tab, add:
     - **URL Types**: Identifier `com.mohnish.questos`, URL Schemes `questos`
     - **App Transport Security Settings** (`NSAppTransportSecurity`) -> `Allow Local Networking` (`NSAllowsLocalNetworking`) = `YES` (allows `http://<MAC_IP>:8765` on your home/campus LAN)
     - **Queried URL Schemes** (`LSApplicationQueriesSchemes`) -> Item 0: `shortcuts`
   - Repeat `NSAllowsLocalNetworking = YES` in `QuestOSWidgetExtension`'s `Info.plist` so the widget can fetch `/api/widget` on LAN.

4. **Set Your Mac LAN IP**
   - Run `ipconfig getifaddr en0` on Mac and update `QuestOSConfig.defaultLANURL` in `SharedWidgetModels.swift` (or edit it at runtime from the app's offline banner `SERVER` sheet).

5. **Run Directly on iPhone 16**
   - Plug in your iPhone 16 (or enable Wireless Debugging), select your iPhone 16 as the run destination, sign both targets with your Apple ID under **Signing & Capabilities**, and press **Cmd + R**.
   - On iPhone 16: trust your developer profile once in `Settings -> General -> VPN & Device Management`, then add the **QuestOS Telemetry** widget to your Home Screen and Lock Screen.

---

## Phase 2: Enabling Dynamic Island Live Activities

`QuestOSWidget.swift` already contains the guarded `QuestFocusAttributes` and `QuestFocusLiveActivity` stub:
1. Add `Supports Live Activities` (`NSSupportsLiveActivities`) = `YES` to `QuestOSNative`'s `Info.plist`.
2. Uncomment `QuestFocusLiveActivity()` inside `QuestOSWidgetBundle`.
3. Add a `startFocusActivity` case to `QuestWebView.Coordinator` calling `Activity<QuestFocusAttributes>.request(...)` when the PWA Focus Sanctuary timer starts.
