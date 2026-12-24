# QuestOS v2 — Antigravity & Claude Desktop MCP Setup (1-Minute Guide)

QuestOS v2 ships with a **zero-dependency, pure Python 3.9+ Model Context Protocol (`stdio` JSON-RPC 2.0) server** (`mcp_server.py`) so Antigravity (or Claude Desktop) can read and modify every part of your OS—tasks, anchored tutorials with advance reminders, spontaneous college detours, campus gap matching, Stoic/Bear journal entries, Google Docs sync, snapped inbox images, sunsets, focus sessions, and UI preferences—without touching scripts manually.

---

## 1. Register `quest-os` in Antigravity / Claude Desktop

Add this entry to your MCP config (`~/.gemini/antigravity/mcp_config.json` for Antigravity or `~/Library/Application Support/Claude/claude_desktop_config.json` for Claude Desktop):

```json
{
  "mcpServers": {
    "quest-os": {
      "command": "python3",
      "args": [
        "/Users/apple/Desktop/AI OS/ai-os/apps/quest_os/mcp_server.py"
      ],
      "env": {
        "QUESTOS_STATE_PATH": "/Users/apple/Desktop/AI OS/ai-os/data/quest_os/state.json"
      }
    }
  }
}
```

Restart Antigravity (or reload MCP servers). No `pip install`, no virtualenv, no background daemon needed for MCP!

---

## 2. Start the Local Bridge (for Browser PWA + iPhone 16 Widgets/Shortcuts)

Run on your Mac whenever you want live sync with the PWA, iPhone Scriptable widget, or Apple Shortcuts:

```bash
python3 "/Users/apple/Desktop/AI OS/ai-os/apps/quest_os/server.py" --lan --port 8765
```

- **Hosted PWA (Mac + iPad + iPhone 16):** `https://mohnishbansaliitd-projects.github.io/quest-os/`
- **Private Cloud Sync Repo:** `mohnishbansaliitd-projects/quest-os-data` (`quest-os-state.json`, private)
- **Mac Local Bridge PWA:** `http://127.0.0.1:8765`
- **iPhone Widget API:** `http://<YOUR_MAC_LAN_IP>:8765/api/widget`
- **Live Antigravity Context File:** `/Users/apple/Desktop/AI OS/ai-os/data/quest_os/antigravity_context.md` (auto-updated on every PWA save, patch, cloud sync, image upload, or MCP tool call!)

---

## 3. Enable One-Tap Google Docs Journal Sync (Optional)

Local Markdown files are **always** written automatically to:
- `ai-os/data/quest_os/journal/YYYY-MM-DD.md`
- `ai-os/data/quest_os/journal/QuestOS_Stoic_Journal_Full.md`

To push directly to a Google Doc via the installed `gdocs` CLI, sign in once:

```bash
gdocs auth login
```

Then click **Sync to Google Doc** in the Journal tab or ask Antigravity to run `questos_sync_journal_to_gdocs`. If you are offline or not signed in, QuestOS stays 100% functional and updates your local Markdown archive cleanly (`mode: "local_markdown_ready"`).

---

## 4. Exposed MCP Resources & Tools

### MCP Resources (2)
| URI | MIME Type | Purpose |
| --- | --- | --- |
| `questos://context` | `text/markdown` | Live personal context snapshot (`antigravity_context.md`) |
| `questos://state` | `application/json` | Full canonical `state.json` |

### MCP Tools (19)
1. `questos_get_context` — Live personal context snapshot & summary
2. `questos_get_state` — Read full state or a single slice (`today`, `calendar`, `journal`, `sunsets`, `inboxMedia`, etc.)
3. `questos_quick_capture` — Natural-language capture (e.g. *"Extra COL1101 tutorial 2026-12-26 15:00 remind 2d"*)
4. `questos_manage_task` — Add, update, complete, uncomplete, zero-guilt slip, defer, or delete tasks
5. `questos_add_calendar_event` — Add/update/delete anchored or flex events with `remind_days_before`
6. `questos_log_spontaneous_detour` — Log a spontaneous outing/coffee/walk and ripple only flex blocks
7. `questos_match_campus_gaps` — Match open 40–100m campus windows to backlog quests + 20m friend debrief
8. `questos_switch_context_mode` — Switch `normal` / `exam_crunch` / `travel` / `recovery`
9. `questos_log_checkin` — Log 2-tap Emotion & Bandwidth check-in + Dichotomy of Control
10. `questos_add_journal_entry` — Add/update Bear-style brain dump, 1–2 micro-improvements, and Philosophy/Dharma lenses
11. `questos_search_journal` — Search local journal by keyword, philosophy lens, or date range
12. `questos_sync_journal_to_gdocs` — Regenerate Markdown archive & push to Google Docs
13. `questos_list_inbox_images` — List snapped inbox photos with absolute file paths for Antigravity vision
14. `questos_resolve_inbox_image` — Mark an inbox photo resolved & save agent discussion notes
15. `questos_manage_sunset` — List/add/update/delete hard commitment sunsets (`PL Capital`, `Prof Research`, `BSP`)
16. `questos_focus_session` — Log Opal Focus Sanctuary sessions (`25m`/`50m`/`flow`) & distraction intercepts
17. `questos_run_review` — Run Daily or Weekly Arc Review (momentum, friction insights, scope-creep guardrails)
18. `questos_update_ui_preferences` — Toggle Opal Dark / Are.na Light theme, sound, Week A/B parity, or clock shift
19. `questos_cloud_sync` — Pull, push, or CRDT-lite merge-sync `state.json` <-> private repo `mohnishbansaliitd-projects/quest-os-data` (`quest-os-state.json`) via `gh api` & refresh `antigravity_context.md`

---

## 5. Quick Smoke Test

```bash
python3 -m unittest \
  "ai-os/apps/quest_os/tests/test_server.py" \
  "ai-os/apps/quest_os/tests/test_mcp.py" -v
```
