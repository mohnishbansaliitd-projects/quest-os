# QuestOS v2 — Design System & CSS Contract

> **Visual Identity:** Opal × Are.na × Structured × Bear × Vestaboard × HabitKit  
> **Anti-Slop Law:** **ZERO** circular progress gauges or rings. **ZERO** neon rainbow SaaS gradients. **ZERO** raw emojis. Precision linear hairlines, matte obsidian glass, archival paper utility, mechanical split-flap telemetry, and literary restraint.

---

## 1. Self-Hosted Offline Typography (`./fonts/`)

All fonts are SIL OFL WOFF2 files verified and served locally from `./fonts/` (100% offline PWA ready):

| Font Family | File Path | Weight | Role |
|---|---|---|---|
| `Departure Mono` | `./fonts/DepartureMono-Regular.woff2` | `400` | Display headers, Vestaboard split-flap tiles, Opal focus clock, section eyebrows, timestamps, day counters, lock/mode tags |
| `Geist` | `./fonts/Geist-Variable.woff2` | `100 900` | Primary UI copy, quest titles, controls, buttons, Bear literary journal prose |
| `Geist Mono` | `./fonts/GeistMono-Variable.woff2` | `100 900` | Tabular metrics (`tabular-nums`), JSON patch editor, MCP tool contracts, `.ics` & Scriptable code snippets |

### Type Scale Tokens
- `--font-display`: `'Departure Mono', 'Geist Mono', ui-monospace, monospace`
- `--font-sans`: `'Geist', -apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif`
- `--font-mono`: `'Geist Mono', ui-monospace, 'SF Mono', Menlo, monospace`
- `--text-2xs`: `0.6875rem` (`11px`, uppercase Departure Mono eyebrows, `letter-spacing: 0.08em`)
- `--text-xs`: `0.75rem` (`12px`, metadata, timestamps, chips)
- `--text-sm`: `0.875rem` (`14px`, compact controls, secondary copy)
- `--text-base`: `0.9375rem` (`15px`, default UI body)
- `--text-prose`: `1rem` (`16px`, Bear journal prose, `line-height: 1.72`, max-width `68ch`)
- `--text-lg`: `1.125rem` (`18px`, card/section titles)
- `--text-xl`: `1.375rem` (`22px`, screen headers)
- `--text-clock`: `clamp(3.25rem, 13vw, 5.75rem)` (Opal Focus countdown in `Departure Mono`)

---

## 2. Dual-Theme Tokens (`[data-theme="dark"]` & `[data-theme="light"]`)

Set `<html data-theme="dark">` (Opal Obsidian default) or `<html data-theme="light">` (Are.na Brutalist-Light paper).

### Core Surfaces & Hairlines

| Token | Opal Dark (`dark`, default) | Are.na Paper (`light`) | Usage |
|---|---|---|---|
| `--bg` | `#08090C` | `#F8F7F4` | App canvas |
| `--surface` | `#101217` | `#FFFFFF` | Primary cards & panels |
| `--surface-2` | `#161922` | `#F0EEE9` | Nested trays, segmented track, inputs |
| `--surface-glass` | `rgba(16, 18, 23, 0.74)` | `rgba(248, 247, 244, 0.86)` | Shallow translucent panels |
| `--surface-press` | `#0C0E13` | `#E7E4DC` | Active/pressed surface |
| `--bear-bg` | `#0D0E12` | `#FAF8F2` | Bear literary journal writing desk |
| `--border` | `rgba(255, 255, 255, 0.08)` | `rgba(18, 20, 24, 0.14)` | Structural `1px` hairlines |
| `--border-strong` | `rgba(255, 255, 255, 0.16)` | `rgba(18, 20, 24, 0.28)` | Interactive outlines & Are.na dividers |
| `--bevel-top` | `rgba(255, 255, 255, 0.09)` | `rgba(255, 255, 255, 0.96)` | `1px` top specular edge |
| `--ink` | `#F2F3F5` | `#111317` | Primary text |
| `--ink-secondary` | `#A7AEBC` | `#3F444E` | Secondary text |
| `--muted` | `#6B7384` | `#6A707C` | Quiet labels & timestamps |
| `--btn-primary-bg` | `#F2F3F5` | `#111317` | Primary monochrome CTA |
| `--btn-primary-ink` | `#08090C` | `#F8F7F4` | Primary CTA ink |

### 6 Disciplined Muted Pillar Accents (Zero Neon Gradients)

