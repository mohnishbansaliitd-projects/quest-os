# QuestOS v2 — iPhone 16 Apple Shortcuts Pack

Zero-cost native iOS automation pack connecting QuestOS v2 (`http://<MAC_IP>:8765`), iOS Focus Modes, Opal App Blocking, the iPhone 16 Action Button, and Antigravity's Agentic Image Inbox.

Machine-readable deep-link contracts live in [shortcuts_config.json](shortcuts_config.json).

---

## Before You Start (60 Seconds)

1. Find your Mac's local IP (while on the same Wi-Fi / hotspot as iPhone 16):
   ```bash
   ipconfig getifaddr en0
   ```
   Replace `<MAC_IP>` below with that IP (e.g., `192.168.1.42`).
2. Start the QuestOS bridge on Mac:
   ```bash
   python3 "ai-os/apps/quest_os/server.py" --host 0.0.0.0 --port 8765
   ```
3. Optional Opal integration: Create a Focus Mode named **`Deep Focus`** in iOS **Settings -> Focus**. In **Shortcuts -> Automation -> + -> Deep Focus**:
   - **When Turning On** -> Run Immediately -> Opal action **Start Blocking Session**.
   - **When Turning Off** -> Run Immediately -> Opal action **End Blocking Session**.

---

## 1. `QuestOS-Focus-Start`

**Deep link (triggered from QuestOS Focus Sanctuary):**
```text
shortcuts://run-shortcut?name=QuestOS-Focus-Start&input=text&text=25
```

**Shortcut Actions (exact order):**
1. **Set Variable** `Minutes` to `Shortcut Input`
2. **If** `Minutes` *does not have any value*:
   - **Number** `25`
   - **Set Variable** `Minutes` to `Number`
3. **End If**
4. **Set Focus**: Turn **`Deep Focus`** **On** until **Turned Off**
5. **Start Timer** for `Minutes` **minutes**
6. **Show Notification**: `QuestOS Focus Active — Deep Focus + Timer ({{Minutes}}m)`

---

## 2. `QuestOS-Focus-End`

**Deep link:**
```text
shortcuts://run-shortcut?name=QuestOS-Focus-End
```

**Shortcut Actions (exact order):**
1. **Set Focus**: Turn **`Deep Focus`** **Off**
2. **Show Notification**: `QuestOS Focus Complete — Apps Restored`

---

## 3. `QuestOS-Quick-Dump` (iPhone 16 Action Button)

**Deep link:**
```text
shortcuts://run-shortcut?name=QuestOS-Quick-Dump
```

**Bind to iPhone 16 Action Button:**
`Settings -> Action Button -> Swipe to Shortcut -> Choose "QuestOS-Quick-Dump"`.

**Shortcut Actions (Option A — Offline-Safe PWA Capture, Recommended):**
1. **Ask for Input** (`Text`, Prompt: `QuestOS Quick Capture`, Default: blank — tap the keyboard mic on iPhone 16 to dictate, or swap step 1 with **Dictate Text** for hands-free voice capture)
2. **Stop Shortcut** if `Provided Input` has no value
3. **URL Encode** `Provided Input`
4. **URL**: `http://<MAC_IP>:8765/?capture=[URL Encoded Text]`
   *(If you host QuestOS on GitHub Pages for campus offline access, use your GitHub Pages URL here — `?capture=` works 100% offline via the Service Worker!)*
5. **Open URLs** (`URL`)

**Shortcut Actions (Option B — Silent LAN `/api/patch` POST):**
1. **Ask for Input** (`Text`, Prompt: `Quick Task`)
2. **Get Contents of URL**:
   - **URL**: `http://<MAC_IP>:8765/api/patch`
   - **Method**: `POST`
   - **Headers**: `Content-Type: application/json`
   - **Request Body**: `JSON`
     - `schema`: `questos_patch_v2`
     - `coachNote`: `Captured via iPhone 16 Action Button`
     - `addQuests`: Array with 1 Dictionary (`title`: `Provided Input`, `tier`: `main`, `pillar`: `commitments`, `durationMin`: `45`)
3. **Show Notification**: `Captured to QuestOS`

---

## 4. `QuestOS-Snap-To-Agent` (Camera / Screenshot -> Antigravity)

**Deep link:**
```text
shortcuts://run-shortcut?name=QuestOS-Snap-To-Agent
```

