#!/usr/bin/env python3
"""QuestOS v2 — Full Model Context Protocol (MCP) stdio JSON-RPC 2.0 Server.

Implements MCP specification `2024-11-05` over newline-delimited JSON-RPC 2.0
on stdin/stdout using pure Python 3.9+ stdlib (zero external packages).

Exposes:
- 2 MCP Resources: `questos://context` (Markdown) and `questos://state` (JSON)
- 18 real, validated MCP Tools reading/writing `state.json` atomically and
  keeping `antigravity_context.md` + local `journal/*.md` continuously synced.
"""
from __future__ import annotations

import argparse
import base64
import copy
import datetime as dt
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, TextIO, Tuple

# Ensure sibling modules (`server.py`, `gdocs_sync.py`) resolve regardless of cwd
APP_DIR = Path(__file__).resolve().parent
if str(APP_DIR) not in sys.path:
    sys.path.insert(0, str(APP_DIR))

import gdocs_sync  # noqa: E402
import server as qserver  # noqa: E402

PROTOCOL_VERSION = "2024-11-05"
SERVER_INFO = {"name": "questos-mcp", "version": "2.0.0"}

TOOL_DEFINITIONS: List[Dict[str, Any]] = [
    {
        "name": "questos_get_context",
        "description": "Read Mohnish's live Antigravity personal context brief (active context mode, check-in, momentum score, upcoming reminders, sunsets, recent Stoic journal reflections, 1-2 micro-improvements, and pending inbox images).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "date": {"type": "string", "description": "Optional reference date (YYYY-MM-DD). Defaults to today/latest log."},
            },
            "additionalProperties": False,
        },
    },
    {
        "name": "questos_get_state",
        "description": "Read full QuestOS state.json or a focused slice (profile, today, calendar, journal, sunsets, pillars, inboxMedia, focusSessions).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "section": {
                    "type": "string",
                    "enum": ["all", "profile", "today", "calendar", "journal", "sunsets", "pillars", "inboxMedia", "focusSessions"],
                    "description": "Slice of state to return (default: all).",
                },
                "date": {"type": "string", "description": "Optional target date (YYYY-MM-DD) for 'today' section."},
            },
            "additionalProperties": False,
        },
    },
    {
        "name": "questos_quick_capture",
        "description": "Parse natural-language text (e.g. 'Extra COL1101 tutorial 2026-12-26 15:00 remind 2d' or 'DSA 90m tomorrow 10am #academics') into a QuestOS quest or anchored calendar event with advance reminder.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "text": {"type": "string", "description": "Natural-language task or event description."},
                "refDate": {"type": "string", "description": "Optional reference date (YYYY-MM-DD) for resolving 'today'/'tomorrow'."},
            },
            "required": ["text"],
            "additionalProperties": False,
        },
    },
    {
        "name": "questos_manage_task",
        "description": "Add, update, complete, uncomplete, zero-guilt slip, defer to another date, or delete a quest/task in QuestOS.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "action": {
                    "type": "string",
                    "enum": ["add", "update", "complete", "uncomplete", "slip", "defer", "delete"],
                },
                "date": {"type": "string", "description": "Target date (YYYY-MM-DD)."},
                "id": {"type": "string", "description": "Quest ID (required for update/complete/uncomplete/slip/defer/delete)."},
                "title": {"type": "string"},
                "tier": {"type": "string", "enum": ["vitality", "main", "side"]},
                "pillar": {"type": "string", "enum": ["vitality", "academics", "commitments", "philosophy", "ai_fluency", "joy_social"]},
                "timeSlot": {"type": "string", "enum": ["morning_lhc", "post_gym", "evening", "night", "weekend"]},
                "durationMin": {"type": "integer", "minimum": 5, "maximum": 600},
                "xp": {"type": "integer", "minimum": 5, "maximum": 200},
                "tags": {"type": "array", "items": {"type": "string"}},
                "nonEssential": {"type": "boolean"},
                "note": {"type": "string"},
                "frictionTag": {"type": "string", "enum": ["wrong_slot", "over_scoped", "low_energy", "classes_late", "distracted"]},
                "slipNote": {"type": "string"},
                "toDate": {"type": "string", "description": "Destination YYYY-MM-DD when action='defer'."},
            },
            "required": ["action"],
            "additionalProperties": False,
        },
    },
    {
        "name": "questos_add_calendar_event",
        "description": "Add, update, or delete an anchored or flex calendar event with optional advance reminder (e.g. extra tutorial with remind_days_before=2).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "action": {"type": "string", "enum": ["add", "update", "delete"], "description": "Default: add."},
                "id": {"type": "string", "description": "Event ID (for update/delete)."},
                "title": {"type": "string", "description": "Event title (e.g. 'Extra COL1101 Tutorial')."},
                "date": {"type": "string", "description": "Event date (YYYY-MM-DD)."},
                "startTime": {"type": "string", "description": "Start time in 24h HH:MM format (e.g. '15:00')."},
                "endTime": {"type": "string", "description": "Optional end time in 24h HH:MM format."},
                "durationMin": {"type": "integer", "minimum": 10, "maximum": 720},
                "anchored": {"type": "boolean", "description": "True for immutable classes/tutorials/exams; False for flexible blocks."},
                "pillar": {"type": "string", "enum": ["vitality", "academics", "commitments", "philosophy", "ai_fluency", "joy_social"]},
                "location": {"type": "string"},
                "remind_days_before": {"type": "integer", "minimum": 0, "maximum": 60, "description": "Number of days ahead to surface reminder (e.g. 2 for 2 days before)."},
                "remindDaysBefore": {"type": "integer", "minimum": 0, "maximum": 60, "description": "CamelCase alias for remind_days_before."},
                "notes": {"type": "string"},
                "refDate": {"type": "string", "description": "Optional reference date to check active reminder status."},
            },
            "additionalProperties": False,
        },
    },
    {
        "name": "questos_log_spontaneous_detour",
        "description": "Log a spontaneous college outing/coffee/walk and ripple ONLY unanchored flex blocks gently without touching anchored classes or inflicting guilt.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "title": {"type": "string", "description": "Detour label (e.g. 'Coffee walk with friends')."},
                "date": {"type": "string", "description": "YYYY-MM-DD date (defaults to today/latest log)."},
                "startTime": {"type": "string", "description": "HH:MM start time (default: '16:00')."},
                "durationMin": {"type": "integer", "minimum": 10, "maximum": 360, "description": "Duration in minutes (default: 45)."},
            },
            "required": ["title"],
            "additionalProperties": False,
        },
    },
    {
        "name": "questos_match_campus_gaps",
        "description": "Find open campus windows (highlighting 40-100m gaps) between anchored blocks and suggest matching quests plus a built-in '20m short debrief with a friend' option.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "date": {"type": "string", "description": "Target date (YYYY-MM-DD)."},
            },
            "additionalProperties": False,
        },
    },
    {
        "name": "questos_switch_context_mode",
        "description": "Switch QuestOS Context Mode (normal, exam_crunch, travel, recovery), adjusting main quest cap and auto-pausing noise without guilt.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "mode": {"type": "string", "enum": ["normal", "exam_crunch", "travel", "recovery"]},
                "date": {"type": "string", "description": "Optional YYYY-MM-DD date to immediately apply wellbeing/mode pauses."},
                "setShield": {"type": "string", "enum": ["none", "protected_night", "exam_mode", "party_recovery", "rest_reset"]},
            },
            "required": ["mode"],
            "additionalProperties": False,
        },
    },
    {
        "name": "questos_log_checkin",
        "description": "Log Mohnish's 2-tap Emotion & Bandwidth check-in + optional sleep band and Dichotomy of Control notes, returning pragmatic capacity and grounded Stoic/Existentialist guidance.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "date": {"type": "string"},
                "energyLevel": {"type": "string", "enum": ["high", "steady", "low", "depleted"]},
                "stateWord": {"type": "string", "description": "e.g. Sharp, Composed, Restless, Stretched, Heavy, Burned Out."},
                "sleep": {"type": "string", "enum": ["<6.5h", "7h", "8h+"]},
                "mind": {"type": "string", "enum": ["calm", "okay", "stretched", "anxious"]},
                "inMyControl": {"type": "string"},
                "outsideMyControl": {"type": "string"},
            },
            "additionalProperties": False,
        },
    },
    {
        "name": "questos_add_journal_entry",
        "description": "Add or update a Bear-style daily brain dump + 1-2 micro-improvements + Dichotomy of Control + Philosophy/Dharma lens tags, and immediately update local Markdown journal files.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "id": {"type": "string", "description": "Optional existing entry ID to update in-place."},
                "date": {"type": "string", "description": "Entry date (YYYY-MM-DD)."},
                "title": {"type": "string"},
                "body": {"type": "string", "description": "Daily brain dump prose."},
                "minorChanges": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "1-2 small improvements that go a long way.",
                },
                "whatBotheredMe": {"type": "string"},
                "inMyControl": {"type": "string"},
                "outsideMyControl": {"type": "string"},
                "philosophyLenses": {
                    "type": "array",
                    "items": {"type": "string", "enum": ["stoicism", "existentialism", "vedanta_gita", "buddhism", "absurdism", "self_inquiry"]},
                },
            },
            "required": ["body"],
            "additionalProperties": False,
        },
    },
    {
        "name": "questos_search_journal",
        "description": "Search local Stoic & Philosophy journal entries by keyword, philosophy lens, or date range, and return Philosophy Lens affinity stats.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "query": {"type": "string", "description": "Case-insensitive text query across title, body, minorChanges, and Dichotomy of Control."},
                "philosophyLens": {"type": "string", "enum": ["stoicism", "existentialism", "vedanta_gita", "buddhism", "absurdism", "self_inquiry"]},
                "dateFrom": {"type": "string"},
                "dateTo": {"type": "string"},
                "limit": {"type": "integer", "minimum": 1, "maximum": 50},
            },
            "additionalProperties": False,
        },
    },
    {
        "name": "questos_sync_journal_to_gdocs",
        "description": "Export local Markdown journals (`journal/YYYY-MM-DD.md` + master file) and sync to Google Docs via the installed `gdocs` CLI (falls back gracefully to `local_markdown_ready` if offline or unsigned).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "gdocId": {"type": "string", "description": "Optional existing Google Doc ID to update."},
                "title": {"type": "string", "description": "Google Doc title (default: 'QuestOS Stoic Journal')."},
            },
            "additionalProperties": False,
        },
    },
    {
        "name": "questos_list_inbox_images",
        "description": "List images uploaded to the Agentic Image Inbox (with absolute local file paths so Antigravity can inspect them with read_file and discuss them).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "status": {"type": "string", "enum": ["pending", "resolved", "all"], "description": "Filter by status (default: pending)."},
            },
            "additionalProperties": False,
        },
    },
    {
        "name": "questos_resolve_inbox_image",
        "description": "Mark an inbox image resolved (or update caption/agentNotes) and optionally attach a follow-up quest or calendar event.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "id": {"type": "string", "description": "Inbox image ID."},
                "status": {"type": "string", "enum": ["resolved", "pending"], "description": "Default: resolved."},
                "caption": {"type": "string"},
                "agentNotes": {"type": "string", "description": "Summary of what the agent extracted/discussed from this image."},
            },
            "required": ["id"],
            "additionalProperties": False,
        },
    },
    {
        "name": "questos_manage_sunset",
        "description": "List, add, update progress/date/note, or remove a hard commitment sunset (e.g. PL Capital, Prof Research, BSP).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "action": {"type": "string", "enum": ["list", "add", "update", "delete"]},
                "id": {"type": "string"},
                "title": {"type": "string"},
                "date": {"type": "string", "description": "Sunset target date (YYYY-MM-DD)."},
                "pillar": {"type": "string", "enum": ["vitality", "academics", "commitments", "philosophy", "ai_fluency", "joy_social"]},
                "progressPct": {"type": "integer", "minimum": 0, "maximum": 100},
                "note": {"type": "string"},
                "refDate": {"type": "string"},
            },
            "required": ["action"],
            "additionalProperties": False,
        },
    },
    {
        "name": "questos_focus_session",
        "description": "Log a completed Opal Focus Sanctuary session (pomodoro_25, deep_50, flow), log a mindful distraction intercept, or get a focus summary.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "action": {"type": "string", "enum": ["log_session", "log_intercept", "summary"]},
                "date": {"type": "string"},
                "mode": {"type": "string", "enum": ["pomodoro_25", "deep_50", "flow"]},
                "durationMin": {"type": "integer", "minimum": 1, "maximum": 360},
                "questId": {"type": "string"},
                "intention": {"type": "string"},
                "trigger": {"type": "string", "description": "Distraction urge intercepted (for log_intercept)."},
                "notes": {"type": "string"},
            },
            "required": ["action"],
            "additionalProperties": False,
        },
    },
    {
        "name": "questos_run_review",
        "description": "Run a Daily or Weekly Arc Review returning momentum score, completion %, pillar distribution, top slip friction tags, scope-creep alerts, active reminders, and sunset countdowns.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "period": {"type": "string", "enum": ["daily", "weekly"], "description": "Default: weekly."},
                "date": {"type": "string", "description": "Reference date (YYYY-MM-DD)."},
            },
            "additionalProperties": False,
        },
    },
    {
        "name": "questos_update_ui_preferences",
        "description": "Modify QuestOS UI & schedule preferences (Opal Dark / Are.na Light theme, soundMuted, activeWeekParity A/B, clockShiftMinutes, shortcutsEnabled, contextMode) directly from the AI agent.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "theme": {"type": "string", "enum": ["dark", "light"]},
                "soundMuted": {"type": "boolean"},
                "activeWeekParity": {"type": "string", "enum": ["A", "B"]},
                "clockShiftMinutes": {"type": "integer", "minimum": -180, "maximum": 180},
                "shortcutsEnabled": {"type": "boolean"},
                "contextMode": {"type": "string", "enum": ["normal", "exam_crunch", "travel", "recovery"]},
            },
            "additionalProperties": False,
        },
    },
    {
        "name": "questos_cloud_sync",
        "description": "Pull, push, or bidirectionally merge-sync local QuestOS state.json with the private GitHub cloud sync repo (default: mohnishbansaliitd-projects/quest-os-data / quest-os-state.json) via local `gh api`, and refresh antigravity_context.md + journal Markdown.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "direction": {
                    "type": "string",
                    "enum": ["sync", "pull", "push"],
                    "description": "Sync direction: 'sync' (merge pull+push, default), 'pull' (merge remote into local), or 'push' (upload local to remote).",
                },
                "repo": {
                    "type": "string",
                    "description": "Private GitHub repo in 'owner/name' format (default: mohnishbansaliitd-projects/quest-os-data).",
                },
                "filePath": {
                    "type": "string",
                    "description": "Path inside repo (default: quest-os-state.json).",
                },
                "message": {
                    "type": "string",
                    "description": "Optional commit message for push/sync.",
                },
            },
            "additionalProperties": False,
        },
    },
]