Attach `data-pillar="<key>"` on `.pillar-tag`, `.quest-card`, `.time-block`, `.pillar-row`, or `.linear-meter` to bind `--pillar-color`, `--pillar-soft`, and `--pillar-border` automatically:

| Pillar Key | Label | Dark Hex | Light Hex | Soft Token |
|---|---|---|---|---|
| `vitality` | Vitality | `#2EB88A` | `#1D8A65` | `--pillar-vitality-soft` |
| `academics` | Academics & DSA | `#7B8CFF` | `#4A5BD4` | `--pillar-academics-soft` |
| `commitments` | Commitments | `#E5A93C` | `#B07812` | `--pillar-commitments-soft` |
| `philosophy` | Philosophy & Dharma | `#D6C7A9` | `#866E44` | `--pillar-philosophy-soft` |
| `ai_fluency` | AI Fluency | `#A58BFF` | `#6C52CC` | `--pillar-ai_fluency-soft` |
| `joy_social` | Joy & Social | `#E07268` | `#BA4C42` | `--pillar-joy_social-soft` |

---

## 3. Spacing, Radii & Responsive Breakpoints

- **Spacing scale:** `4px`, `8px`, `12px`, `16px`, `20px`, `24px`, `32px` (`--sp-1`..`--sp-7`).
- **Radii:** `--r-xs: 4px` (heatmap cell / split-flap), `--r-sm: 8px` (buttons / chips), `--r-md: 12px` (inputs / inner cards), `--r-lg: 16px` (panels), `--r-xl: 22px` (sheets / liquid glass dock), `--r-pill: 999px`.
- **Breakpoints:**
  - **Mobile First (`320px–767px`, verified at `390×844` iPhone 16):** Single-column stacked views, `padding-inline: 14px`, compact 5-tab Liquid Glass dock (`max-width: calc(100vw - 20px)`), `min-width: 0` on all flex/grid children, strict `scrollWidth <= 390`.
  - **Tablet (`768px–1023px`):** Max shell width `740px`, 2-column sub-grids for stats and boarding passes.
  - **Desktop (`>= 1024px`, verified at `1280px` & `1440×900` Mac):** Centered shell `max-width: 1180px`, `padding-inline: 28px`, structured asymmetric 2-column `.desktop-split` layouts for `Today`, `Journal`, `Arcs`, and `System`; centered atmospheric sanctuary for `Focus`.
- **Reduced Motion:** `@media (prefers-reduced-motion: reduce)` disables flap animations, breath pulses, and slide transitions.

---

## 4. Exact Semantic CSS Class Contract (for `@ui-engineer`)

### A. App Shell, Top Bar & Liquid Glass 5-Tab Dock (`BTN-05`)
- `.app-shell` — outer viewport container (`padding-bottom: 132px` for dock + sticky CTA clearance).
- `.top-bar` — sticky hairline cockpit bar containing `.top-bar-main` (left: `.brand-lockup`, `.brand-mark`, `.brand-date`; right: `.top-actions`) and `.top-bar-modes` (context mode segmented switcher).
- `.icon-btn` — `34px × 34px` quiet square-pill control (sound, theme toggle).
- `.sos-trigger` — high-clarity monochrome pill button for **60-Sec Stoic Circuit Breaker** (subtle amber hairline dot, never alarmist red).
- `.view-root` — main screen outlet.
- `.screen-stack` — vertical `16px` gap stack; `.desktop-split` / `.desktop-split--even` / `.desktop-split--journal` switch to 2-column grid at `>= 1024px`.
- `.panel` / `.panel--glass` / `.panel--flush` — primary Opal/Are.na card containers with `1px` hairline border & top bevel.
- `.panel-head` — flex row with `.eyebrow` (Departure Mono uppercase), `.panel-title`, and `.panel-meta`.
- `.tab-dock` — **Apple iOS 26 Liquid Glass (`BTN-05`)** fixed bottom floating 5-tab capsule (`backdrop-filter: blur(22px) saturate(180%)`, specular inner rim).
  - Inside: 5 × `.tab-btn` (add `.active` and `aria-current="page"` for selected tab) with `.tab-icon` and `.tab-label`.
- `.sticky-cta-wrap` & `.sticky-shutdown-cta` — floating **Nightly 5-Min Shutdown & AI Sync** capsule positioned cleanly above `.tab-dock` on the `Today` tab (hides cleanly when empty).

