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

import server as qserver  # noqa: E402

# Minimal valid 1x1 transparent PNG bytes
TINY_PNG_BYTES = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
)


class _MockSocket:
    """In-memory socket that feeds raw HTTP bytes to BaseHTTPRequestHandler."""

    def __init__(self, raw_request: bytes) -> None:
        self._rfile = io.BytesIO(raw_request)
        self._wfile = io.BytesIO()

    def makefile(self, mode: str, *args, **kwargs):
        if "b" in mode and "w" in mode:
            return self._wfile
        return self._rfile

    def sendall(self, data: bytes) -> None:
        self._wfile.write(data)

    def close(self) -> None:
        pass

    @property
    def response_bytes(self) -> bytes:
        return self._wfile.getvalue()


class _DummyServer:
    server_address = ("127.0.0.1", 8765)


def _dispatch_request_raw(handler_cls, method: str, path: str, body=None):
    payload = json.dumps(body).encode("utf-8") if body is not None else b""
    lines = [
        f"{method} {path} HTTP/1.1",
        "Host: 127.0.0.1:8765",
        "Connection: close",
    ]
    if body is not None:
        lines.append("Content-Type: application/json")
        lines.append(f"Content-Length: {len(payload)}")
    raw_req = ("\r\n".join(lines) + "\r\n\r\n").encode("utf-8") + payload

    sock = _MockSocket(raw_req)
    handler_cls(sock, ("127.0.0.1", 54321), _DummyServer())

    raw_resp = sock.response_bytes
    head, _, resp_body = raw_resp.partition(b"\r\n\r\n")
    head_lines = head.decode("iso-8859-1").split("\r\n")
    status_code = int(head_lines[0].split(" ", 2)[1])
    headers = {}
    for line in head_lines[1:]:
        if ":" in line:
            k, v = line.split(":", 1)
            headers[k.strip()] = v.strip()
    return status_code, resp_body, headers


def _dispatch_request(handler_cls, method: str, path: str, body=None):
    code, raw_body, headers = _dispatch_request_raw(handler_cls, method, path, body)
    return code, raw_body.decode("utf-8", errors="replace"), headers