RESOURCES_LIST: List[Dict[str, Any]] = [
    {
        "uri": "questos://context",
        "name": "QuestOS Live Antigravity Context",
        "description": "Auto-updated Markdown snapshot of Mohnish's active mode, check-in, momentum, reminders, sunsets, Stoic journal insights, and pending inbox images.",
        "mimeType": "text/markdown",
    },
    {
        "uri": "questos://state",
        "name": "QuestOS Full State JSON",
        "description": "Complete canonical QuestOS v2 state.json payload.",
        "mimeType": "application/json",
    },
]


DEFAULT_CLOUD_REPO = "mohnishbansaliitd-projects/quest-os-data"
DEFAULT_CLOUD_FILE = "quest-os-state.json"


def _item_ts(item: Dict[str, Any]) -> str:
    return str(
        item.get("updatedAt")
        or item.get("resolvedAt")
        or item.get("completedAt")
        or item.get("endedAt")
        or item.get("loggedAt")
        or item.get("createdAt")
        or ""
    )


def _merge_by_id(
    local_items: List[Dict[str, Any]],
    remote_items: List[Dict[str, Any]],
    prefer_remote_ties: bool = False,
) -> List[Dict[str, Any]]:
    by_id: Dict[str, Dict[str, Any]] = {}
    order: List[str] = []
    for item in local_items or []:
        if not isinstance(item, dict):
            continue
        iid = str(item.get("id") or "")
        if not iid:
            continue
        by_id[iid] = copy.deepcopy(item)
        order.append(iid)

    for item in remote_items or []:
        if not isinstance(item, dict):
            continue
        iid = str(item.get("id") or "")
        if not iid:
            continue
        if iid not in by_id:
            by_id[iid] = copy.deepcopy(item)
            order.append(iid)
            continue
        loc = by_id[iid]
        lts = _item_ts(loc)
        rts = _item_ts(item)
        if rts > lts or (rts == lts and prefer_remote_ties):
            merged = copy.deepcopy(loc)
            merged.update(copy.deepcopy(item))
            by_id[iid] = merged
        else:
            # Preserve completion / gdoc sync fields if remote has them
            if item.get("completed") and not loc.get("completed"):
                loc["completed"] = True
                loc["completedAt"] = item.get("completedAt") or loc.get("completedAt")
            if item.get("syncedToGDocsAt") and not loc.get("syncedToGDocsAt"):
                loc["syncedToGDocsAt"] = item.get("syncedToGDocsAt")
                loc["gdocUrl"] = item.get("gdocUrl") or loc.get("gdocUrl")

    return [by_id[i] for i in order]