Enable **Show in Share Sheet** (Accept: `Images`) in Shortcut Details so you can send both fresh camera photos and iOS screenshots straight to Antigravity.

**Shortcut Actions (exact order):**
1. **If** `Shortcut Input` *has any value*:
   - **Set Variable** `RawImage` to `Shortcut Input`
2. **Otherwise**:
   - **Take Photo** (1 photo, Back Camera)
   - **Set Variable** `RawImage` to `Photo`
3. **End If**
4. **Resize Image** `RawImage` to Width `1600`, Height `Auto Height` *(keeps payload well under the 8MB server limit)*
5. **Convert Image** `Resized Image` to `JPEG` (Quality `0.78`, Preserve Metadata: Off)
6. **Base64 Encode** `Converted Image` *(tap arrow -> Line Breaks: **None**)*
7. **Ask for Input** (`Text`, Prompt: `Caption for Antigravity (optional)`, Default: `Campus snap`)
8. **Format Date** (`Current Date`, Custom: `yyyyMMdd_HHmmss`) -> **Set Variable** `Stamp`
9. **Format Date** (`Current Date`, Custom: `yyyy-MM-dd`) -> **Set Variable** `IsoDate`
10. **Get Contents of URL**:
    - **URL**: `http://<MAC_IP>:8765/api/upload-image`
    - **Method**: `POST`
    - **Headers**: `Content-Type: application/json`
    - **Request Body**: `JSON`:
      - `filename` (Text): `snap_[Stamp].jpg`
      - `mimeType` (Text): `image/jpeg`
      - `dataBase64` (Text): `[Base64 Encoded]`
      - `caption` (Text): `[Provided Input]`
      - `date` (Text): `[IsoDate]`
11. **Show Notification**: `Uploaded to QuestOS Inbox — Ready for Antigravity`

---

## 5. `QuestOS-Context-Switch` (1-Tap Context Mode -> iOS Focus Sync)

**Deep link (triggered from QuestOS Today Context Mode Switcher):**
```text
shortcuts://run-shortcut?name=QuestOS-Context-Switch&input=text&text=Exam-Crunch
```

Accepted input strings: `Normal`, `Exam-Crunch`, `Travel`, `Recovery` (also handles lowercase `normal`, `exam_crunch`, `travel`, `recovery`).

**Shortcut Actions (exact order):**
1. **Set Variable** `Mode` to `Shortcut Input`
2. **If** `Mode` *does not have any value*:
   - **Choose from Menu** (`Normal`, `Exam-Crunch`, `Travel`, `Recovery`) -> set `Mode` to chosen item
3. **End If**
4. **If** `Mode` *contains* `Exam`:
   - **Set Focus**: Turn **`Do Not Disturb`** (or `Deep Focus`) **On** until **Turned Off**
5. **Otherwise**:
   - **If** `Mode` *contains* `Travel`:
     - **Set Focus**: Turn **`Travel`** (or `Driving`) **On** until **Turned Off**
   - **Otherwise**:
     - **If** `Mode` *contains* `Recovery`:
       - **Set Focus**: Turn **`Personal`** (or `Recovery`) **On** until **Turned Off**
     - **Otherwise**:
       - **Set Focus**: Turn **`Do Not Disturb`** **Off**
     - **End If**
   - **End If**
6. **End If**
7. **Show Notification**: `QuestOS Context -> [Mode]`

---

## Scriptable Home & Lock Screen Widget Setup

1. Install **Scriptable** (free) on iPhone 16.
2. Create a new script named **`QuestOS Widget`** and paste [questos_widget.js](questos_widget.js).
3. Edit `MAC_LAN_URL` at the top of the file (or set the URL in the widget's **Parameter** field when editing the widget).
4. Long-press your Home Screen or Lock Screen -> **+ -> Scriptable**:
   - **Small / Medium / Large Home Screen**: Active Context Mode, Next Timeline Block, 48h Advance Reminders, Vestaboard Sunset Countdown tiles, and 7-day HabitKit monochrome OLED squares.
   - **Lock Screen Rectangular**: Mode, Momentum score, Next Block / Advance Reminder, and compact Sunset ticker.
5. Offline resilience: When away from your Mac LAN, the widget automatically renders its last cached `/api/widget` snapshot from local `FileManager` storage with a subtle `CACHE` badge.