class TestQuestOSServer(unittest.TestCase):
    def setUp(self) -> None:
        self.tmpdir = Path(tempfile.mkdtemp(prefix="questos_srv_v2_"))
        self.state_path = self.tmpdir / "state.json"
        shutil.copy2(SEED_STATE, self.state_path)
        self.store = qserver.StateStore(self.state_path)
        self.handler_cls = qserver.make_handler(APP_DIR, self.store, gdocs_bin="")

    def tearDown(self) -> None:
        shutil.rmtree(self.tmpdir, ignore_errors=True)

    def _req(self, method: str, path: str, body=None):
        return _dispatch_request(self.handler_cls, method, path, body)

    def test_static_fonts_and_health(self) -> None:
        code, body, headers = self._req("GET", "/")
        self.assertEqual(code, 200)
        self.assertIn("QuestOS", body)
        self.assertIn("text/html", headers.get("Content-Type", ""))

        # Verify self-hosted WOFF2 font MIME type
        font_file = APP_DIR / "fonts" / "DepartureMono-Regular.woff2"
        if font_file.is_file():
            code, raw_bytes, headers = _dispatch_request_raw(
                self.handler_cls, "GET", "/fonts/DepartureMono-Regular.woff2"
            )
            self.assertEqual(code, 200)
            self.assertEqual(headers.get("Content-Type"), "font/woff2")
            self.assertTrue(raw_bytes.startswith(b"wOF2"))

        code, body, headers = self._req("GET", "/api/health")
        self.assertEqual(code, 200)
        self.assertEqual(headers.get("Cache-Control"), "no-store")
        payload = json.loads(body)
        self.assertTrue(payload["ok"])
        self.assertTrue(payload["stateExists"])
        self.assertEqual(payload["version"], "2.0")

    def test_get_put_state_refreshes_context_and_journal(self) -> None:
        code, body, _ = self._req("GET", "/api/state")
        self.assertEqual(code, 200)
        state = json.loads(body)
        state["profile"]["theme"] = "light"
        state["journalEntries"] = [
            {
                "id": "jr_test_1",
                "date": "2026-12-24",
                "title": "Quiet Morning Clarity",
                "body": "Focused deeply on DSA before campus noise kicked in.",
                "minorChanges": ["Leave phone in hostel desk during morning LHC gap"],
                "whatBotheredMe": "Minor timetable shuffle",
                "inMyControl": "My preparation block",
                "outsideMyControl": "Room changes",
                "philosophyLenses": ["stoicism", "vedanta_gita"],
            }
        ]

        code, body, _ = self._req("PUT", "/api/state", state)
        self.assertEqual(code, 200)

        code, body, _ = self._req("GET", "/api/state")
        self.assertEqual(json.loads(body)["profile"]["theme"], "light")

        # Verify derived Markdown artifacts were written automatically
        ctx_path = self.tmpdir / "antigravity_context.md"
        day_md = self.tmpdir / "journal" / "2026-12-24.md"
        full_md = self.tmpdir / "journal" / "QuestOS_Stoic_Journal_Full.md"
        self.assertTrue(ctx_path.is_file())
        self.assertTrue(day_md.is_file())
        self.assertTrue(full_md.is_file())
        self.assertIn("Quiet Morning Clarity", full_md.read_text(encoding="utf-8"))
        self.assertIn("Leave phone in hostel desk", ctx_path.read_text(encoding="utf-8"))

    def test_patch_v1_v2_and_rollback(self) -> None:
        code, orig_body, _ = self._req("GET", "/api/state")
        orig_state = json.loads(orig_body)
        orig_xp = orig_state["profile"]["totalXP"]
        orig_events = len(orig_state.get("calendarEvents") or [])

        patch = {
            "schema": "questos_patch_v2",
            "targetDate": "2026-12-26",
            "coachNote": "Gentle pacing after travel.",
            "setShield": "rest_reset",
            "setContextMode": "recovery",
            "addQuests": [
                {
                    "title": "8h Recovery Sleep",
                    "tier": "vitality",
                    "pillar": "vitality",
                    "xp": 60,
                    "timeSlot": "night",
                    "durationMin": 480,
                }
            ],
            "addCalendarEvents": [
                {
                    "title": "Extra COL1101 Tutorial",
                    "date": "2026-12-26",
                    "startTime": "15:00",
                    "durationMin": 60,
                    "anchored": True,
                    "pillar": "academics",
                    "remindDaysBefore": 2,
                }
            ],
            "addJournalEntries": [
                {
                    "date": "2026-12-26",
                    "title": "Patch Journal Note",
                    "body": "Protected sleep and kept evening quiet.",
                    "philosophyLenses": ["stoicism"],
                }
            ],
            "updateUiPreferences": {"theme": "light"},
        }
        code, body, headers = self._req("POST", "/api/patch", patch)
        self.assertEqual(code, 200)
        self.assertEqual(headers.get("Cache-Control"), "no-store")
        res = json.loads(body)
        self.assertTrue(res["ok"])
        self.assertEqual(res["state"]["profile"]["totalXP"], orig_xp + 50)
        self.assertEqual(res["state"]["profile"]["contextMode"], "recovery")
        self.assertEqual(res["state"]["profile"]["theme"], "light")
        self.assertEqual(len(res["state"]["calendarEvents"]), orig_events + 1)

        # Rollback restores pre-patch XP, events, theme, and removes new log
        code, body, _ = self._req("POST", "/api/rollback")
        self.assertEqual(code, 200)
        reverted = json.loads(body)["state"]
        self.assertEqual(reverted["profile"]["totalXP"], orig_xp)
        self.assertEqual(len(reverted.get("calendarEvents") or []), orig_events)
        self.assertNotIn("2026-12-26", reverted["dailyLogs"])

    def test_upload_image_and_serve_media(self) -> None:
        b64 = "data:image/png;base64," + base64.b64encode(TINY_PNG_BYTES).decode("ascii")
        code, body, headers = self._req(
            "POST",
            "/api/upload-image",
            {
                "filename": "../weird/Whiteboard Notice!.png",
                "mimeType": "image/png",
                "dataBase64": b64,
                "caption": "COL1101 extra tutorial room LH-114",
                "date": "2026-12-24",
            },
        )
        self.assertEqual(code, 200)
        self.assertEqual(headers.get("Cache-Control"), "no-store")
        res = json.loads(body)
        self.assertTrue(res["ok"])
        item = res["item"]
        self.assertTrue(item["url"].startswith("/media/"))
        self.assertNotIn("..", item["filename"])
        self.assertTrue(Path(item["path"]).is_file())

        # Serve uploaded image via GET /media/<filename>
        code, raw_bytes, m_headers = _dispatch_request_raw(self.handler_cls, "GET", item["url"])
        self.assertEqual(code, 200)
        self.assertEqual(m_headers.get("Content-Type"), "image/png")
        self.assertEqual(raw_bytes, TINY_PNG_BYTES)

        # Context file should now reference the pending inbox image
        ctx_text = (self.tmpdir / "antigravity_context.md").read_text(encoding="utf-8")
        self.assertIn("COL1101 extra tutorial room LH-114", ctx_text)

    def test_upload_image_validation_rejects_bad_inputs(self) -> None:
        # Unsupported MIME
        code, body, _ = self._req(
            "POST",
            "/api/upload-image",
            {
                "filename": "evil.html",
                "mimeType": "text/html",
                "dataBase64": base64.b64encode(b"<html></html>").decode("ascii"),
            },
        )
        self.assertEqual(code, 400)
        self.assertIn("error", json.loads(body))

        # Oversized (>8MB)
        big_b64 = base64.b64encode(b"\x00" * (8 * 1024 * 1024 + 16)).decode("ascii")
        code, body, _ = self._req(
            "POST",
            "/api/upload-image",
            {
                "filename": "huge.png",
                "mimeType": "image/png",
                "dataBase64": big_b64,
            },
        )
        self.assertEqual(code, 400)
        self.assertIn("exceeds", json.loads(body)["error"].lower())

    def test_journal_sync_gdocs_fallback_and_mock_cli(self) -> None:
        # Offline / missing CLI fallback
        code, body, _ = self._req("POST", "/api/journal/sync-gdocs")
        self.assertEqual(code, 200)
        res = json.loads(body)
        self.assertTrue(res["ok"])
        self.assertEqual(res["mode"], "local_markdown_ready")
        self.assertTrue(Path(res["markdownPath"]).is_file())
        self.assertIsNone(res["gdocUrl"])

        # Mocked signed-in gdocs CLI
        def fake_cli(cmd, timeout):
            if "auth" in cmd:
                return 0, "Authenticated as mohnish@example.com", ""
            if "import-md" in cmd:
                return 0, json.dumps({"documentId": "doc_abc123", "url": "https://docs.google.com/document/d/doc_abc123/edit"}), ""
            return 1, "", "unexpected"

        mocked_handler = qserver.make_handler(APP_DIR, self.store, gdocs_cli_runner=fake_cli, gdocs_bin="/usr/bin/gdocs")
        code, body, _ = _dispatch_request(mocked_handler, "POST", "/api/journal/sync-gdocs", {"title": "My Stoic Journal"})
        self.assertEqual(code, 200)
        res = json.loads(body)
        self.assertTrue(res["ok"])
        self.assertEqual(res["mode"], "gdocs_synced")
        self.assertEqual(res["gdocUrl"], "https://docs.google.com/document/d/doc_abc123/edit")
        self.assertEqual(res["gdocId"], "doc_abc123")

    def test_context_and_widget_endpoints(self) -> None:
        # Add an extra tutorial 2 days ahead so reminder appears in widget & context
        state = self.store.read()
        state["dailyLogs"]["2026-12-24"]["pulse"]["stressTag"] = "personal_family"
        state["calendarEvents"].append({
            "id": "ev_tut_1",
            "title": "Extra COL1101 Tutorial",
            "date": "2026-12-26",
            "startTime": "15:00",
            "endTime": "16:00",
            "durationMin": 60,
            "anchored": True,
            "pillar": "academics",
            "remindDaysBefore": 2,
        })
        self.store.write(state)

        code, body, headers = self._req("GET", "/api/context?date=2026-12-24")
        self.assertEqual(code, 200)
        self.assertEqual(headers.get("Cache-Control"), "no-store")
        ctx = json.loads(body)
        self.assertTrue(ctx["ok"])
        self.assertIn("Extra COL1101 Tutorial", ctx["markdown"])
        # Privacy check: stressTag must never appear in compiled context
        self.assertNotIn("personal_family", ctx["markdown"])

        code, body, headers = self._req("GET", "/api/widget?date=2026-12-24")
        self.assertEqual(code, 200)
        self.assertEqual(headers.get("Cache-Control"), "no-store")
        w = json.loads(body)
        for key in ("date", "contextMode", "momentumScore", "nextBlock", "activeReminders", "sunsets", "heatmap7d", "dailyPrompt"):
            self.assertIn(key, w)
        self.assertEqual(w["date"], "2026-12-24")
        self.assertEqual(len(w["heatmap7d"]), 7)
        self.assertTrue(any(r["title"] == "Extra COL1101 Tutorial" and r["daysUntil"] == 2 for r in w["activeReminders"]))

    def test_malformed_patch_returns_400(self) -> None:
        code, body, _ = self._req("POST", "/api/patch", {"schema": "bad", "targetDate": "nope"})
        self.assertEqual(code, 400)
        self.assertIn("error", json.loads(body))

    def test_path_traversal_blocked(self) -> None:
        code, _, _ = self._req("GET", "/../../etc/passwd")
        self.assertIn(code, (403, 404))
        code, _, _ = self._req("GET", "/media/../state.json")
        self.assertIn(code, (403, 404))
        code, _, _ = self._req("GET", "/media/..%2Fstate.json")
        self.assertIn(code, (403, 404))


if __name__ == "__main__":
    unittest.main()