def merge_states(local_state: Dict[str, Any], remote_state: Dict[str, Any]) -> Dict[str, Any]:
    """CRDT-lite merge of local and remote QuestOS states preserving multi-device edits."""
    loc = qserver.ensure_v2_collections(copy.deepcopy(local_state))
    rem = qserver.ensure_v2_collections(copy.deepcopy(remote_state))

    loc_ts = str(loc.get("profile", {}).get("updatedAt") or "")
    rem_ts = str(rem.get("profile", {}).get("updatedAt") or "")
    remote_newer = rem_ts > loc_ts

    base = copy.deepcopy(rem if remote_newer else loc)
    other = loc if remote_newer else rem

    # Profile merge: keep newer prefs, max monotonic counters
    bp = base.setdefault("profile", {})
    op = other.get("profile") or {}
    bp["totalXP"] = max(int(bp.get("totalXP") or 0), int(op.get("totalXP") or 0))
    bp["focusMinutesTotal"] = max(int(bp.get("focusMinutesTotal") or 0), int(op.get("focusMinutesTotal") or 0))
    b_shields = bp.setdefault("shieldCounts", {})
    for k, v in (op.get("shieldCounts") or {}).items():
        b_shields[k] = max(int(b_shields.get(k) or 0), int(v or 0))
    qserver._recompute_levels(base)

    # Pillars: max XP per pillar
    b_pillars = base.setdefault("pillars", {})
    for pid, pval in (other.get("pillars") or {}).items():
        if pid not in b_pillars:
            b_pillars[pid] = copy.deepcopy(pval)
        else:
            xp = max(int(b_pillars[pid].get("xp") or 0), int(pval.get("xp") or 0))
            b_pillars[pid]["xp"] = xp
            b_pillars[pid]["level"] = (xp // 250) + 1

    # Daily logs union
    merged_logs: Dict[str, Dict[str, Any]] = {}
    all_dates = sorted(set((loc.get("dailyLogs") or {}).keys()) | set((rem.get("dailyLogs") or {}).keys()))
    for d in all_dates:
        llog = (loc.get("dailyLogs") or {}).get(d)
        rlog = (rem.get("dailyLogs") or {}).get(d)
        if llog and not rlog:
            merged_logs[d] = copy.deepcopy(llog)
        elif rlog and not llog:
            merged_logs[d] = copy.deepcopy(rlog)
        else:
            primary = copy.deepcopy(rlog if remote_newer else llog)
            secondary = llog if remote_newer else rlog
            primary["quests"] = _merge_by_id(
                llog.get("quests") or [],
                rlog.get("quests") or [],
                prefer_remote_ties=remote_newer,
            )
            primary["detours"] = _merge_by_id(
                llog.get("detours") or [],
                rlog.get("detours") or [],
                prefer_remote_ties=remote_newer,
            )
            primary["intercepts"] = _merge_by_id(
                llog.get("intercepts") or [],
                rlog.get("intercepts") or [],
                prefer_remote_ties=remote_newer,
            )
            primary["shutdownDone"] = bool(llog.get("shutdownDone") or rlog.get("shutdownDone"))
            primary["shieldRewarded"] = bool(llog.get("shieldRewarded") or rlog.get("shieldRewarded"))
            if not primary.get("note") and secondary.get("note"):
                primary["note"] = secondary["note"]
            if not primary.get("activeShield") and secondary.get("activeShield"):
                primary["activeShield"] = secondary["activeShield"]
            deck = copy.deepcopy(secondary.get("stoicDeck") or {})
            deck.update(copy.deepcopy(primary.get("stoicDeck") or {}))
            primary["stoicDeck"] = deck
            merged_logs[d] = primary
    base["dailyLogs"] = merged_logs

    # Collection unions by ID
    for col_key in (
        "calendarEvents",
        "journalEntries",
        "weeklyMilestones",
        "sunsets",
        "focusSessions",
        "circuitBreakerLogs",
        "inboxMedia",
        "monthlyArcs",
        "distractionIntercepts",
    ):
        base[col_key] = _merge_by_id(
            loc.get(col_key) or [],
            rem.get(col_key) or [],
            prefer_remote_ties=remote_newer,
        )

    # Focus stats monotonic max
    bfs = base.setdefault("focusStats", {"totalIntercepts": 0, "totalSessions": 0})
    ofs = other.get("focusStats") or {}
    bfs["totalIntercepts"] = max(int(bfs.get("totalIntercepts") or 0), int(ofs.get("totalIntercepts") or 0))
    bfs["totalSessions"] = max(
        int(bfs.get("totalSessions") or 0),
        int(ofs.get("totalSessions") or 0),
        len(base.get("focusSessions") or []),
    )

    base["contextMode"] = base["profile"].get("contextMode", "normal")
    base["profile"]["updatedAt"] = qserver._now_iso()
    return base


def _default_gh_runner(
    cmd: List[str],
    input_text: Optional[str] = None,
    timeout: int = 25,
) -> Tuple[int, str, str]:
    try:
        proc = subprocess.run(
            cmd,
            input=input_text,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            timeout=timeout,
            check=False,
        )
        return proc.returncode, proc.stdout or "", proc.stderr or ""
    except (OSError, subprocess.TimeoutExpired) as exc:
        return 1, "", str(exc)


class QuestOSMCPServer:
    def __init__(
        self,
        store: qserver.StateStore,
        gdocs_cli_runner: Optional[Callable[[List[str], int], Tuple[int, str, str]]] = None,
        gdocs_bin: Optional[str] = None,
        gh_cli_runner: Optional[Callable[[List[str], Optional[str], int], Tuple[int, str, str]]] = None,
        gh_bin: Optional[str] = None,
    ) -> None:
        self.store = store
        self.gdocs_cli_runner = gdocs_cli_runner
        self.gdocs_bin = gdocs_bin
        self.gh_cli_runner = gh_cli_runner
        self.gh_bin = gh_bin
        self._tool_handlers: Dict[str, Callable[[Dict[str, Any]], Dict[str, Any]]] = {
            "questos_get_context": self._tool_get_context,
            "questos_get_state": self._tool_get_state,
            "questos_quick_capture": self._tool_quick_capture,
            "questos_manage_task": self._tool_manage_task,
            "questos_add_calendar_event": self._tool_add_calendar_event,
            "questos_log_spontaneous_detour": self._tool_log_spontaneous_detour,
            "questos_match_campus_gaps": self._tool_match_campus_gaps,
            "questos_switch_context_mode": self._tool_switch_context_mode,
            "questos_log_checkin": self._tool_log_checkin,
            "questos_add_journal_entry": self._tool_add_journal_entry,
            "questos_search_journal": self._tool_search_journal,
            "questos_sync_journal_to_gdocs": self._tool_sync_journal_to_gdocs,
            "questos_list_inbox_images": self._tool_list_inbox_images,
            "questos_resolve_inbox_image": self._tool_resolve_inbox_image,
            "questos_manage_sunset": self._tool_manage_sunset,
            "questos_focus_session": self._tool_focus_session,
            "questos_run_review": self._tool_run_review,
            "questos_update_ui_preferences": self._tool_update_ui_preferences,
            "questos_cloud_sync": self._tool_cloud_sync,
        }

    # ------------------------------------------------------------------
    # Tool Implementations (18 tools)
    # ------------------------------------------------------------------

    def _tool_get_context(self, args: Dict[str, Any]) -> Dict[str, Any]:
        state = self.store.read()
        ctx = gdocs_sync.write_antigravity_context(state, self.store.data_dir, ref_date=args.get("date"))
        return {"ok": True, **ctx}

    def _tool_get_state(self, args: Dict[str, Any]) -> Dict[str, Any]:
        state = self.store.read()
        section = str(args.get("section") or "all")
        if section == "all":
            return {"ok": True, "section": "all", "state": state}
        if section == "profile":
            return {"ok": True, "section": "profile", "profile": state.get("profile", {})}
        if section == "today":
            date_key = qserver._resolve_date(state, args.get("date"))
            log = (state.get("dailyLogs") or {}).get(date_key) or qserver._ensure_day_log(state, date_key)
            return {
                "ok": True,
                "section": "today",
                "date": date_key,
                "dayLog": log,
                "activeReminders": gdocs_sync.get_active_reminders(state, date_key),
            }
        if section == "calendar":
            return {"ok": True, "section": "calendar", "calendarEvents": state.get("calendarEvents", [])}
        if section == "journal":
            return {"ok": True, "section": "journal", "journalEntries": state.get("journalEntries", [])}
        if section == "sunsets":
            return {"ok": True, "section": "sunsets", "sunsets": state.get("sunsets", [])}
        if section == "pillars":
            return {"ok": True, "section": "pillars", "pillars": state.get("pillars", {})}
        if section == "inboxMedia":
            return {"ok": True, "section": "inboxMedia", "inboxMedia": state.get("inboxMedia", [])}
        if section == "focusSessions":
            return {
                "ok": True,
                "section": "focusSessions",
                "focusSessions": state.get("focusSessions", []),
                "distractionIntercepts": state.get("distractionIntercepts", []),
            }
        raise ValueError(f"Unknown section: {section}")

    def _tool_quick_capture(self, args: Dict[str, Any]) -> Dict[str, Any]:
        text = str(args.get("text") or "").strip()
        if not text:
            raise ValueError("Missing required 'text' argument.")
        state = self.store.read()
        ref_date = qserver._resolve_date(state, args.get("refDate"))
        parsed = qserver.parse_natural_capture(text, ref_date=ref_date)
        if parsed["kind"] == "calendar_event":
            ev = parsed["event"]
            state.setdefault("calendarEvents", []).append(ev)
            state.setdefault("profile", {})["updatedAt"] = qserver._now_iso()
            self.store.write(state, refresh_derived=True, include_journal=False)
            return {
                "ok": True,
                "kind": "calendar_event",
                "event": ev,
                "activeReminders": gdocs_sync.get_active_reminders(state, ref_date),
            }
        quest = parsed["quest"]
        log = qserver._ensure_day_log(state, parsed["date"])
        log.setdefault("quests", []).append(quest)
        qserver._apply_context_and_wellbeing_pauses(state, parsed["date"])
        state.setdefault("profile", {})["updatedAt"] = qserver._now_iso()
        self.store.write(state, refresh_derived=True, include_journal=False)
        return {"ok": True, "kind": "quest", "date": parsed["date"], "quest": quest}

    def _tool_manage_task(self, args: Dict[str, Any]) -> Dict[str, Any]:
        action = str(args.get("action") or "").strip()
        state = self.store.read()
        date_key = qserver._resolve_date(state, args.get("date"))
        log = qserver._ensure_day_log(state, date_key)

        if action == "add":
            if not str(args.get("title") or "").strip():
                raise ValueError("'title' is required when action='add'.")
            quest = qserver._make_quest(args)
            log.setdefault("quests", []).append(quest)
            qserver._apply_context_and_wellbeing_pauses(state, date_key)
            state["profile"]["updatedAt"] = qserver._now_iso()
            self.store.write(state, refresh_derived=True, include_journal=False)
            return {"ok": True, "action": "add", "date": date_key, "quest": quest}

        qid = str(args.get("id") or "").strip()
        if not qid:
            raise ValueError(f"'id' is required when action='{action}'.")

        quests = log.get("quests") or []
        idx = next((i for i, q in enumerate(quests) if q.get("id") == qid), None)
        if idx is None:
            raise ValueError(f"Quest '{qid}' not found on {date_key}.")
        quest = quests[idx]

        if action == "update":
            if args.get("title"):
                quest["title"] = str(args["title"]).strip()
            if args.get("tier") in qserver.VALID_TIERS:
                quest["tier"] = args["tier"]
            if args.get("pillar") in qserver.VALID_PILLARS:
                quest["pillar"] = args["pillar"]
            if args.get("timeSlot") in qserver.VALID_TIME_SLOTS:
                quest["timeSlot"] = args["timeSlot"]
            if args.get("durationMin") is not None:
                quest["durationMin"] = max(5, int(args["durationMin"]))
            if args.get("xp") is not None:
                quest["xp"] = max(5, int(args["xp"]))
            if "tags" in args and isinstance(args["tags"], list):
                quest["tags"] = [str(t).strip().lower() for t in args["tags"] if str(t).strip()]
            if "nonEssential" in args:
                quest["nonEssential"] = bool(args["nonEssential"])
            if "note" in args:
                quest["note"] = str(args["note"] or "")
        elif action == "complete":
            if not quest.get("completed"):
                quest["completed"] = True
                quest["completedAt"] = qserver._now_iso()
                quest["slipped"] = False
                qserver._adjust_xp(state, str(quest.get("pillar") or "commitments"), int(quest.get("xp") or 50))
        elif action == "uncomplete":
            if quest.get("completed"):
                quest["completed"] = False
                quest["completedAt"] = None
                qserver._adjust_xp(state, str(quest.get("pillar") or "commitments"), -int(quest.get("xp") or 50))
        elif action == "slip":
            quest["completed"] = False
            quest["completedAt"] = None
            quest["slipped"] = True
            ftag = args.get("frictionTag")
            quest["frictionTag"] = ftag if ftag in qserver.VALID_FRICTION_TAGS else None
            quest["slipNote"] = str(args.get("slipNote") or "").strip()
        elif action == "defer":
            moved = quests.pop(idx)
            dest = args.get("toDate") if qserver._is_valid_iso(args.get("toDate")) else qserver._add_days(date_key, 1)
            moved["slipped"] = False
            moved["frictionTag"] = None
            moved["slipNote"] = ""
            dest_log = qserver._ensure_day_log(state, dest)
            dest_log.setdefault("quests", []).append(moved)
            state["profile"]["updatedAt"] = qserver._now_iso()
            self.store.write(state, refresh_derived=True, include_journal=False)
            return {"ok": True, "action": "defer", "fromDate": date_key, "toDate": dest, "quest": moved}
        elif action == "delete":
            removed = quests.pop(idx)
            state["profile"]["updatedAt"] = qserver._now_iso()
            self.store.write(state, refresh_derived=True, include_journal=False)
            return {"ok": True, "action": "delete", "date": date_key, "removed": removed}
        else:
            raise ValueError(f"Unsupported task action: {action}")

        qserver._apply_context_and_wellbeing_pauses(state, date_key)
        state["profile"]["updatedAt"] = qserver._now_iso()
        self.store.write(state, refresh_derived=True, include_journal=False)
        return {"ok": True, "action": action, "date": date_key, "quest": quest}

    def _tool_add_calendar_event(self, args: Dict[str, Any]) -> Dict[str, Any]:
        action = str(args.get("action") or "add").strip()
        state = self.store.read()
        ref_date = qserver._resolve_date(state, args.get("refDate"))
        events = state.setdefault("calendarEvents", [])

        if action == "delete":
            ev_id = str(args.get("id") or "").strip()
            before = len(events)
            state["calendarEvents"] = [e for e in events if e.get("id") != ev_id]
            if len(state["calendarEvents"]) == before:
                raise ValueError(f"Calendar event '{ev_id}' not found.")
            state["profile"]["updatedAt"] = qserver._now_iso()
            self.store.write(state, refresh_derived=True, include_journal=False)
            return {"ok": True, "action": "delete", "deletedId": ev_id}

        remind_days = args.get("remind_days_before")
        if remind_days is None:
            remind_days = args.get("remindDaysBefore")

        if action == "update":
            ev_id = str(args.get("id") or "").strip()
            target = next((e for e in events if e.get("id") == ev_id), None)
            if target is None:
                raise ValueError(f"Calendar event '{ev_id}' not found.")
            if args.get("title"):
                target["title"] = str(args["title"]).strip()
            if args.get("date") and qserver._is_valid_iso(args["date"]):
                target["date"] = args["date"]
            if args.get("startTime") and qserver._hhmm_to_min(str(args["startTime"])) is not None:
                target["startTime"] = str(args["startTime"])
            if args.get("endTime") and qserver._hhmm_to_min(str(args["endTime"])) is not None:
                target["endTime"] = str(args["endTime"])
            if args.get("durationMin") is not None:
                target["durationMin"] = max(10, int(args["durationMin"]))
                sm = qserver._hhmm_to_min(str(target.get("startTime", "")))
                if sm is not None and not args.get("endTime"):
                    target["endTime"] = qserver._min_to_hhmm(sm + target["durationMin"])
            if "anchored" in args:
                target["anchored"] = bool(args["anchored"])
            if args.get("pillar") in qserver.VALID_PILLARS:
                target["pillar"] = args["pillar"]
            if "location" in args:
                target["location"] = str(args["location"] or "").strip()
            if remind_days is not None:
                target["remindDaysBefore"] = max(0, min(60, int(remind_days)))
                target["reminderDismissed"] = False
            if "notes" in args or "note" in args:
                n_val = str(args.get("note") if "note" in args else args.get("notes") or "").strip()
                target["note"] = n_val
                target["notes"] = n_val
            state["profile"]["updatedAt"] = qserver._now_iso()
            self.store.write(state, refresh_derived=True, include_journal=False)
            return {
                "ok": True,
                "action": "update",
                "event": target,
                "activeReminders": gdocs_sync.get_active_reminders(state, ref_date),
            }

        if not str(args.get("title") or "").strip():
            raise ValueError("'title' is required to add a calendar event.")
        raw_ev = dict(args)
        if remind_days is not None:
            raw_ev["remindDaysBefore"] = remind_days
        ev = qserver._make_calendar_event(raw_ev, default_date=ref_date)
        events.append(ev)
        state["profile"]["updatedAt"] = qserver._now_iso()
        self.store.write(state, refresh_derived=True, include_journal=False)
        reminders = gdocs_sync.get_active_reminders(state, ref_date)
        return {
            "ok": True,
            "action": "add",
            "event": ev,
            "reminderFiringNow": any(r["id"] == ev["id"] for r in reminders),
            "activeReminders": reminders,
        }

    def _tool_log_spontaneous_detour(self, args: Dict[str, Any]) -> Dict[str, Any]:
        state = self.store.read()
        date_key = qserver._resolve_date(state, args.get("date"))
        res = qserver.apply_spontaneous_detour(
            state,
            date_iso=date_key,
            title=str(args.get("title") or "Spontaneous Detour"),
            start_time=str(args.get("startTime") or "16:00"),
            duration_min=int(args.get("durationMin") or 45),
        )
        self.store.write(state, refresh_derived=True, include_journal=False)
        return {"ok": True, **res}

    def _tool_match_campus_gaps(self, args: Dict[str, Any]) -> Dict[str, Any]:
        state = self.store.read()
        return {"ok": True, **qserver.match_campus_gaps(state, date_iso=args.get("date"))}

    def _tool_switch_context_mode(self, args: Dict[str, Any]) -> Dict[str, Any]:
        mode = str(args.get("mode") or "").strip()
        if mode not in qserver.VALID_CONTEXT_MODES:
            raise ValueError(f"Invalid context mode '{mode}'. Choose from: {', '.join(qserver.VALID_CONTEXT_MODES)}.")
        state = self.store.read()
        date_key = qserver._resolve_date(state, args.get("date"))
        state["profile"]["contextMode"] = mode
        state["contextMode"] = mode
        log = qserver._ensure_day_log(state, date_key)

        shield = args.get("setShield")
        if shield == "none":
            log["activeShield"] = None
        elif shield in qserver.VALID_SHIELDS:
            log["activeShield"] = shield
        elif mode == "exam_crunch":
            log["activeShield"] = "exam_mode"
        elif mode == "recovery":
            log["activeShield"] = "rest_reset"

        qserver._apply_context_and_wellbeing_pauses(state, date_key)
        state["profile"]["updatedAt"] = qserver._now_iso()
        self.store.write(state, refresh_derived=True, include_journal=False)
        cfg = qserver.VALID_CONTEXT_MODES[mode]
        return {
            "ok": True,
            "contextMode": mode,
            "label": cfg["label"],
            "mainCap": cfg["mainCap"],
            "pausedTags": cfg["pauseTags"],
            "activeShield": log.get("activeShield"),
            "date": date_key,
        }

    def _tool_log_checkin(self, args: Dict[str, Any]) -> Dict[str, Any]:
        state = self.store.read()
        result = qserver.log_checkin(
            state,
            date_iso=args.get("date"),
            energy_level=args.get("energyLevel"),
            state_word=args.get("stateWord"),
            sleep=args.get("sleep"),
            mind=args.get("mind"),
            in_my_control=args.get("inMyControl"),
            outside_my_control=args.get("outsideMyControl"),
        )
        self.store.write(state, refresh_derived=True, include_journal=False)
        return {"ok": True, **result}

    def _tool_add_journal_entry(self, args: Dict[str, Any]) -> Dict[str, Any]:
        if not str(args.get("body") or "").strip():
            raise ValueError("'body' is required for a journal entry.")
        state = self.store.read()
        default_date = qserver._resolve_date(state, args.get("date"))
        entries = state.setdefault("journalEntries", [])

        existing_id = args.get("id")
        existing = next((e for e in entries if existing_id and e.get("id") == existing_id), None)
        entry = qserver._make_journal_entry(args, default_date=default_date)
        if existing is not None:
            entry["createdAt"] = existing.get("createdAt") or entry["createdAt"]
            existing.clear()
            existing.update(entry)
            mode = "updated"
        else:
            entries.insert(0, entry)
            mode = "created"

        state["profile"]["updatedAt"] = qserver._now_iso()
        self.store.write(state, refresh_derived=True, include_journal=True)
        return {
            "ok": True,
            "mode": mode,
            "entry": entry,
            "markdownPath": str(self.store.data_dir / "journal" / f"{entry['date']}.md"),
            "masterMarkdownPath": str(self.store.data_dir / "journal" / "QuestOS_Stoic_Journal_Full.md"),
        }

    def _tool_search_journal(self, args: Dict[str, Any]) -> Dict[str, Any]:
        state = self.store.read()
        query = str(args.get("query") or "").strip().lower()
        lens_filter = str(args.get("philosophyLens") or "").strip().lower()
        date_from = args.get("dateFrom") if qserver._is_valid_iso(args.get("dateFrom")) else None
        date_to = args.get("dateTo") if qserver._is_valid_iso(args.get("dateTo")) else None
        limit = max(1, min(50, int(args.get("limit") or 15)))

        matches: List[Dict[str, Any]] = []
        for e in state.get("journalEntries") or []:
            if not isinstance(e, dict):
                continue
            edate = str(e.get("date") or "")
            if date_from and edate < date_from:
                continue
            if date_to and edate > date_to:
                continue
            lenses = [str(l).lower() for l in (e.get("philosophyLenses") or e.get("lenses") or [])]
            if lens_filter and lens_filter not in lenses:
                continue
            if query:
                haystack = " ".join([
                    str(e.get("title") or ""),
                    str(e.get("body") or ""),
                    " ".join(str(c) for c in (e.get("minorChanges") or [])),
                    str(e.get("whatBotheredMe") or ""),
                    str(e.get("inMyControl") or ""),
                    str(e.get("outsideMyControl") or ""),
                ]).lower()
                if query not in haystack:
                    continue
            matches.append(e)

        matches.sort(key=lambda e: str(e.get("date") or ""), reverse=True)
        return {
            "ok": True,
            "count": len(matches),
            "entries": matches[:limit],
            "philosophyLensStats": gdocs_sync.get_philosophy_lens_stats(state),
        }

    def _tool_sync_journal_to_gdocs(self, args: Dict[str, Any]) -> Dict[str, Any]:
        state = self.store.read()
        result = gdocs_sync.sync_journal(
            state,
            self.store.data_dir,
            gdoc_id=args.get("gdocId"),
            title=str(args.get("title") or "QuestOS Stoic Journal"),
            cli_runner=self.gdocs_cli_runner,
            gdocs_bin=self.gdocs_bin,
        )
        if result.get("mode") == "gdocs_synced":
            self.store.write(state, refresh_derived=False)
        return result

    def _tool_list_inbox_images(self, args: Dict[str, Any]) -> Dict[str, Any]:
        state = self.store.read()
        status_filter = str(args.get("status") or "pending")
        items = [m for m in (state.get("inboxMedia") or []) if isinstance(m, dict)]
        if status_filter != "all":
            items = [m for m in items if str(m.get("status") or "pending") == status_filter]
        return {"ok": True, "status": status_filter, "count": len(items), "images": items}

    def _tool_resolve_inbox_image(self, args: Dict[str, Any]) -> Dict[str, Any]:
        img_id = str(args.get("id") or "").strip()
        if not img_id:
            raise ValueError("'id' is required.")
        state = self.store.read()
        target = next((m for m in (state.get("inboxMedia") or []) if m.get("id") == img_id), None)
        if target is None:
            raise ValueError(f"Inbox image '{img_id}' not found.")
        new_status = str(args.get("status") or "resolved")
        target["status"] = new_status
        target["resolvedAt"] = qserver._now_iso() if new_status == "resolved" else None
        if "caption" in args:
            target["caption"] = str(args["caption"] or "").strip()
        if "agentNotes" in args:
            target["agentNotes"] = str(args["agentNotes"] or "").strip()
        state["profile"]["updatedAt"] = qserver._now_iso()
        self.store.write(state, refresh_derived=True, include_journal=False)
        return {"ok": True, "item": target}

    def _tool_manage_sunset(self, args: Dict[str, Any]) -> Dict[str, Any]:
        action = str(args.get("action") or "list").strip()
        state = self.store.read()
        ref_date = qserver._resolve_date(state, args.get("refDate"))
        sunsets = state.setdefault("sunsets", [])

        if action == "list":
            enriched = []
            for s in sunsets:
                d_left = qserver._days_between(ref_date, str(s.get("date") or "")) if qserver._is_valid_iso(s.get("date")) else None
                enriched.append({**s, "daysLeft": d_left})
            return {"ok": True, "date": ref_date, "sunsets": enriched}

        if action == "add":
            if not str(args.get("title") or "").strip() or not qserver._is_valid_iso(args.get("date")):
                raise ValueError("'title' and valid YYYY-MM-DD 'date' are required for action='add'.")
            item = {
                "id": str(args.get("id") or qserver._uid("sun")),
                "title": str(args["title"]).strip(),
                "date": args["date"],
                "pillar": args.get("pillar") if args.get("pillar") in qserver.VALID_PILLARS else "commitments",
                "progressPct": max(0, min(100, int(args.get("progressPct") or 0))),
                "note": str(args.get("note") or "").strip(),
            }
            sunsets.append(item)
            state["profile"]["updatedAt"] = qserver._now_iso()
            self.store.write(state, refresh_derived=True, include_journal=False)
            return {"ok": True, "action": "add", "sunset": item, "daysLeft": qserver._days_between(ref_date, item["date"])}

        sid = str(args.get("id") or "").strip()
        if action == "delete":
            before = len(sunsets)
            state["sunsets"] = [s for s in sunsets if s.get("id") != sid]
            if len(state["sunsets"]) == before:
                raise ValueError(f"Sunset '{sid}' not found.")
            state["profile"]["updatedAt"] = qserver._now_iso()
            self.store.write(state, refresh_derived=True, include_journal=False)
            return {"ok": True, "action": "delete", "deletedId": sid}

        if action == "update":
            target = next((s for s in sunsets if s.get("id") == sid), None)
            if target is None:
                raise ValueError(f"Sunset '{sid}' not found.")
            if args.get("title"):
                target["title"] = str(args["title"]).strip()
            if args.get("date") and qserver._is_valid_iso(args["date"]):
                target["date"] = args["date"]
            if args.get("pillar") in qserver.VALID_PILLARS:
                target["pillar"] = args["pillar"]
            if args.get("progressPct") is not None:
                target["progressPct"] = max(0, min(100, int(args["progressPct"])))
            if "note" in args:
                target["note"] = str(args["note"] or "").strip()
            state["profile"]["updatedAt"] = qserver._now_iso()
            self.store.write(state, refresh_derived=True, include_journal=False)
            return {
                "ok": True,
                "action": "update",
                "sunset": target,
                "daysLeft": qserver._days_between(ref_date, str(target.get("date") or "")),
            }

        raise ValueError(f"Unsupported sunset action: {action}")

    def _tool_focus_session(self, args: Dict[str, Any]) -> Dict[str, Any]:
        action = str(args.get("action") or "summary").strip()
        state = self.store.read()
        date_key = qserver._resolve_date(state, args.get("date"))

        if action == "log_session":
            mode = str(args.get("mode") or "pomodoro_25")
            default_dur = 50 if mode in ("deep_50", "pomodoro_50") else 25
            dur = max(1, min(360, int(args.get("durationMin") or default_dur)))
            now_iso = qserver._now_iso()
            intention = str(args.get("intention") or "").strip()
            note_txt = str(args.get("notes") or "").strip()
            sess = {
                "id": qserver._uid("fs"),
                "date": date_key,
                "mode": mode,
                "plannedMin": dur,
                "actualMin": dur,
                "durationMin": dur,
                "questId": args.get("questId"),
                "questTitle": intention,
                "intention": intention,
                "pillar": "academics",
                "interceptsResisted": 0,
                "completed": True,
                "startedAt": now_iso,
                "endedAt": now_iso,
                "completedAt": now_iso,
                "note": note_txt,
                "notes": note_txt,
            }
            state.setdefault("focusSessions", []).insert(0, sess)
            state["profile"]["focusMinutesTotal"] = int(state["profile"].get("focusMinutesTotal") or 0) + dur
            fstats = state.setdefault("focusStats", {"totalIntercepts": 0, "totalSessions": 0})
            fstats["totalSessions"] = int(fstats.get("totalSessions") or 0) + 1
            state["profile"]["updatedAt"] = now_iso
            self.store.write(state, refresh_derived=True, include_journal=False)
            return {"ok": True, "action": "log_session", "session": sess}

        if action == "log_intercept":
            now_iso = qserver._now_iso()
            intercept = {
                "id": qserver._uid("int"),
                "date": date_key,
                "trigger": str(args.get("trigger") or "Phone/tab urge").strip(),
                "notes": str(args.get("notes") or "").strip(),
                "loggedAt": now_iso,
            }
            state.setdefault("distractionIntercepts", []).insert(0, intercept)
            log = qserver._ensure_day_log(state, date_key)
            log.setdefault("intercepts", []).append(intercept)
            fstats = state.setdefault("focusStats", {"totalIntercepts": 0, "totalSessions": 0})
            fstats["totalIntercepts"] = int(fstats.get("totalIntercepts") or 0) + 1
            state["profile"]["updatedAt"] = now_iso
            self.store.write(state, refresh_derived=True, include_journal=False)
            return {
                "ok": True,
                "action": "log_intercept",
                "intercept": intercept,
                "todayInterceptCount": len(log["intercepts"]),
            }

        if action == "summary":
            sessions = state.get("focusSessions") or []
            today_sessions = [s for s in sessions if s.get("date") == date_key]
            log = (state.get("dailyLogs") or {}).get(date_key) or {}
            today_intercepts = log.get("intercepts") or [
                i for i in (state.get("distractionIntercepts") or []) if i.get("date") == date_key
            ]
            return {
                "ok": True,
                "date": date_key,
                "todayFocusMin": sum(int(s.get("actualMin") or s.get("durationMin") or 0) for s in today_sessions),
                "todaySessionCount": len(today_sessions),
                "todayInterceptCount": len(today_intercepts),
                "totalSessions": len(sessions),
                "focusMinutesTotal": int(state.get("profile", {}).get("focusMinutesTotal") or 0),
                "recentSessions": sessions[:5],
            }

        raise ValueError(f"Unsupported focus_session action: {action}")

    def _tool_run_review(self, args: Dict[str, Any]) -> Dict[str, Any]:
        state = self.store.read()
        period = str(args.get("period") or "weekly")
        return {"ok": True, **qserver.compute_arc_review(state, period=period, date_iso=args.get("date"))}

    def _tool_update_ui_preferences(self, args: Dict[str, Any]) -> Dict[str, Any]:
        state = self.store.read()
        updated = qserver.update_ui_preferences(state, args)
        if not updated:
            raise ValueError("No valid preference fields provided.")
        self.store.write(state, refresh_derived=True, include_journal=False)
        return {"ok": True, "updated": updated, "profile": state.get("profile", {})}

    def _fetch_remote_state(
        self,
        gh_path: str,
        runner: Callable[[List[str], Optional[str], int], Tuple[int, str, str]],
        repo: str,
        file_path: str,
    ) -> Tuple[Optional[Dict[str, Any]], Optional[str], Optional[str]]:
        """Fetch remote JSON state + blob SHA via `gh api`. Returns (state, sha, error)."""
        rc, out, err = runner([gh_path, "api", f"repos/{repo}/contents/{file_path}"], None, 25)
        if rc != 0:
            combined = f"{out}\n{err}"
            if "404" in combined or "Not Found" in combined:
                return None, None, None
            first_line = (err or out or "gh api fetch failed").strip().splitlines()[0]
            return None, None, first_line
        try:
            meta = json.loads(out)
            sha = meta.get("sha")
            raw_content = str(meta.get("content") or "").replace("\n", "")
            decoded = base64.b64decode(raw_content).decode("utf-8")
            remote_state = json.loads(decoded)
            if not isinstance(remote_state, dict):
                return None, sha, "Remote state JSON is not an object."
            return remote_state, sha, None
        except Exception as exc:
            return None, None, f"Failed to decode remote state: {exc}"

    def _push_remote_state(
        self,
        gh_path: str,
        runner: Callable[[List[str], Optional[str], int], Tuple[int, str, str]],
        repo: str,
        file_path: str,
        state: Dict[str, Any],
        sha: Optional[str],
        message: str,
    ) -> Tuple[bool, Optional[str], Optional[str], bool]:
        """Push JSON state via `gh api -X PUT --input -`. Returns (ok, new_sha, error, is_conflict)."""
        encoded = base64.b64encode((json.dumps(state, indent=2, ensure_ascii=False) + "\n").encode("utf-8")).decode("ascii")
        payload: Dict[str, Any] = {"message": message, "content": encoded}
        if sha:
            payload["sha"] = sha
        rc, out, err = runner(
            [gh_path, "api", "-X", "PUT", f"repos/{repo}/contents/{file_path}", "--input", "-"],
            json.dumps(payload),
            30,
        )
        if rc != 0:
            combined = f"{out}\n{err}"
            is_conflict = "409" in combined or "does not match" in combined.lower()
            first_line = (err or out or "gh api push failed").strip().splitlines()[0]
            return False, None, first_line, is_conflict
        try:
            resp = json.loads(out) if out.strip() else {}
            new_sha = (resp.get("content") or {}).get("sha") or sha
            return True, new_sha, None, False
        except json.JSONDecodeError:
            return True, sha, None, False

    def _tool_cloud_sync(self, args: Dict[str, Any]) -> Dict[str, Any]:
        direction = str(args.get("direction") or "sync").strip().lower()
        if direction not in ("sync", "pull", "push"):
            raise ValueError(f"Invalid direction '{direction}'. Expected 'sync', 'pull', or 'push'.")
        repo = str(args.get("repo") or DEFAULT_CLOUD_REPO).strip()
        file_path = str(args.get("filePath") or DEFAULT_CLOUD_FILE).strip().lstrip("/")
        if "/" not in repo:
            raise ValueError("Invalid repo format. Expected 'owner/name'.")

        runner = self.gh_cli_runner or _default_gh_runner
        gh_path = self.gh_bin if self.gh_bin is not None else shutil.which("gh")
        local_state = self.store.read()

        if not gh_path:
            gdocs_sync.refresh_derived_files(local_state, self.store.data_dir, include_journal=True)
            return {
                "ok": False,
                "mode": "offline_or_missing_gh",
                "direction": direction,
                "repo": repo,
                "filePath": file_path,
                "contextRefreshed": True,
                "error": "`gh` CLI not found on PATH. Local state & antigravity_context.md remain intact.",
            }

        remote_state, remote_sha, fetch_err = self._fetch_remote_state(gh_path, runner, repo, file_path)
        if fetch_err:
            gdocs_sync.refresh_derived_files(local_state, self.store.data_dir, include_journal=True)
            return {
                "ok": False,
                "mode": "offline_or_unauthenticated",
                "direction": direction,
                "repo": repo,
                "filePath": file_path,
                "contextRefreshed": True,
                "error": f"GitHub cloud sync skipped ({fetch_err}). Local state & antigravity_context.md remain intact.",
            }

        now_iso = qserver._now_iso()
        if direction == "pull":
            if remote_state is None:
                gdocs_sync.refresh_derived_files(local_state, self.store.data_dir, include_journal=True)
                return {
                    "ok": True,
                    "mode": "remote_empty",
                    "direction": "pull",
                    "repo": repo,
                    "filePath": file_path,
                    "merged": False,
                    "contextRefreshed": True,
                    "note": "Remote state file does not exist yet; local state unchanged.",
                }
            merged_state = merge_states(local_state, remote_state)
            sync_meta = merged_state.setdefault("agentSync", {})
            sync_meta["lastCloudSyncAt"] = now_iso
            sync_meta["cloudRepo"] = repo
            self.store.write(merged_state, refresh_derived=True, include_journal=True)
            return {
                "ok": True,
                "mode": "cloud_pulled",
                "direction": "pull",
                "repo": repo,
                "filePath": file_path,
                "sha": remote_sha,
                "merged": True,
                "contextRefreshed": True,
                "syncedAt": now_iso,
            }

        # sync or push
        merged = False
        if direction == "sync" and remote_state is not None:
            final_state = merge_states(local_state, remote_state)
            merged = True
        else:
            final_state = copy.deepcopy(local_state)

        sync_meta = final_state.setdefault("agentSync", {})
        sync_meta["lastCloudSyncAt"] = now_iso
        sync_meta["cloudRepo"] = repo

        commit_msg = str(args.get("message") or f"QuestOS MCP {direction} ({now_iso[:16]}Z)").strip()
        pushed_ok, new_sha, push_err, is_conflict = self._push_remote_state(
            gh_path, runner, repo, file_path, final_state, remote_sha, commit_msg
        )

        # Single 409 conflict retry with fresh merge
        if not pushed_ok and is_conflict:
            retry_remote, retry_sha, retry_err = self._fetch_remote_state(gh_path, runner, repo, file_path)
            if not retry_err and retry_remote is not None:
                final_state = merge_states(final_state, retry_remote)
                merged = True
                pushed_ok, new_sha, push_err, _ = self._push_remote_state(
                    gh_path, runner, repo, file_path, final_state, retry_sha, commit_msg
                )

        # Always persist merged local state & refresh context even if push failed transiently
        self.store.write(final_state, refresh_derived=True, include_journal=True)

        if not pushed_ok:
            return {
                "ok": False,
                "mode": "push_failed_local_saved",
                "direction": direction,
                "repo": repo,
                "filePath": file_path,
                "merged": merged,
                "contextRefreshed": True,
                "error": f"Failed to push to GitHub ({push_err}). Local state & antigravity_context.md saved.",
            }

        return {
            "ok": True,
            "mode": "cloud_synced" if direction == "sync" else "cloud_pushed",
            "direction": direction,
            "repo": repo,
            "filePath": file_path,
            "sha": new_sha,
            "merged": merged,
            "contextRefreshed": True,
            "syncedAt": now_iso,
        }

    # ------------------------------------------------------------------
    # JSON-RPC 2.0 / MCP Dispatch
    # ------------------------------------------------------------------

    def _error_response(self, req_id: Any, code: int, message: str) -> Dict[str, Any]:
        return {"jsonrpc": "2.0", "id": req_id, "error": {"code": code, "message": message}}

    def _ok_response(self, req_id: Any, result: Any) -> Dict[str, Any]:
        return {"jsonrpc": "2.0", "id": req_id, "result": result}

    def handle_request(self, request: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        if not isinstance(request, dict) or request.get("jsonrpc") != "2.0":
            return self._error_response(request.get("id") if isinstance(request, dict) else None, -32600, "Invalid Request")

        method = request.get("method")
        req_id = request.get("id")
        params = request.get("params") or {}
        is_notification = "id" not in request

        if not isinstance(method, str):
            return None if is_notification else self._error_response(req_id, -32600, "Missing method")

        # Notifications produce no response
        if method.startswith("notifications/") or is_notification:
            return None

        if method == "initialize":
            return self._ok_response(req_id, {
                "protocolVersion": PROTOCOL_VERSION,
                "capabilities": {
                    "tools": {"listChanged": False},
                    "resources": {"subscribe": False, "listChanged": False},
                },
                "serverInfo": SERVER_INFO,
            })

        if method == "ping":
            return self._ok_response(req_id, {})

        if method == "tools/list":
            return self._ok_response(req_id, {"tools": TOOL_DEFINITIONS})

        if method == "resources/list":
            return self._ok_response(req_id, {"resources": RESOURCES_LIST})

        if method == "resources/read":
            uri = params.get("uri") if isinstance(params, dict) else None
            if uri == "questos://context":
                try:
                    state = self.store.read()
                    ctx = gdocs_sync.write_antigravity_context(state, self.store.data_dir)
                    return self._ok_response(req_id, {
                        "contents": [{"uri": uri, "mimeType": "text/markdown", "text": ctx["markdown"]}]
                    })
                except Exception as exc:
                    return self._error_response(req_id, -32603, str(exc))
            if uri == "questos://state":
                try:
                    state = self.store.read()
                    return self._ok_response(req_id, {
                        "contents": [{"uri": uri, "mimeType": "application/json", "text": json.dumps(state, indent=2, ensure_ascii=False)}]
                    })
                except Exception as exc:
                    return self._error_response(req_id, -32603, str(exc))
            return self._error_response(req_id, -32602, f"Unknown resource URI: {uri}")

        if method == "tools/call":
            if not isinstance(params, dict) or not isinstance(params.get("name"), str):
                return self._error_response(req_id, -32602, "tools/call requires 'name'.")
            tool_name = params["name"]
            tool_args = params.get("arguments") or {}
            if not isinstance(tool_args, dict):
                return self._error_response(req_id, -32602, "Tool 'arguments' must be a JSON object.")
            handler = self._tool_handlers.get(tool_name)
            if handler is None:
                return self._error_response(req_id, -32601, f"Unknown tool: {tool_name}")
            try:
                result = handler(tool_args)
                return self._ok_response(req_id, {
                    "content": [{"type": "text", "text": json.dumps(result, indent=2, ensure_ascii=False)}],
                    "isError": False,
                })
            except Exception as exc:
                return self._ok_response(req_id, {
                    "content": [{"type": "text", "text": json.dumps({"ok": False, "error": str(exc)}, ensure_ascii=False)}],
                    "isError": True,
                })

        return self._error_response(req_id, -32601, f"Method not found: {method}")

    def serve_stdio(self, in_stream: Optional[TextIO] = None, out_stream: Optional[TextIO] = None) -> None:
        reader = in_stream if in_stream is not None else sys.stdin
        writer = out_stream if out_stream is not None else sys.stdout
        for raw_line in reader:
            line = raw_line.strip()
            if not line:
                continue
            try:
                msg = json.loads(line)
            except json.JSONDecodeError as exc:
                err = self._error_response(None, -32700, f"Parse error: {exc}")
                writer.write(json.dumps(err, ensure_ascii=False) + "\n")
                writer.flush()
                continue
            resp = self.handle_request(msg)
            if resp is not None:
                writer.write(json.dumps(resp, ensure_ascii=False) + "\n")
                writer.flush()


def main() -> None:
    parser = argparse.ArgumentParser(description="QuestOS v2 MCP stdio JSON-RPC 2.0 server")
    parser.add_argument(
        "--state-path",
        default=os.environ.get("QUESTOS_STATE_PATH", str(qserver.DEFAULT_STATE_PATH)),
        help="Path to QuestOS state.json",
    )
    args = parser.parse_args()
    store = qserver.StateStore(Path(args.state_path).resolve())
    srv = QuestOSMCPServer(store)
    srv.serve_stdio()


if __name__ == "__main__":
    main()