### B. Picked Controls (`BTN-04`, `BTN-06`, `BTN-10`)
- **Cosmos Double-Bezel Capsule (`BTN-04`):**
  - `.btn-bezel` (outer translucent bezel wrapper) > `.btn-bezel-inner` (inner tactile capsule), OR standalone `.btn-primary`, `.btn-secondary`, `.btn-ghost`, `.btn-danger`, `.btn-sm`.
  - `.quest-check` — double-bezel `26px × 26px` rounded-square tactile checkbox (`is-done` fills cleanly with pillar accent + crisp SVG check).
- **Rauno Flashlight Pointer-Reactive Tabs (`BTN-06`):**
  - `.flashlight-tab` — attach `onpointermove` setting `--mx` (`px`) and `--my` (`px`) on the element; projects radial monochrome spotlight onto surface and `1px` specular rim. Add `.is-active` for selected state.
- **Apple HIG Proportional Pill Segmented Control (`BTN-10`):**
  - `.segmented-control` (track; add `.segmented-control--compact` in top bar) containing `.seg-btn` items (add `.is-active` for selected option).

### C. Tab 1 — `Today` (Command & Hybrid Timeline)
- **Advance Reminders Strip:** `.reminder-strip` > `.reminder-pill` (optional `.is-urgent`), `.reminder-text`, `.reminder-days` (Departure Mono badge), `.reminder-dismiss`.
- **Natural-Language Quick Capture + Camera/Image Drop:** `.capture-bar` > `.capture-row` > `.capture-input` + `.capture-cam-btn` + `.capture-submit`, plus live `.capture-preview` with `.parsed-chip` tokens.
- **Stoic Monochrome Editorial Check-In Deck (`EL-05`):**
  - `.stoic-deck` > `.stoic-card` (stacked hairline frame) > `.deck-header` (`.eyebrow`, `.deck-counter`) + `.deck-body` + `.deck-footer` (`.deck-dots` > `.deck-dot.is-active`, prev/next buttons).
  - Emotion × Bandwidth 2-Tap Matrix: `.bandwidth-row` > `.bandwidth-btn.is-active` (`high|steady|low|depleted`) and `.state-word-grid` > `.state-word-btn.is-active` (`Sharp`, `Composed`, `Restless`, `Stretched`, `Heavy`, `Burned Out`).
  - Pragmatic Sleep-Debt Chip: `.sleep-chip` with modifier `.is-ok`, `.is-watch`, or `.is-trim` (quiet hairline pill, zero panic colors).
  - Grounded Stoic Guidance: `.stoic-guidance` (left `2px` parchment rule, `Geist` prose).
  - Dichotomy of Control: `.dichotomy-grid` (2 columns) > `.dichotomy-col` (`.is-control` / `.is-outside`).
- **Hybrid Flexible Vertical Timeline + RISE Circadian Wave (`EL-13` + `EL-02`):**
  - `.timeline-header-actions` (includes `.detour-btn` for 1-Tap `+Random College Detour`).
  - `.timeline-shell` (grid: `48px` time gutter + `22px` `.circadian-rail` + `1fr` `.timeline-track`).
  - `.circadian-rail` — holds vertical inline SVG `.circadian-svg` + subtle phase labels (`.circadian-label`).
  - `.timeline-track` — vertical hairline spine with `.time-block` items:
    - `.time-block.is-anchored` (solid left `3px` pillar border, `.anchor-badge` lock tag)
    - `.time-block.is-flex` (dashed hairline border, translucent fill)
    - `.time-block.is-detour` (warm terracotta/stone detour styling)
    - `.time-block-time` (Departure Mono), `.time-block-title`, `.time-block-meta`.
  - `.gap-window` — dashed interactive gap slot (`40–100m` open window) with `.gap-suggestions` > `.gap-chip` (task suggestion or `.gap-chip--social` for `"20m short debrief with a friend"`).
  - `.now-line` — crisp `1px` current-time horizontal hairline.
- **Today's Quests:** `.quest-list` > `.quest-card` (`data-pillar="..."`, `.is-done`, `.is-slipped`) with `.quest-check`, `.quest-content` (`.quest-title`, `.quest-sub`, `.quest-tags`), `.quest-actions` (`.slip-btn` for Zero-Guilt Slip).
- **Linear Progress Hairlines (ANTI-SLOP):** `.linear-meter` > `.linear-meter-fill` (height `4px` or `6px`, width set inline `style="width: 68%"`, zero circles!).

