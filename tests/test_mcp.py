import base64
import io
import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

APP_DIR = Path(__file__).resolve().parents[1]
SEED_STATE = APP_DIR.parents[1] / "data" / "quest_os" / "state.json"
sys.path.insert(0, str(APP_DIR))

import mcp_server  # noqa: E402
import server as qserver  # noqa: E402

EXPECTED_TOOLS = {
    "questos_get_context",
    "questos_get_state",
    "questos_quick_capture",
    "questos_manage_task",
    "questos_add_calendar_event",
    "questos_log_spontaneous_detour",
    "questos_match_campus_gaps",
    "questos_switch_context_mode",
    "questos_log_checkin",
    "questos_add_journal_entry",
    "questos_search_journal",
    "questos_sync_journal_to_gdocs",
    "questos_list_inbox_images",
    "questos_resolve_inbox_image",
    "questos_manage_sunset",
    "questos_focus_session",
    "questos_run_review",
    "questos_update_ui_preferences",
    "questos_cloud_sync",
}

TINY_PNG_B64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="


class TestQuestOSMCPServer(unittest.TestCase):
    def setUp(self) -> None:
        self.tmpdir = Path(tempfile.mkdtemp(prefix="questos_mcp_"))
        self.state_path = self.tmpdir / "state.json"
        shutil.copy2(SEED_STATE, self.state_path)
        self.store = qserver.StateStore(self.state_path)
        self.mcp = mcp_server.QuestOSMCPServer(self.store, gdocs_bin="")

    def tearDown(self) -> None:
        shutil.rmtree(self.tmpdir, ignore_errors=True)

    def _stdio_roundtrip(self, messages):
        raw_in = "\n".join(m if isinstance(m, str) else json.dumps(m) for m in messages) + "\n"
        in_buf = io.StringIO(raw_in)
        out_buf = io.StringIO()
        self.mcp.serve_stdio(in_buf, out_buf)
        lines = [line for line in out_buf.getvalue().splitlines() if line.strip()]
        return [json.loads(line) for line in lines]

    def _call_tool(self, name: str, arguments=None, server_inst=None):
        srv = server_inst or self.mcp
        in_buf = io.StringIO(json.dumps({
            "jsonrpc": "2.0",
            "id": 1,
            "method": "tools/call",
            "params": {"name": name, "arguments": arguments or {}},
        }) + "\n")
        out_buf = io.StringIO()
        srv.serve_stdio(in_buf, out_buf)
        resp = json.loads(out_buf.getvalue().strip())
        self.assertNotIn("error", resp, f"JSON-RPC error on {name}: {resp}")
        result = resp["result"]
        payload = json.loads(result["content"][0]["text"])
        return result["isError"], payload

    def test_mcp_protocol_handshake_resources_and_tools_list(self) -> None:
        responses = self._stdio_roundtrip([
            {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2024-11-05"}},
            {"jsonrpc": "2.0", "method": "notifications/initialized"},
            {"jsonrpc": "2.0", "id": 2, "method": "ping"},
            {"jsonrpc": "2.0", "id": 3, "method": "tools/list"},
            {"jsonrpc": "2.0", "id": 4, "method": "resources/list"},
            {"jsonrpc": "2.0", "id": 5, "method": "resources/read", "params": {"uri": "questos://context"}},
            {"jsonrpc": "2.0", "id": 6, "method": "resources/read", "params": {"uri": "questos://state"}},
            "{invalid json",
            {"jsonrpc": "2.0", "id": 7, "method": "unknown/method"},
        ])

        # Notification emits no response, so 8 responses for 9 messages
        self.assertEqual(len(responses), 8)
        self.assertEqual(responses[0]["result"]["protocolVersion"], "2024-11-05")
        self.assertEqual(responses[1]["result"], {})

        tools = responses[2]["result"]["tools"]
        self.assertEqual(len(tools), 19)
        self.assertEqual({t["name"] for t in tools}, EXPECTED_TOOLS)

        resources = responses[3]["result"]["resources"]
        self.assertEqual({r["uri"] for r in resources}, {"questos://context", "questos://state"})

        ctx_contents = responses[4]["result"]["contents"]
        self.assertEqual(ctx_contents[0]["mimeType"], "text/markdown")
        self.assertIn("QuestOS v2", ctx_contents[0]["text"])

        state_contents = responses[5]["result"]["contents"]
        self.assertEqual(state_contents[0]["mimeType"], "application/json")
        self.assertIn("profile", json.loads(state_contents[0]["text"]))

        self.assertEqual(responses[6]["error"]["code"], -32700)
        self.assertEqual(responses[7]["error"]["code"], -32601)

    def test_context_state_and_quick_capture_tools(self) -> None:
        is_err, ctx = self._call_tool("questos_get_context", {"date": "2026-12-24"})
        self.assertFalse(is_err)
        self.assertTrue(ctx["ok"])
        self.assertIn("Momentum Score", ctx["markdown"])

        is_err, st = self._call_tool("questos_get_state", {"section": "today", "date": "2026-12-24"})
        self.assertFalse(is_err)
        self.assertEqual(st["date"], "2026-12-24")

        # Natural-language capture -> anchored event with 2-day reminder
        is_err, cap_ev = self._call_tool(
            "questos_quick_capture",
            {"text": "Extra COL1101 tutorial 2026-12-26 15:00 remind 2d", "refDate": "2026-12-24"},
        )
        self.assertFalse(is_err)
        self.assertEqual(cap_ev["kind"], "calendar_event")
        self.assertTrue(cap_ev["event"]["anchored"])
        self.assertEqual(cap_ev["event"]["remindDaysBefore"], 2)
        self.assertTrue(any(r["id"] == cap_ev["event"]["id"] for r in cap_ev["activeReminders"]))

        # Natural-language capture -> quest
        is_err, cap_q = self._call_tool(
            "questos_quick_capture",
            {"text": "DSA Graphs 90m tomorrow 10am #academics", "refDate": "2026-12-24"},
        )
        self.assertFalse(is_err)
        self.assertEqual(cap_q["kind"], "quest")
        self.assertEqual(cap_q["date"], "2026-12-25")
        self.assertEqual(cap_q["quest"]["pillar"], "academics")
        self.assertEqual(cap_q["quest"]["durationMin"], 90)

    def test_manage_task_lifecycle(self) -> None:
        is_err, added = self._call_tool(
            "questos_manage_task",
            {"action": "add", "date": "2026-12-24", "title": "Read Seneca Letter 12", "pillar": "philosophy", "tier": "main", "durationMin": 30},
        )
        self.assertFalse(is_err)
        qid = added["quest"]["id"]

        is_err, upd = self._call_tool("questos_manage_task", {"action": "update", "date": "2026-12-24", "id": qid, "durationMin": 40})
        self.assertFalse(is_err)
        self.assertEqual(upd["quest"]["durationMin"], 40)

        is_err, done = self._call_tool("questos_manage_task", {"action": "complete", "date": "2026-12-24", "id": qid})
        self.assertFalse(is_err)
        self.assertTrue(done["quest"]["completed"])

        is_err, undone = self._call_tool("questos_manage_task", {"action": "uncomplete", "date": "2026-12-24", "id": qid})
        self.assertFalse(is_err)
        self.assertFalse(undone["quest"]["completed"])

        is_err, slipped = self._call_tool(
            "questos_manage_task",
            {"action": "slip", "date": "2026-12-24", "id": qid, "frictionTag": "wrong_slot", "slipNote": "Try morning"},
        )
        self.assertFalse(is_err)
        self.assertTrue(slipped["quest"]["slipped"])

        is_err, deferred = self._call_tool(
            "questos_manage_task",
            {"action": "defer", "date": "2026-12-24", "id": qid, "toDate": "2026-12-25"},
        )
        self.assertFalse(is_err)
        self.assertEqual(deferred["toDate"], "2026-12-25")

        is_err, deleted = self._call_tool("questos_manage_task", {"action": "delete", "date": "2026-12-25", "id": qid})
        self.assertFalse(is_err)
        self.assertEqual(deleted["removed"]["id"], qid)

    def test_calendar_detour_and_campus_gaps(self) -> None:
        # Add an anchored class (14:00-15:00) and a flex block (15:15-16:15)
        is_err, anchored = self._call_tool(
            "questos_add_calendar_event",
            {
                "title": "COL1101 Extra Tutorial",
                "date": "2026-12-24",
                "startTime": "14:00",
                "durationMin": 60,
                "anchored": True,
                "remind_days_before": 2,
                "refDate": "2026-12-24",
            },
        )
        self.assertFalse(is_err)
        self.assertTrue(anchored["reminderFiringNow"])

        is_err, flex = self._call_tool(
            "questos_add_calendar_event",
            {
                "title": "Flex Reading Block",
                "date": "2026-12-24",
                "startTime": "15:15",
                "durationMin": 60,
                "anchored": False,
                "pillar": "philosophy",
            },
        )
        self.assertFalse(is_err)

        # Log spontaneous coffee detour overlapping flex block (15:00-15:45)
        is_err, detour = self._call_tool(
            "questos_log_spontaneous_detour",
            {"title": "Coffee with friends", "date": "2026-12-24", "startTime": "15:00", "durationMin": 45},
        )
        self.assertFalse(is_err)
        self.assertEqual(len(detour["shiftedFlexBlocks"]), 1)
        self.assertEqual(detour["shiftedFlexBlocks"][0]["to"], "15:45")
        self.assertIn("COL1101 Extra Tutorial", detour["anchoredUntouched"])

        # Verify anchored class stayed at 14:00
        state = self.store.read()
        anc = next(e for e in state["calendarEvents"] if e["id"] == anchored["event"]["id"])
        self.assertEqual(anc["startTime"], "14:00")

        # Match campus gaps and verify 20m social debrief suggestion exists
        is_err, gaps = self._call_tool("questos_match_campus_gaps", {"date": "2026-12-24"})
        self.assertFalse(is_err)
        self.assertGreater(gaps["gapCount"], 0)
        first_suggestions = gaps["gaps"][0]["suggestions"]
        self.assertTrue(any("20m short debrief with a friend" in s["title"] for s in first_suggestions))

    def test_context_mode_checkin_journal_search_and_gdocs(self) -> None:
        is_err, mode_res = self._call_tool("questos_switch_context_mode", {"mode": "exam_crunch", "date": "2026-12-24"})
        self.assertFalse(is_err)
        self.assertEqual(mode_res["contextMode"], "exam_crunch")
        self.assertEqual(mode_res["mainCap"], 3)

        is_err, chk = self._call_tool(
            "questos_log_checkin",
            {
                "date": "2026-12-24",
                "energyLevel": "steady",
                "stateWord": "Composed",
                "sleep": "7h",
                "inMyControl": "My DSA practice block",
                "outsideMyControl": "Campus noise",
            },
        )
        self.assertFalse(is_err)
        self.assertEqual(chk["checkin"]["capacityPct"], 80)

        is_err, jr = self._call_tool(
            "questos_add_journal_entry",
            {
                "date": "2026-12-24",
                "title": "Dharma & Deep Work",
                "body": "Stayed calm despite extra tutorial notice and wrapped DSA before 7:30 PM.",
                "minorChanges": ["Start first 25m block before opening WhatsApp"],
                "whatBotheredMe": "Last-minute class shift",
                "inMyControl": "My schedule buffer",
                "outsideMyControl": "TA announcement timing",
                "philosophyLenses": ["stoicism", "vedanta_gita"],
            },
        )
        self.assertFalse(is_err)
        self.assertTrue(Path(jr["markdownPath"]).is_file())
        self.assertTrue(Path(jr["masterMarkdownPath"]).is_file())

        is_err, found = self._call_tool("questos_search_journal", {"query": "tutorial", "philosophyLens": "stoicism"})
        self.assertFalse(is_err)
        self.assertEqual(found["count"], 1)
        self.assertEqual(found["entries"][0]["title"], "Dharma & Deep Work")

        is_err, sync_fallback = self._call_tool("questos_sync_journal_to_gdocs")
        self.assertFalse(is_err)
        self.assertEqual(sync_fallback["mode"], "local_markdown_ready")

        def fake_cli(cmd, timeout):
            if "auth" in cmd:
                return 0, "Logged in", ""
            return 0, json.dumps({"documentId": "doc_mcp_999"}), ""

        mcp_gdocs = mcp_server.QuestOSMCPServer(self.store, gdocs_cli_runner=fake_cli, gdocs_bin="/usr/bin/gdocs")
        is_err, sync_ok = self._call_tool("questos_sync_journal_to_gdocs", server_inst=mcp_gdocs)
        self.assertFalse(is_err)
        self.assertEqual(sync_ok["mode"], "gdocs_synced")
        self.assertEqual(sync_ok["gdocUrl"], "https://docs.google.com/document/d/doc_mcp_999/edit")

    def test_inbox_images_sunsets_focus_review_and_ui_prefs(self) -> None:
        # Seed an inbox image via server helper
        st = self.store.read()
        img = qserver.save_inbox_image(
            st,
            self.store.data_dir,
            filename="notice.png",
            mime_type="image/png",
            data_base64=TINY_PNG_B64,
            caption="Tutorial timetable notice",
            date_iso="2026-12-24",
        )
        self.store.write(st)

        is_err, listed = self._call_tool("questos_list_inbox_images", {"status": "pending"})
        self.assertFalse(is_err)
        self.assertEqual(listed["count"], 1)
        self.assertEqual(listed["images"][0]["id"], img["id"])

        is_err, resolved = self._call_tool(
            "questos_resolve_inbox_image",
            {"id": img["id"], "agentNotes": "Extracted extra tutorial on Dec 26 15:00"},
        )
        self.assertFalse(is_err)
        self.assertEqual(resolved["item"]["status"], "resolved")

        # Sunsets
        is_err, sun_list = self._call_tool("questos_manage_sunset", {"action": "list", "refDate": "2026-12-24"})
        self.assertFalse(is_err)
        self.assertGreaterEqual(len(sun_list["sunsets"]), 3)

        is_err, sun_upd = self._call_tool(
            "questos_manage_sunset",
            {"action": "update", "id": "sun_pl_capital", "progressPct": 60, "refDate": "2026-12-24"},
        )
        self.assertFalse(is_err)
        self.assertEqual(sun_upd["sunset"]["progressPct"], 60)

        # Focus session + intercept + summary
        is_err, foc = self._call_tool(
            "questos_focus_session",
            {"action": "log_session", "date": "2026-12-24", "mode": "deep_50", "durationMin": 50, "intention": "DSA Trees"},
        )
        self.assertFalse(is_err)
        self.assertEqual(foc["session"]["durationMin"], 50)

        is_err, intr = self._call_tool(
            "questos_focus_session",
            {"action": "log_intercept", "date": "2026-12-24", "trigger": "Checked WhatsApp urge"},
        )
        self.assertFalse(is_err)
        self.assertEqual(intr["todayInterceptCount"], 1)

        is_err, fsum = self._call_tool("questos_focus_session", {"action": "summary", "date": "2026-12-24"})
        self.assertFalse(is_err)
        self.assertEqual(fsum["todayFocusMin"], 50)

        # Arc Review
        is_err, rev = self._call_tool("questos_run_review", {"period": "weekly", "date": "2026-12-24"})
        self.assertFalse(is_err)
        self.assertIn("momentumScore", rev)
        self.assertIn("completionPct", rev)

        # UI Preferences
        is_err, prefs = self._call_tool(
            "questos_update_ui_preferences",
            {"theme": "light", "soundMuted": True, "activeWeekParity": "B", "clockShiftMinutes": 30},
        )
        self.assertFalse(is_err)
        self.assertEqual(prefs["profile"]["theme"], "light")
        self.assertTrue(prefs["profile"]["soundMuted"])
        self.assertEqual(prefs["profile"]["activeWeekParity"], "B")
        self.assertEqual(prefs["profile"]["clockShiftMinutes"], 30)

    def test_cloud_sync_tool_merge_conflict_and_offline_fallback(self) -> None:
        # 1) Offline / missing gh binary graceful fallback
        mcp_offline = mcp_server.QuestOSMCPServer(self.store, gdocs_bin="", gh_bin="")
        is_err, off = self._call_tool("questos_cloud_sync", {"direction": "sync"}, server_inst=mcp_offline)
        self.assertFalse(is_err)
        self.assertFalse(off["ok"])
        self.assertEqual(off["mode"], "offline_or_missing_gh")
        self.assertTrue(off["contextRefreshed"])

        # 2) Mocked GitHub Contents API: remote has an iPhone-captured journal + event; local has a Mac quest
        local_state = self.store.read()
        remote_state = json.loads(json.dumps(local_state))
        remote_state["profile"]["updatedAt"] = "2026-12-25T10:00:00.000Z"
        remote_state["journalEntries"].insert(0, {
            "id": "jr_iphone_1",
            "date": "2026-12-25",
            "title": "iPhone Campus Reflection",
            "body": "Captured on iPhone between LHC lectures.",
            "minorChanges": ["Walk 10m after lunch"],
            "philosophyLenses": ["stoicism"],
            "createdAt": "2026-12-25T09:50:00.000Z",
            "updatedAt": "2026-12-25T09:50:00.000Z",
        })
        remote_state["calendarEvents"].append({
            "id": "ev_ipad_1",
            "title": "iPad Extra Lab Slot",
            "date": "2026-12-28",
            "startTime": "14:00",
            "endTime": "15:00",
            "durationMin": 60,
            "anchored": True,
            "pillar": "academics",
            "remindDaysBefore": 2,
        })

        # Add a local Mac-only quest on 2026-12-24
        local_state["dailyLogs"]["2026-12-24"]["quests"].append({
            "id": "q_mac_only",
            "title": "Mac-Only Local Quest",
            "tier": "main",
            "pillar": "academics",
            "xp": 75,
            "timeSlot": "morning_lhc",
            "durationMin": 60,
            "completed": True,
            "completedAt": "2026-12-24T18:00:00.000Z",
        })
        self.store.write(local_state, refresh_derived=False)

        cloud_blob = {
            "sha": "sha_v1",
            "state": remote_state,
            "puts": 0,
            "fail_first_conflict": True,
        }

        def fake_gh(cmd, input_text, timeout):
            if "-X" in cmd and "PUT" in cmd:
                cloud_blob["puts"] += 1
                if cloud_blob["fail_first_conflict"]:
                    cloud_blob["fail_first_conflict"] = False
                    return 1, "", "gh: HTTP 409 sha does not match"
                body = json.loads(input_text)
                pushed_state = json.loads(base64.b64decode(body["content"]).decode("utf-8"))
                cloud_blob["state"] = pushed_state
                cloud_blob["sha"] = "sha_v2"
                return 0, json.dumps({"content": {"sha": "sha_v2"}}), ""
            # GET
            encoded = base64.b64encode(json.dumps(cloud_blob["state"]).encode("utf-8")).decode("ascii")
            return 0, json.dumps({"sha": cloud_blob["sha"], "content": encoded}), ""

        mcp_cloud = mcp_server.QuestOSMCPServer(
            self.store, gdocs_bin="", gh_cli_runner=fake_gh, gh_bin="/usr/bin/gh"
        )
        is_err, res = self._call_tool("questos_cloud_sync", {"direction": "sync"}, server_inst=mcp_cloud)
        self.assertFalse(is_err)
        self.assertTrue(res["ok"])
        self.assertEqual(res["mode"], "cloud_synced")
        self.assertEqual(res["sha"], "sha_v2")
        self.assertTrue(res["merged"])
        self.assertEqual(cloud_blob["puts"], 2)  # Retried once on 409 conflict!

        # Verify CRDT-lite merge preserved BOTH iPhone/iPad remote items AND Mac local quest
        merged = self.store.read()
        self.assertTrue(any(j["id"] == "jr_iphone_1" for j in merged["journalEntries"]))
        self.assertTrue(any(e["id"] == "ev_ipad_1" for e in merged["calendarEvents"]))
        self.assertTrue(any(q["id"] == "q_mac_only" for q in merged["dailyLogs"]["2026-12-24"]["quests"]))
        # Verify antigravity_context.md refreshed with merged iPhone reflection
        ctx_text = (self.tmpdir / "antigravity_context.md").read_text(encoding="utf-8")
        self.assertIn("iPhone Campus Reflection", ctx_text)


if __name__ == "__main__":
    unittest.main()