### D. Tab 2 — `Focus` (Opal Atmospheric Sanctuary `UI-11`)
- `.focus-sanctuary` — centered serene atmospheric panel (subtle monochrome halo, `max-width: 640px`, generous breathing room).
- `.focus-eyebrow` — Departure Mono active mode status (`DEEP WORK · 50/10` or `NON-LINEAR FLOW`).
- `.focus-clock` — giant `Departure Mono` tabular countdown (`25:00`, `49:58`), crisp letter-spacing.
- `.focus-linear-bar` > `.focus-linear-fill` — **2px–3px linear hairline rule** spanning full sanctuary width (ZERO circular timer ring!).
- `.focus-intention-row` — select/pill for active quest or custom intention.
- `.focus-controls` — centered button row (`Start / Pause` primary capsule, `Reset`, `Complete`).
- `.focus-utility-grid` — 2-column tray below controls:
  - `.focus-intercept-card` (Mindful Distraction Intercept button + Departure Mono resisted counter)
  - `.focus-shortcut-card` (1-tap `shortcuts://run-shortcut?name=QuestOS-Focus-Start` iOS App-Block launcher).
- `.focus-log-list` > `.focus-log-item` — quiet completed sessions log.

### E. Tab 3 — `Journal` (Bear Literary Desk & Philosophy/Dharma Lab `UI-10`)
- `.bear-desk` — warm literary canvas (`background: var(--bear-bg)`, subtle parchment border, `padding: 24px`).
- `.journal-prompt-card` — rotating Stoic/Existentialist/Gita quote & prompt (`.prompt-quote`, `.prompt-author`, `.prompt-refresh-btn`).
- `.journal-section` > `.journal-label` (Departure Mono eyebrow) + `.journal-textarea` (borderless/hairline Bear prose field in `Geist` `16px`, `line-height: 1.72`) or `.journal-input`.
- `.minor-changes-group` — 2 crisp numbered input lines (`01`, `02`) for *1–2 Minor Changes That Go a Long Way*.
- `.lens-picker` > `.lens-chip` (`is-active` highlights in warm parchment `--pillar-philosophy`).
- `.gdocs-sync-bar` — status line + 1-tap `Sync to Google Doc` button (`.sync-badge.is-synced`).
- `.affinity-list` > `.affinity-row` (lens name, count, `.linear-meter` bar in `--pillar-philosophy`) for Philosophy Affinity Breakdown.
- `.media-inbox-grid` > `.media-card` (`.media-thumb`, `.media-caption`, `.media-meta`) for Agentic Image Inbox Gallery.
- `.journal-archive-list` > `.journal-entry-card` (date in Departure Mono, title, snippet, lens pills).

### F. Tab 4 — `Arcs` (Vestaboard Sunsets, HabitKit OLED Heatmap & Reviews)
- **Vestaboard Split-Flap Departure Board (`EL-10`):**
  - `.vestaboard` — matte mechanical enclosure (`#0C0E13`, `1px` crisp rim, riveted micro-header `.vestaboard-head`).
  - `.flap-row` — 1 sunset destination row: `.flap-label` (e.g. `PL CAPITAL`), `.flap-date`, and `.flap-group` containing individual `.flap-tile` cells (`0`, `3`, `8`, `D`) with authentic horizontal center hinge line (`::after`) and `.flap-tile--accent` for unit/status tiles.
- **Milestone Boarding-Pass Cards:** `.boarding-pass-grid` > `.boarding-pass` (`data-pillar="..."`) with `.bp-top`, `.bp-divider` (perforated dashed hairline), `.bp-bottom`, and `.linear-meter`.
- **HabitKit Dark OLED 90-Day Heatmap (`EL-14`):**
  - `.oled-heatmap` — pure OLED recessed tray (`#050608` in dark, stone tray in light) with `.heatmap-scroll` > `.heatmap-grid` (`grid-template-rows: repeat(7, 11px); grid-auto-flow: column; gap: 3px;`) > `.heatmap-cell[data-level="0"|"1"|"2"|"3"|"4"]`.
  - `.heatmap-legend` — `Less` [5 cells] `More`.
  - `.momentum-card` — Resilient Momentum Score (big Departure Mono number e.g. `84`, trend label, linear meter — zero brittle streak reset!).
- **6-Pillar Mastery Matrix:** `.pillar-matrix` > `.pillar-row` (`data-pillar="..."`) with pillar name, weekly hours/XP tabular metric, and `.linear-meter`.
- **Arc Review & Scope-Creep Guardrail:** `.arc-review-card`, `.guardrail-banner` (`.is-warn` / `.is-clear`), `.ics-dropzone` (dashed Are.na dropzone for `.ics` syllabus/timetable import).

### G. Tab 5 — `System` (Timetable, Antigravity MCP & iOS Kit)
- `.timetable-toolbar` — Week A/B segmented control, ±1h clock-shift buttons, `+ Anchored Event` button.
- `.day-tabs` — horizontal scrollable/wrapped 7-day `.flashlight-tab` pills (`MON`..`SUN`).
- `.timetable-list` > `.timetable-slot` (`.is-anchored` / `.is-flex`, time range, title, pillar tag, `remindDaysBefore` chip, edit/delete action).
- `.bridge-card` — Antigravity & MCP Live Hub: `.status-pill` (`.status-dot.is-live` / `.is-offline`), `.context-preview` (scrollable monospace preview of `antigravity_context.md`), `.mcp-tool-list` > `.mcp-tool-row`, `.patch-textarea` + Apply/Undo buttons.
- `.ios-kit-grid` > `.shortcut-card` (title, description, `Copy Scriptable Widget` / `Run Shortcut` buttons).
- **Multi-Device GitHub Cloud Sync & QR Pairing:**
  - `.cloud-sync-card` (panel layout), `.sync-form-grid` (1-col mobile, 2-col `>= 640px`), `.pat-help-link`, `.sync-actions-row`.
  - `.sync-status-pill` / `.top-sync-btn` + `.sync-status-dot` with modifiers `.is-synced` (emerald), `.is-offline` (amber), `.is-local` (muted), `.is-syncing` (slate-indigo pulse).
  - `.qr-card` > `.qr-frame` (**always `#FFFFFF !important` with `14px` padding and `12px` radius in BOTH Opal Dark and Are.na Light** for instant iPhone/iPad camera scanning) + `.qr-caption` + `.pair-url-box` (`word-break: break-all` safe at `390px`).
- `.data-actions-row` — Export JSON, Import JSON, Reset Demo Data.

### H. Modals / Bottom Sheets & Overlays
- `.sheet-backdrop` (add `.is-open` to show) > `.sheet` (`role="dialog"`) > `.sheet-handle`, `.sheet-header` (`#sheet-title`, `.sheet-close`), `.sheet-body`, `.sheet-footer`.
- **60-Sec Stoic Circuit Breaker:** `.breaker-shell`, `.breath-track` > `.breath-bar` (linear horizontal inhale/hold/exhale progress bar — ZERO circle!), `.breath-cue` (Departure Mono `INHALE · 4S`), `.breaker-divider`, `.breaker-action-input`.
- **Zero-Guilt Slip:** `.slip-options` > `.slip-option-btn` (Reschedule Tomorrow / Shrink to 15m / Convert to Flex / Drop Cleanly).
- **Spontaneous Detour:** `.detour-presets` > `.detour-preset-btn`, `.detour-preview` (shows untouched anchored blocks vs shifted flex blocks).
- **Nightly 5-Min Shutdown & AI Sync:** `.shutdown-steps` > `.shutdown-item`, `.prompt-box`.
- **Toasts & FX:** `.toast-wrap` > `.toast`, `.fx-layer` > `.fx-float`, `.sr-only`, `.empty-state`.

---

## 5. Verification Checklist for Styles
- Every `@font-face` points to `./fonts/*.woff2` (`DepartureMono-Regular.woff2`, `Geist-Variable.woff2`, `GeistMono-Variable.woff2`).
- Zero circular progress rings (`border-radius: 50%` is only used for tiny `6px` status dots, pill caps, and icon buttons — never progress gauges).
- Zero raw emojis in CSS `content:` properties.
- `scrollWidth <= 390` guaranteed at `390×844` across all 5 tabs and sheets.

---

## 6. QuestOS v3 — "Calm Unlock" (Money OS v6 Progressive Disclosure)
Inspired by Money OS v6 Calm Unlock: frameless editorial breathing room on the primary canvas, minimal infographic highlights, and progressive-disclosure unlock drawers so zero secondary chrome crowds the `390×844` mobile viewport.

- **Single-Row Frameless Topbar (`.calm-topbar`):** Date (`#top-date`) + Context Mode pill (`#context-mode-trigger`, opens `renderContextModeSheet` with live impact preview) on left; Cloud Sync icon button (`#top-sync-btn` with floating dot), compact `SOS` pill (`#sos-btn`), and Theme toggle (`#theme-btn`) on right.
- **Today (`renderTodayView`):** Frameless `.calm-hero` (`cleared/total`, `2px` hairline meter, whisper button unlocking Energy/State/Sleep check-in + nested Stoic Deck), conditional `.calm-mode-banner` when non-Normal, 1-line `.calm-capture`, minimal circadian SVG sparkline (`.calm-circadian-strip`) + **only next 2 timeline events** (`.calm-next-list`) with `Full day (N) ▾` drawer, frameless `.calm-quest-list` + `paused by mode` whisper drawer, and quiet bottom `.calm-footer-cta` for Nightly Shutdown.
- **Focus (`renderFocusView`):** Preserves the clean 25/5, 50/10, and Flow `.focus-sanctuary` with inline 1-line Urge Intercept strip; collapses iOS Shortcut launcher and Recent Sessions into `.calm-drawer-card` rows.
- **Journal (`renderJournalView`):** Single clean Bear blank page (`.bear-page`) with collapsible `Prompt ▾` and `+ Structure ▾` (Minor Changes, Dichotomy of Control, Philosophy Lenses) inside the page; collapses Entries, Lens Affinity, and Agentic Image Inbox into `.calm-drawer-card` rows underneath.
- **Arcs (`renderArcsView`):** Keeps Vestaboard split-flap sunsets and the 90-day HabitKit OLED heatmap + momentum hairline visible as minimal infographics; collapses 6-Pillar Balance (with mini 6-segment color bar preview), Weekly Milestones, Arc Audit & Guardrails, and `.ics` Import into 4 `.calm-drawer-card` rows.
- **System (`renderSystemView`):** Quiet 4-row accordion menu (`.calm-menu`) with all panels collapsed by default: `Cloud Sync & Pairing`, `Timetable & Events`, `Antigravity & MCP Bridge`, and `iOS Kit, Preferences & Vault` (Sound Chimes & Theme toggles, Scriptable widget, Shortcuts, Backup/Restore).

---

## 7. QuestOS v4 — "Living Sanctuary"

Alto's Odyssey × Studio Ghibli dusk sanctuary backdrop paired with ultra-translucent Apple Liquid Glass, Golden-Hour Amber + Oxblood palette, and editorial `Instrument Serif` + `Geist` + `Geist Mono` typography.

### Typography (100% Offline SIL OFL WOFF2 — ZERO Pixel Fonts)
- `Instrument Serif` (`./fonts/InstrumentSerif-Regular.woff2`, `./fonts/InstrumentSerif-Italic.woff2`) with `'Georgia', 'Palatino', serif` fallback — used for italic state accents (*Solstice*, *Growth*, *Quiet*) and Bhagavad Gita verse essences.
- `Geist` (`./fonts/Geist-Variable.woff2`) — primary UI copy, hero readiness display, Focus countdown (`tabular-nums`), and quest titles.
- `Geist Mono` (`./fonts/GeistMono-Variable.woff2`) — uppercase HUD eyebrows, dates, priority tags, split-flap countdown chips, and code blocks.
- **Zero `Silkscreen` or `Departure Mono`** anywhere in active UI, stylesheets, HTML preloads, or Service Worker precache.

### Dual-Polarity Golden-Hour Amber + Oxblood Palette
| Role | Dark (`#08090C` default) | Light (`#F8F7F4` Are.na Warm Paper) |
|---|---|---|
| P1 / DSA / Primary | `#E8B45F` / `#F2C97D` Golden-Hour Amber | `#8A4E12` Rich Burnt Amber |
| P2 / Commitments / SOS | `#E27B74` Rose-Crimson on `rgba(126,29,34,0.24)` | `#7E1D22` Deep Oxblood Red |
| P3 / Vitality / Gym | `#E8E3D5` Warm Ivory | `#1D1E22` Obsidian Charcoal |
| Glass Surfaces | `rgba(255,255,255,0.045)` / `blur(26px) saturate(165%)` + `1px` specular rim | `rgba(255,255,255,0.58)` / `blur(26px) saturate(165%)` + white rim |
| QR Code Frame (`.qr-frame`) | Strictly `#FFFFFF !important` | Strictly `#FFFFFF !important` |

### Full-Bleed Blurred Living Sanctuary Backdrop (`#sanctuary-backdrop`)
- 4 bespoke 9:16 progressive JPEG illustrations (`780×1688`, `< 150 KB` each) under `./assets/worlds/`: `seeded_clearing.jpg`, `sunlit_grove.jpg`, `terrace_homestead.jpg`, `sacred_valley.jpg`.
- Dual `<img>` crossfade layer wrapped in `.sanctuary-layer-wrap` with `filter: blur(9px)`, dusk/paper `.sanctuary-scrim`, and subtle horizontal parallax (`translateX(-slide * 14px) scale(1.06)`) when swiping Today's carousel.
- On **Arcs**, toggling **`View World`** sets `body.is-world-revealed`, animating blur to `0px`, dimming the scrim, fading `.ui-fade` chrome to `0`, and revealing the floating `Return to Arcs` pill.

### Screen Architecture (`Today | Focus | Mindset | Arcs | System`)
1. **Today:** Floating topbar pill (`THU · 24 DEC`, Vacation/Mode pill, Cloud Sync icon + dot, `SOS`, Theme toggle), Hero (`Sharp · 100%` + italic *Solstice* + `Peak` pill + `No classes until Jan 4` + `<World> · N tended today` Check-In drawer whisper), **3-Card Swipeable Floating Glass Carousel** (`Up Next` Free Block spotlight, `Quests` priority-ordered `P1 -> P2 -> P3` with cycleable priority pill + double-bezel `Start`, `Objectives` interactive checklist + inline `+ Objective`), and compact **`Speed Nightly Shutdown`** pill.
2. **Focus:** Opal sanctuary (`25/5 | 50/10 | Flow`, giant `Geist` countdown, `2px` amber hairline, double-bezel `Start / Pause`), breathing `.v4-solar-orb` halo over blurred `Sunlit Grove`, **custom frosted-glass in-app Quest Picker** (zero native `<select>`), live interactive Objectives checklist, `URGES RESISTED` pill, and collapsed `iOS Focus Shortcuts` & `Recent Sessions` drawers.
3. **Mindset:** **4-World Realm Switcher** (`Clearing | Grove | Homestead | Valley`) persisting via `setSanctuaryWorld`, **Bhagavad Gita Wisdom Constellation** (6 floating frosted bubbles illuminating an *Instrument Serif* reading card with practical understanding & Strength Action), compact **Reading Session** card (`+15m`, `+10p`, editable title & articles), prominent **`Start Antigravity Session`** CTA (copies live `buildAntigravitySessionBrief`), and collapsed **`Past Reflections & GDocs Sync`** drawer retaining 100% of Bear journaling, archive, lens affinity, and agentic image inbox features.
4. **Arcs:** Header `Arcs` *Growth* + `View World` eye pill + `Xh TOTAL`, **Apple Watch Concentric Activity Rings** (`Academics & DSA`, `Commitments`, `Vitality / Gym`), clearly labeled **`HOURS DEVOTED`** stacked bar graph (`8h / 4h / 0h` Y-axis ticks & dashed gridlines), 3 Priority Objective cards with `+ Add Objective`, single-line Vestaboard **`SUNSETS`** split-flap strip, and collapsed `Milestones, Guardrails & .ics Import` drawer.
5. **System:** Quiet 4-row translucent glass accordion menu (`Cloud Sync & Pairing`, `Schedule & Free Blocks`, `Antigravity & MCP Bridge`, `iOS Kit, Preferences & Vault`) preserving 100% of Cloud Sync, QR pairing, Timetable, MCP/Patch, Scriptable, Sound/Theme, and Backup/Restore.

---

## 8. Dual-Engine Living Sanctuary (Path B Depth Parallax + Path A 3D Orbit Island)

- **Path B — Live WebGL1 Depth-Map Parallax (`src/sanctuary_depth.js`):**
  - Zero-dependency `<canvas id="sanctuary-depth-canvas">` rendering 4 photorealistic 9:16 plates (`780×1688`) paired with smooth grayscale depth maps (`*_depth.jpg`, `390×844`).
  - `1.07x` overscan + clamped UV coords, smooth crossfade across worlds, 9-tap disc bokeh blur (bypassed cleanly to sharp single tap when `View World` reveals Depth Cinema), GPU golden fireflies scaled by `tendedToday`, dusk/paper twilight scrim, pointer/swipe/tilt parallax, `dpr <= 1.5`, auto-pause on `document.hidden` / `prefers-reduced-motion`, and seamless fallback to dual `<img>` layers if WebGL is unavailable.
- **Path A — Strictly Lazy-Loaded 3D Orbit Island (`src/sanctuary_3d.js` + `vendor/three/*`):**
  - Official Three.js `0.170.0` ES modules bundled offline with zero bare `'three'` specifiers, zero Draco WASM, and zero runtime CDN URLs.
  - Dynamically imported ONLY when the user taps **`3D Island`** inside `Arcs -> View World`; loads `./assets/models/sanctuary_island.glb` (Japanese-Himalayan Cedar Island with `tree_stage_1..4`, cedar farmhouse shoji glow, brook, garden, toro lanterns, animals, couple & child, and dusk clouds).
  - Full 360° damped `OrbitControls` (clamped polar angle), golden-hour `ACESFilmicToneMapping` lighting, 3D firefly particle system, live QuestOS metric binding, `Reset` camera button, and complete GPU/DOM `dispose()` on exit or tab switch.
- **Service Worker (`quest-os-v4-depth-3d`):** Precaches `sanctuary_depth.js` + the 4 tiny depth maps (`*_depth.jpg`); lazy-caches `vendor/three/*`, `sanctuary_3d.js`, and `sanctuary_island.glb` on first use.

## v5 — Interactive Blender-Baked Minecraft Voxel Farmhouse Sanctuary & Side-by-Side World UI
- **Authoring & Baking Pipeline (`ai-os/scripts/build_questos_sanctuary_3d.py`, Blender `5.3.0`):**
  - Procedural `256×256` (`16×16` tiles × `16px`) Minecraft Dungeons-style PBR pixel-art atlas (`VoxelAlbedo`, `VoxelORM`, `VoxelNormal`, `VoxelEmissive`) with `Closest` / glTF `NEAREST` (`9728`) sampler enforcement and tile-border UV inset.
  - **Dual-UV Cycles AO Lightmap Baking:** `TEXCOORD_0` carries crisp pixel-art UVs while `TEXCOORD_1` (`UVLightMap`) packs static architecture into a non-overlapping `3×2` atlas baked via multi-core Cycles CPU (`24` samples, `OPENIMAGEDENOISE`, `1024×1024`; headless Metal bypassed in Blender 5.3.0) and wired to `glTF Material Output -> Occlusion`.
  - **Physical Sky IBL Panoramas:** Blender `5.3.0` Cycles `MULTIPLE_SCATTERING` sky renders `sky_dusk_env.jpg` & `sky_day_env.jpg` (`1024×512` equirectangular JPEGs) for true Three.js `PMREMGenerator` environment lighting & backdrop sky dome.
  - **Hierarchical Anatomical Pivot Rigging:** Couple (`char_mohnish`, `char_partner`) + 2 children (`char_child_1`, `char_child_2`), 2 horses (`chestnut`, `golden`), 5 coop chickens, 1 shepherd dog, 2 meadow sheep, rotating `barn_windmill_rotor`, UV-clamped micro-beveled architectural timbers/cobble, oak pillar top caps, 14-cluster cloud sea, and lifting/fading `house_roof_cutaway`.
- **Real-Time Physics & PBR Engine (`src/sanctuary_3d.js`):**
  - Cycles equirectangular **PMREMGenerator IBL** (`scene.environment`) + `ACESFilmicToneMapping` + twilight starfield + drifting golden fireflies + soft shadows + warm hearth/barn point lights.
  - **3-Layer 60 FPS `dt`-integrated particle physics (`InstancedMesh`):** soft translucent turbulent curling chimney smoke, genuine 3D stepped **Minecraft pixel-art hearts**, and crisp water/feed/ember bursts.
  - **Autonomous life sim:** roaming couple & playful children outdoors (with soft actor-to-actor separation physics) + cozy doorway-guided interior gathering when `house` cutaway opens; grazing horses, pecking chickens, wagging shepherd dog, meadow sheep, wet/dry soil sheen, and swaying crops.
- **Responsive Side-by-Side Floating Glass UI (`>= 768px` iPad & Mac):**
  - Live interactive 3D Farmhouse fills the viewport beside a floating translucent Liquid Glass QuestOS window (`364px` on iPad `768–1099px`, `412px` on Mac `>= 1100px`), with `camera.setViewOffset` optical centering and a collapsible `Hide`/`Panel` toggle.
  - Mobile (`< 768px`) keeps fast default cards with 1-tap `Farm 3D` entry and clean WebGL disposal on `Cards`.
- **Whole-App-in-World Care Loop (`src/model.js`):**
  - Study/Focus sessions & cleared objectives earn **Water Drops** (`waterSanctuaryPlants`, `+15 XP` Academics).
  - Completed quests & objectives earn **Barn Feed** (`feedSanctuaryAnimals`, `+15 XP` Commitments) unlocking the Dappled Stallion & Meadow Sheep.
  - Vitality habits, reading & shutdown earn **Hearth Sparks** (`nurtureFamilyHearth`, `+20 XP` Vitality, leveling **Family Love** inside the cutaway farmhouse).
- **Service Worker:** bumped to `quest-os-v5-blender-cycles-ibl` (precaching both Cycles sky IBL panoramas).
