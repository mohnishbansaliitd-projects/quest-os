#!/usr/bin/env python3
"""QuestOS v2 — Zero-dependency Local Workspace Bridge Server & Shared Domain Engine.

Serves the QuestOS v2 static PWA (including `./fonts/*.woff2` & `./icons/*`),
uploaded inbox media (`/media/<filename>`), and exposes a thread-safe JSON API
backed by `ai-os/data/quest_os/state.json` (configurable via --state-path).

Every state mutation atomically persists `state.json` and refreshes
`antigravity_context.md` + local Markdown journals (`journal/*.md`).

Python 3.9+ compatible (pure stdlib, zero external pip packages).
"""
from __future__ import annotations

import argparse
import base64
import binascii
import copy
import datetime as dt
import json
import mimetypes
import os
import re
import tempfile
import threading
import uuid
from collections import Counter
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Tuple
from urllib.parse import parse_qs, unquote, urlparse

import gdocs_sync

APP_DIR = Path(__file__).resolve().parent
DEFAULT_STATE_PATH = APP_DIR.parents[1] / "data" / "quest_os" / "state.json"

REQUIRED_KEYS = (
    "profile",
    "sunsets",
    "pillars",
    "monthlyArcs",
    "weeklyMilestones",
    "dailyLogs",
    "scheduleTemplate",
    "agentSync",
    "calendarEvents",
    "journalEntries",
)

VALID_TIERS = {"vitality": 60, "main": 75, "side": 25}
VALID_PILLARS = {
    "vitality",
    "academics",
    "commitments",
    "philosophy",
    "ai_fluency",
    "joy_social",
}
VALID_TIME_SLOTS = {"morning_lhc", "post_gym", "evening", "night", "weekend"}
VALID_SHIELDS = {"protected_night", "exam_mode", "party_recovery", "rest_reset"}
VALID_CONTEXT_MODES = {
    "normal": {"label": "Normal", "mainCap": 4, "pauseTags": []},
    "exam_crunch": {
        "label": "Exam-Crunch",
        "mainCap": 3,
        "pauseTags": ["debating", "youtube", "ai_fluency", "bnc", "party"],
    },
    "travel": {
        "label": "Travel",
        "mainCap": 2,
        "pauseTags": ["bsp", "youtube", "bnc"],
    },
    "recovery": {
        "label": "Recovery",
        "mainCap": 2,
        "pauseTags": ["bsp", "ai_fluency", "youtube", "bnc"],
    },
}
VALID_PHILOSOPHY_LENSES = {
    "stoicism",
    "existentialism",
    "vedanta_gita",
    "buddhism",
    "absurdism",
    "self_inquiry",
}
VALID_FRICTION_TAGS = {"wrong_slot", "over_scoped", "low_energy", "classes_late", "distracted"}
WELLBEING_AUTO_PAUSE_TAGS = {"bsp", "ai_fluency", "youtube", "bnc"}

MAX_IMAGE_BYTES = 8 * 1024 * 1024  # 8 MB decoded image cap
MAX_JSON_BODY_BYTES = 12 * 1024 * 1024  # Allows ~8MB binary base64 JSON payloads
ALLOWED_IMAGE_MIMES: Dict[str, str] = {
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/webp": ".webp",
    "image/gif": ".gif",
    "image/heic": ".heic",
    "image/heif": ".heif",
}

DAY_KEY_MAP = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]

mimetypes.add_type("application/manifest+json", ".webmanifest")
mimetypes.add_type("application/javascript", ".mjs")
mimetypes.add_type("font/woff2", ".woff2")
mimetypes.add_type("font/woff", ".woff")
mimetypes.add_type("image/webp", ".webp")
mimetypes.add_type("image/svg+xml", ".svg")


def _now_iso() -> str:
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def _is_valid_iso(value: Any) -> bool:
    if not isinstance(value, str) or len(value) != 10:
        return False
    try:
        dt.date.fromisoformat(value)
        return True
    except ValueError:
        return False


def _add_days(iso: str, delta: int) -> str:
    return (dt.date.fromisoformat(iso) + dt.timedelta(days=delta)).isoformat()


def _days_between(from_iso: str, to_iso: str) -> int:
    try:
        return (dt.date.fromisoformat(to_iso) - dt.date.fromisoformat(from_iso)).days
    except ValueError:
        return 0


def _uid(prefix: str = "q") -> str:
    return f"{prefix}_{uuid.uuid4().hex[:10]}"


def _hhmm_to_min(hhmm: str) -> Optional[int]:
    if not isinstance(hhmm, str):
        return None
    m = re.match(r"^(\d{1,2}):(\d{2})$", hhmm.strip())
    if not m:
        return None
    h, mn = int(m.group(1)), int(m.group(2))
    if 0 <= h <= 23 and 0 <= mn <= 59:
        return h * 60 + mn
    return None


def _min_to_hhmm(total_min: int) -> str:
    clamped = max(0, min(23 * 60 + 59, int(total_min)))
    return f"{clamped // 60:02d}:{clamped % 60:02d}"


def _resolve_date(state: Dict[str, Any], date_iso: Optional[str] = None) -> str:
    if date_iso and _is_valid_iso(date_iso):
        return date_iso
    today = dt.date.today().isoformat()
    logs = state.get("dailyLogs") or {}
    if today in logs:
        return today
    valid_dates = sorted([d for d in logs.keys() if _is_valid_iso(d)])
    if valid_dates:
        return valid_dates[-1]
    return today


def ensure_v2_collections(state: Dict[str, Any]) -> Dict[str, Any]:
    """Ensure all QuestOS v2 top-level keys exist cleanly without breaking v1 states."""
    state.setdefault("schemaVersion", 2)
    profile = state.setdefault("profile", {})
    profile.setdefault("name", "Mohnish")
    profile.setdefault("theme", "dark")
    profile.setdefault("soundMuted", False)
    profile.setdefault("activeWeekParity", "A")
    profile.setdefault("clockShiftMinutes", 0)
    profile.setdefault("contextMode", state.get("contextMode") or "normal")
    profile.setdefault("shortcutsEnabled", True)
    state["contextMode"] = profile["contextMode"]

    pillars = state.setdefault("pillars", {})
    if "philosophy" not in pillars:
        pillars["philosophy"] = {
            "id": "philosophy",
            "name": "Philosophy & Dharma",
            "shortName": "Philosophy",
            "accentDark": "#D6C7A9",
            "accentLight": "#8C7853",
            "weeklyHoursTarget": 3,
            "status": "reflective",
            "description": "Stoicism, Existentialism, Bhagavad Gita / Vedanta, and grounded self-inquiry.",
            "xp": 180,
            "level": 1,
            "rankTitle": "Initiate",
        }

    state.setdefault("sunsets", [])
    state.setdefault("monthlyArcs", [])
    state.setdefault("weeklyMilestones", [])
    state.setdefault("dailyLogs", {})
    state.setdefault("scheduleTemplate", {"weekA": {}, "weekB": {}})
    state.setdefault("calendarEvents", [])
    state.setdefault("journalEntries", [])
    state.setdefault("inboxMedia", [])
    state.setdefault("focusSessions", [])
    state.setdefault("focusStats", {"totalIntercepts": 0, "totalSessions": len(state.get("focusSessions") or [])})
    state.setdefault("circuitBreakerLogs", [])
    state.setdefault("distractionIntercepts", [])
    profile.setdefault("focusMinutesTotal", 0)
    state.setdefault(
        "agentSync",
        {
            "adapterMode": "local_bridge",
            "serverUrl": "",
            "lastSyncAt": None,
            "history": [],
            "rollbackSnapshot": None,
        },
    )
    return state


def _recompute_levels(state: Dict[str, Any]) -> None:
    profile = state.setdefault("profile", {})
    total_xp = max(0, int(round(float(profile.get("totalXP", 0) or 0))))
    profile["totalXP"] = total_xp
    profile["level"] = (total_xp // 400) + 1
    titles = [
        "Initiate",
        "Steady Seeker",
        "Rhythm Keeper",
        "Focus Architect",
        "Pace Guardian",
        "Deep Builder",
        "Calm Strategist",
        "Systems Master",
        "Equilibrium Lead",
        "Zenith Steward",
    ]
    profile["rankTitle"] = titles[min(len(titles) - 1, profile["level"] - 1)]
    profile["updatedAt"] = _now_iso()


def _adjust_xp(state: Dict[str, Any], pillar_id: str, delta: int) -> None:
    profile = state.setdefault("profile", {})
    profile["totalXP"] = max(0, int(profile.get("totalXP", 0) or 0) + delta)
    pillars = state.setdefault("pillars", {})
    if pillar_id in pillars:
        p = pillars[pillar_id]
        p["xp"] = max(0, int(p.get("xp", 0) or 0) + delta)
        p["level"] = (p["xp"] // 250) + 1
    _recompute_levels(state)


def _ensure_day_log(state: Dict[str, Any], date_iso: str) -> Dict[str, Any]:
    logs = state.setdefault("dailyLogs", {})
    if date_iso not in logs:
        logs[date_iso] = {
            "date": date_iso,
            "pulse": {
                "sleep": "7h",
                "sleepHours": 7.0,
                "mind": "okay",
                "energy": "medium",
                "energyLevel": "steady",
                "stateWord": "Composed",
                "stressTag": "none",
            },
            "activeShield": None,
            "shieldRewarded": False,
            "shutdownDone": False,
            "note": "",
            "stoicDeck": {},
            "detours": [],
            "intercepts": [],
            "quests": [],
        }
    log = logs[date_iso]
    log.setdefault("stoicDeck", {})
    log.setdefault("detours", [])
    log.setdefault("intercepts", [])
    log.setdefault("quests", [])
    return log


def _make_quest(raw: Dict[str, Any]) -> Dict[str, Any]:
    tier = raw.get("tier") if raw.get("tier") in VALID_TIERS else "main"
    pillar = raw.get("pillar") if raw.get("pillar") in VALID_PILLARS else "commitments"
    slot = raw.get("timeSlot") if raw.get("timeSlot") in VALID_TIME_SLOTS else "morning_lhc"
    tags = [str(t).strip().lower() for t in (raw.get("tags") or []) if str(t).strip()]
    xp = max(5, min(200, int(round(float(raw.get("xp") or VALID_TIERS[tier])))))
    duration = max(5, min(600, int(round(float(raw.get("durationMin") or 45)))))
    return {
        "id": str(raw.get("id") or _uid("q")),
        "title": str(raw.get("title", "")).strip(),
        "tier": tier,
        "pillar": pillar,
        "xp": xp,
        "timeSlot": slot,
        "durationMin": duration,
        "completed": bool(raw.get("completed", False)),
        "completedAt": raw.get("completedAt"),
        "tags": tags,
        "milestoneId": raw.get("milestoneId"),
        "nonEssential": bool(raw.get("nonEssential", False)),
        "slipped": bool(raw.get("slipped", False)),
        "frictionTag": raw.get("frictionTag"),
        "slipNote": str(raw.get("slipNote", "")),
        "pausedByWellbeing": bool(raw.get("pausedByWellbeing", False)),
        "pausedByShield": raw.get("pausedByShield"),
        "note": str(raw.get("note", "")),
    }


def _make_calendar_event(raw: Dict[str, Any], default_date: str) -> Dict[str, Any]:
    ev_date = raw.get("date") if _is_valid_iso(raw.get("date")) else default_date
    start_time = str(raw.get("startTime") or "10:00").strip()
    start_min = _hhmm_to_min(start_time)
    if start_min is None:
        start_time = "10:00"
        start_min = 600
    duration_min = max(10, min(720, int(round(float(raw.get("durationMin") or 60)))))
    end_time = str(raw.get("endTime") or "").strip()
    if _hhmm_to_min(end_time) is None:
        end_time = _min_to_hhmm(start_min + duration_min)
    else:
        end_min = _hhmm_to_min(end_time) or (start_min + duration_min)
        if end_min > start_min:
            duration_min = end_min - start_min

    pillar = raw.get("pillar") if raw.get("pillar") in VALID_PILLARS else "academics"
    remind_days = max(0, min(60, int(round(float(raw.get("remindDaysBefore") or 0)))))
    note_text = str(raw.get("note") or raw.get("notes") or "").strip()
    return {
        "id": str(raw.get("id") or _uid("ev")),
        "title": str(raw.get("title") or "").strip(),
        "date": ev_date,
        "startTime": start_time,
        "endTime": end_time,
        "durationMin": duration_min,
        "anchored": bool(raw.get("anchored", True)),
        "pillar": pillar,
        "kind": str(raw.get("kind") or ("tutorial" if "tutorial" in str(raw.get("title") or "").lower() else "event")),
        "location": str(raw.get("location") or "").strip(),
        "remindDaysBefore": remind_days,
        "reminderDismissed": bool(raw.get("reminderDismissed", False)),
        "note": note_text,
        "notes": note_text,
        "source": str(raw.get("source") or "agent"),
        "createdAt": str(raw.get("createdAt") or _now_iso()),
    }


def _make_journal_entry(raw: Dict[str, Any], default_date: str) -> Dict[str, Any]:
    entry_date = raw.get("date") if _is_valid_iso(raw.get("date")) else default_date
    raw_changes = raw.get("minorChanges")
    if isinstance(raw_changes, list):
        minor_changes = [str(c).strip() for c in raw_changes if str(c).strip()][:5]
    elif isinstance(raw_changes, str) and raw_changes.strip():
        minor_changes = [line.strip("- ").strip() for line in raw_changes.splitlines() if line.strip()][:5]
    else:
        minor_changes = []

    raw_lenses = raw.get("philosophyLenses") or raw.get("lenses") or []
    lenses: List[str] = []
    for lens in raw_lenses:
        k = str(lens).strip().lower()
        if k in VALID_PHILOSOPHY_LENSES and k not in lenses:
            lenses.append(k)

    now_iso = _now_iso()
    return {
        "id": str(raw.get("id") or _uid("jr")),
        "date": entry_date,
        "title": str(raw.get("title") or f"Reflection · {entry_date}").strip(),
        "body": str(raw.get("body") or "").strip(),
        "minorChanges": minor_changes,
        "whatBotheredMe": str(raw.get("whatBotheredMe") or "").strip(),
        "inMyControl": str(raw.get("inMyControl") or "").strip(),
        "outsideMyControl": str(raw.get("outsideMyControl") or "").strip(),
        "philosophyLenses": lenses,
        "syncedToGDocsAt": raw.get("syncedToGDocsAt"),
        "gdocUrl": raw.get("gdocUrl"),
        "createdAt": str(raw.get("createdAt") or now_iso),
        "updatedAt": now_iso,
    }


def _apply_context_and_wellbeing_pauses(state: Dict[str, Any], target_date: str) -> None:
    log = _ensure_day_log(state, target_date)
    pulse = log.get("pulse") or {}
    prev_pulse = (state.get("dailyLogs") or {}).get(_add_days(target_date, -1), {}).get("pulse") or {}
    context_mode = str(state.get("profile", {}).get("contextMode") or state.get("contextMode") or "normal")
    mode_cfg = VALID_CONTEXT_MODES.get(context_mode, VALID_CONTEXT_MODES["normal"])
    mode_pause_tags = set(mode_cfg["pauseTags"])

    is_red = (
        pulse.get("mind") == "anxious"
        or log.get("activeShield") == "rest_reset"
        or context_mode == "recovery"
        or (pulse.get("sleep") == "<6.5h" and prev_pulse.get("sleep") == "<6.5h")
    )

    for q in log.get("quests") or []:
        if q.get("tier") == "vitality":
            q["pausedByWellbeing"] = False
            continue
        q_tags = set(q.get("tags") or [])
        should_pause_wellbeing = bool(
            is_red and (q.get("nonEssential") or q.get("pillar") == "ai_fluency" or (q_tags & WELLBEING_AUTO_PAUSE_TAGS))
        )
        should_pause_mode = bool(mode_pause_tags and (q_tags & mode_pause_tags))
        q["pausedByWellbeing"] = should_pause_wellbeing or should_pause_mode


# ---------------------------------------------------------------------------
# Natural-Language Quick Capture & Flexible Campus Timeline Engine
# ---------------------------------------------------------------------------

def parse_natural_capture(text: str, ref_date: Optional[str] = None) -> Dict[str, Any]:
    """Parse natural-language input into either a quest or an anchored calendar event."""
    raw = str(text or "").strip()
    if not raw:
        raise ValueError("Capture text cannot be empty.")

    base_date = ref_date if (ref_date and _is_valid_iso(ref_date)) else dt.date.today().isoformat()
    working = raw

    # Extract explicit date YYYY-MM-DD
    target_date = base_date
    date_match = re.search(r"\b(\d{4}-\d{2}-\d{2})\b", working)
    if date_match and _is_valid_iso(date_match.group(1)):
        target_date = date_match.group(1)
        working = working[: date_match.start()] + " " + working[date_match.end() :]
    elif re.search(r"\btomorrow\b", working, flags=re.IGNORECASE):
        target_date = _add_days(base_date, 1)
        working = re.sub(r"\btomorrow\b", " ", working, count=1, flags=re.IGNORECASE)
    elif re.search(r"\btoday\b", working, flags=re.IGNORECASE):
        target_date = base_date
        working = re.sub(r"\btoday\b", " ", working, count=1, flags=re.IGNORECASE)

    # Extract remind Nd / remind N days
    remind_days = 0
    rem_match = re.search(r"\bremind(?:\s+me)?\s+(\d+)\s*(?:d|day|days)\b", working, flags=re.IGNORECASE)
    if rem_match:
        remind_days = max(0, min(60, int(rem_match.group(1))))
        working = working[: rem_match.start()] + " " + working[rem_match.end() :]

    # Extract duration (e.g. 90m, 45min, 1.5h, 2hr)
    duration_min = 60
    dur_found = False
    dur_m = re.search(r"\b(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours|m|min|mins|minute|minutes)\b", working, flags=re.IGNORECASE)
    if dur_m:
        val = float(dur_m.group(1))
        unit = dur_m.group(2).lower()
        duration_min = int(round(val * 60)) if unit.startswith("h") else int(round(val))
        duration_min = max(10, min(600, duration_min))
        dur_found = True
        working = working[: dur_m.start()] + " " + working[dur_m.end() :]

    # Extract time (15:00 or 10am / 3:30pm)
    start_time: Optional[str] = None
    t24 = re.search(r"\b([01]?\d|2[0-3]):([0-5]\d)\b", working)
    if t24:
        start_time = f"{int(t24.group(1)):02d}:{int(t24.group(2)):02d}"
        working = working[: t24.start()] + " " + working[t24.end() :]
    else:
        t12 = re.search(r"\b(1[0-2]|[1-9])(?::([0-5]\d))?\s*(am|pm)\b", working, flags=re.IGNORECASE)
        if t12:
            hr = int(t12.group(1))
            mn = int(t12.group(2) or 0)
            ap = t12.group(3).lower()
            if ap == "pm" and hr != 12:
                hr += 12
            elif ap == "am" and hr == 12:
                hr = 0
            start_time = f"{hr:02d}:{mn:02d}"
            working = working[: t12.start()] + " " + working[t12.end() :]

    # Extract hashtags for pillar & tags
    hashtags = re.findall(r"#([A-Za-z0-9_-]+)", working)
    working = re.sub(r"#[A-Za-z0-9_-]+", " ", working)
    tags = [h.lower() for h in hashtags]

    explicit_flex = bool(re.search(r"\bflex\b", working, flags=re.IGNORECASE))
    if explicit_flex:
        working = re.sub(r"\bflex\b", " ", working, count=1, flags=re.IGNORECASE)
    explicit_anchored = bool(re.search(r"\banchored\b", working, flags=re.IGNORECASE))
    if explicit_anchored:
        working = re.sub(r"\banchored\b", " ", working, count=1, flags=re.IGNORECASE)

    title = re.sub(r"\s+", " ", working).strip(" ,-@")
    if not title:
        title = raw

    # Infer pillar from hashtags or keywords
    lower_all = f"{raw.lower()} {' '.join(tags)}"
    pillar = "commitments"
    for h in tags:
        if h in VALID_PILLARS:
            pillar = h
            break
    else:
        if any(k in lower_all for k in ("dsa", "col1101", "nptel", "tutorial", "lecture", "exam", "quiz", "cgpa", "lab", "class")):
            pillar = "academics"
        elif any(k in lower_all for k in ("seneca", "marcus", "epictetus", "stoic", "gita", "vedanta", "dharma", "philosophy", "camus", "frankl")):
            pillar = "philosophy"
        elif any(k in lower_all for k in ("gym", "sleep", "walk", "run", "mobility", "reading", "family", "counselor")):
            pillar = "vitality"
        elif any(k in lower_all for k in ("ai", "agent", "llm", "colab", "youtube")):
            pillar = "ai_fluency"
        elif any(k in lower_all for k in ("coffee", "friend", "friends", "debate", "debating", "bsw", "bnc", "party", "dinner")):
            pillar = "joy_social"

    is_calendar_keyword = any(
        k in lower_all for k in ("tutorial", "lecture", "class", "lab", "exam", "quiz", "seminar", "meeting", "deadline", "viva")
    )
    is_calendar_event = bool(
        remind_days > 0
        or explicit_anchored
        or (start_time is not None and is_calendar_keyword)
        or (date_match is not None and start_time is not None)
    )

    if is_calendar_event:
        st = start_time or "10:00"
        st_min = _hhmm_to_min(st) or 600
        end_time = _min_to_hhmm(st_min + duration_min)
        return {
            "kind": "calendar_event",
            "date": target_date,
            "event": _make_calendar_event(
                {
                    "title": title,
                    "date": target_date,
                    "startTime": st,
                    "endTime": end_time,
                    "durationMin": duration_min,
                    "anchored": not explicit_flex,
                    "pillar": pillar,
                    "remindDaysBefore": remind_days,
                    "source": "quick_capture",
                },
                target_date,
            ),
        }

    # Map start_time to timeSlot for quests
    time_slot = "morning_lhc"
    if start_time:
        st_min = _hhmm_to_min(start_time) or 600
        if st_min < 13 * 60:
            time_slot = "morning_lhc"
        elif st_min < 18 * 60:
            time_slot = "post_gym"
        elif st_min < 21 * 60:
            time_slot = "evening"
        else:
            time_slot = "night"
    elif pillar == "vitality":
        time_slot = "post_gym"
    elif pillar in ("philosophy", "joy_social"):
        time_slot = "evening"

    tier = "vitality" if pillar == "vitality" else ("side" if (explicit_flex or pillar in ("joy_social", "ai_fluency")) else "main")
    if not dur_found:
        duration_min = 45 if tier == "main" else 30

    return {
        "kind": "quest",
        "date": target_date,
        "quest": _make_quest(
            {
                "title": title,
                "tier": tier,
                "pillar": pillar,
                "timeSlot": time_slot,
                "durationMin": duration_min,
                "tags": tags,
                "nonEssential": tier == "side",
            }
        ),
    }


def apply_spontaneous_detour(
    state: Dict[str, Any],
    date_iso: str,
    title: str,
    start_time: str = "16:00",
    duration_min: int = 45,
) -> Dict[str, Any]:
    """Log a spontaneous outing/coffee/walk and shift ONLY unanchored flex blocks gently."""
    ensure_v2_collections(state)
    date_key = _resolve_date(state, date_iso)
    dur = max(10, min(360, int(round(float(duration_min or 45)))))
    st_min = _hhmm_to_min(start_time)
    if st_min is None:
        start_time = "16:00"
        st_min = 16 * 60
    end_min = st_min + dur
    end_time = _min_to_hhmm(end_min)

    detour = {
        "id": _uid("det"),
        "date": date_key,
        "title": str(title or "Spontaneous College Detour").strip(),
        "startTime": start_time,
        "endTime": end_time,
        "durationMin": dur,
        "loggedAt": _now_iso(),
    }

    log = _ensure_day_log(state, date_key)
    log.setdefault("detours", []).append(detour)

    # Shift ONLY unanchored calendar events on the same day that overlap or start during/after detour
    anchored_intervals: List[Tuple[int, int]] = [(st_min, end_min)]
    for ev in state.get("calendarEvents") or []:
        if ev.get("date") == date_key and ev.get("anchored", True):
            es = _hhmm_to_min(ev.get("startTime", ""))
            ee = _hhmm_to_min(ev.get("endTime", ""))
            if es is not None and ee is not None:
                anchored_intervals.append((es, ee))

    shifted_events: List[Dict[str, Any]] = []
    untouched_anchored: List[str] = []
    for ev in state.get("calendarEvents") or []:
        if ev.get("date") != date_key:
            continue
        if ev.get("anchored", True):
            untouched_anchored.append(str(ev.get("title", "")))
            continue
        es = _hhmm_to_min(ev.get("startTime", ""))
        ee = _hhmm_to_min(ev.get("endTime", ""))
        if es is None or ee is None:
            continue
        ev_dur = max(15, ee - es)
        # Only shift if overlapping the detour window
        if es < end_min and ee > st_min:
            new_start = end_min
            # Gently hop past any anchored block so we never collide with a class
            for _ in range(10):
                collided = False
                for a_s, a_e in sorted(anchored_intervals):
                    if new_start < a_e and (new_start + ev_dur) > a_s:
                        new_start = a_e + 5
                        collided = True
                        break
                if not collided:
                    break
            old_start = ev["startTime"]
            ev["startTime"] = _min_to_hhmm(new_start)
            ev["endTime"] = _min_to_hhmm(new_start + ev_dur)
            anchored_intervals.append((new_start, new_start + ev_dur))
            shifted_events.append({
                "id": ev.get("id"),
                "title": ev.get("title"),
                "from": old_start,
                "to": ev["startTime"],
            })

    state.setdefault("profile", {})["updatedAt"] = _now_iso()
    return {
        "detour": detour,
        "shiftedFlexBlocks": shifted_events,
        "anchoredUntouched": untouched_anchored,
        "note": "Detour logged cleanly. Anchored classes untouched; overlapping flex blocks shifted with zero guilt.",
    }


def match_campus_gaps(state: Dict[str, Any], date_iso: Optional[str] = None) -> Dict[str, Any]:
    """Find open 40–100m campus windows between busy blocks and suggest matching quests + social debrief."""
    ensure_v2_collections(state)
    date_key = _resolve_date(state, date_iso)
    day_idx = dt.date.fromisoformat(date_key).weekday()
    day_name = DAY_KEY_MAP[day_idx]
    parity = "weekB" if state.get("profile", {}).get("activeWeekParity") == "B" else "weekA"

    busy: List[Tuple[int, int, str]] = []
    # Collect anchored/calendar events for the date
    for ev in state.get("calendarEvents") or []:
        if ev.get("date") != date_key:
            continue
        es = _hhmm_to_min(ev.get("startTime", ""))
        ee = _hhmm_to_min(ev.get("endTime", ""))
        if es is not None and ee is not None and ee > es:
            busy.append((es, ee, str(ev.get("title", "Event"))))

    # Collect detours
    log = (state.get("dailyLogs") or {}).get(date_key) or {}
    for det in log.get("detours") or []:
        ds = _hhmm_to_min(det.get("startTime", ""))
        de = _hhmm_to_min(det.get("endTime", ""))
        if ds is not None and de is not None and de > ds:
            busy.append((ds, de, str(det.get("title", "Detour"))))

    # If no explicit daytime calendar events exist, pull protected/class slots from scheduleTemplate
    if not busy:
        slots = (state.get("scheduleTemplate") or {}).get(parity, {}).get(day_name) or []
        for sl in slots:
            kind = str(sl.get("kind") or "")
            if kind in ("sleep",):
                continue
            ss = _hhmm_to_min(sl.get("start", ""))
            se = _hhmm_to_min(sl.get("end", ""))
            if ss is not None and se is not None and se > ss:
                # Don't block the entire 09:00-17:00 lump if it's the generic campus placeholder
                if (se - ss) >= 360 and "lhc" in str(sl.get("title", "")).lower():
                    busy.append((9 * 60, 10 * 60 + 30, "Morning Lecture Block"))
                    busy.append((12 * 60, 13 * 60, "Midday Lecture Block"))
                    busy.append((14 * 60 + 30, 16 * 60, "Afternoon Lab / Tutorial"))
                else:
                    busy.append((ss, se, str(sl.get("title", "Scheduled Block"))))

    # Merge overlapping busy intervals inside active campus window (08:30 - 21:00)
    win_start, win_end = 8 * 60 + 30, 21 * 60
    clamped = sorted((max(win_start, s), min(win_end, e), t) for s, e, t in busy if e > win_start and s < win_end)
    merged: List[Tuple[int, int]] = []
    for s, e, _ in clamped:
        if not merged or s > merged[-1][1]:
            merged.append((s, e))
        else:
            merged[-1] = (merged[-1][0], max(merged[-1][1], e))

    gaps: List[Dict[str, Any]] = []
    cursor = win_start
    for s, e in merged:
        if s - cursor >= 35:
            gaps.append({"start": _min_to_hhmm(cursor), "end": _min_to_hhmm(s), "durationMin": s - cursor})
        cursor = max(cursor, e)
    if win_end - cursor >= 35:
        gaps.append({"start": _min_to_hhmm(cursor), "end": _min_to_hhmm(win_end), "durationMin": win_end - cursor})

    pending_quests = [
        q for q in (log.get("quests") or [])
        if not q.get("completed") and not q.get("pausedByWellbeing") and not q.get("pausedByShield")
    ]

    matches: List[Dict[str, Any]] = []
    for gap in gaps:
        dur = gap["durationMin"]
        fit_quests = [
            {
                "id": q.get("id"),
                "title": q.get("title"),
                "pillar": q.get("pillar"),
                "durationMin": int(q.get("durationMin") or 45),
                "kind": "quest",
            }
            for q in pending_quests
            if int(q.get("durationMin") or 45) <= dur
        ][:3]
        suggestions = list(fit_quests)
        suggestions.append({
            "id": "social_debrief_20m",
            "title": "20m short debrief with a friend",
            "pillar": "joy_social",
            "durationMin": 20,
            "kind": "social_option",
        })
        matches.append({
            "start": gap["start"],
            "end": gap["end"],
            "durationMin": dur,
            "isPrimeCampusGap": 40 <= dur <= 100,
            "suggestions": suggestions,
        })

    return {
        "date": date_key,
        "gapCount": len(matches),
        "gaps": matches,
    }


def log_checkin(
    state: Dict[str, Any],
    date_iso: Optional[str] = None,
    energy_level: Optional[str] = None,
    state_word: Optional[str] = None,
    sleep: Optional[str] = None,
    mind: Optional[str] = None,
    energy: Optional[str] = None,
    in_my_control: Optional[str] = None,
    outside_my_control: Optional[str] = None,
) -> Dict[str, Any]:
    """Record 2-tap Emotion & Bandwidth check-in with grounded Stoic/Existentialist guidance."""
    ensure_v2_collections(state)
    date_key = _resolve_date(state, date_iso)
    log = _ensure_day_log(state, date_key)

    energy_map = {
        "high": ("high", 100),
        "steady": ("medium", 80),
        "low": ("low", 60),
        "depleted": ("low", 40),
    }
    e_lvl = str(energy_level or "").strip().lower()
    if e_lvl not in energy_map:
        legacy_e = str(energy or log.get("pulse", {}).get("energy") or "medium").lower()
        e_lvl = "high" if legacy_e == "high" else ("low" if legacy_e == "low" else "steady")

    pulse_energy, capacity_pct = energy_map[e_lvl]
    s_word = str(state_word or log.get("checkin", {}).get("stateWord") or "Composed").strip()

    if sleep in ("<6.5h", "7h", "8h+"):
        log.setdefault("pulse", {})["sleep"] = sleep
    cur_sleep = log.get("pulse", {}).get("sleep") or "7h"

    if mind in ("calm", "okay", "stretched", "anxious"):
        log.setdefault("pulse", {})["mind"] = mind
    else:
        word_to_mind = {
            "sharp": "calm",
            "composed": "calm",
            "restless": "okay",
            "stretched": "stretched",
            "heavy": "stretched",
            "burned out": "anxious",
        }
        log.setdefault("pulse", {})["mind"] = word_to_mind.get(s_word.lower(), "okay")
    pulse_obj = log.setdefault("pulse", {})
    pulse_obj["energy"] = pulse_energy
    pulse_obj["energyLevel"] = e_lvl
    pulse_obj["stateWord"] = s_word
    if cur_sleep == "8h+":
        pulse_obj["sleepHours"] = 8.0
    elif cur_sleep == "7h":
        pulse_obj["sleepHours"] = 7.0
    elif cur_sleep == "<6.5h":
        pulse_obj["sleepHours"] = 5.8

    # Pragmatic sleep-debt check
    prev_sleep = (state.get("dailyLogs") or {}).get(_add_days(date_key, -1), {}).get("pulse", {}).get("sleep")
    consecutive_short = (1 if cur_sleep == "<6.5h" else 0) + (1 if (cur_sleep == "<6.5h" and prev_sleep == "<6.5h") else 0)
    if consecutive_short >= 2 or e_lvl == "depleted":
        capacity_pct = min(capacity_pct, 45)
        guidance = (
            "Two short nights or depleted fuel: trim to 2 essential blocks, protect 8h sleep tonight, "
            "and drop non-essential campus noise without negotiation."
        )
    elif cur_sleep == "<6.5h" or e_lvl == "low":
        capacity_pct = min(capacity_pct, 65)
        guidance = (
            "One short night is manageable—do not dramatize it. Put your single hardest academic block first "
            "and avoid late-evening scope creep."
        )
    else:
        guidance = (
            "Clear signal. Separate what belongs to your will from campus noise, execute your anchored blocks, "
            "and wrap academics cleanly by 7:30 PM."
        )

    checkin_record = {
        "energyLevel": e_lvl,
        "stateWord": s_word,
        "capacityPct": capacity_pct,
        "sleep": cur_sleep,
        "consecutiveShortNights": consecutive_short,
        "guidance": guidance,
        "inMyControl": str(in_my_control or "").strip(),
        "outsideMyControl": str(outside_my_control or "").strip(),
        "updatedAt": _now_iso(),
    }
    log["checkin"] = checkin_record
    if in_my_control or outside_my_control:
        log.setdefault("stoicDeck", {})["dichotomy"] = {
            "inMyControl": checkin_record["inMyControl"],
            "outsideMyControl": checkin_record["outsideMyControl"],
            "updatedAt": checkin_record["updatedAt"],
        }
    _apply_context_and_wellbeing_pauses(state, date_key)
    state.setdefault("profile", {})["updatedAt"] = _now_iso()
    return {"date": date_key, "checkin": checkin_record}


# ---------------------------------------------------------------------------
# Patch v1 & v2 Validation, Application & Rollback
# ---------------------------------------------------------------------------

def validate_patch(raw_patch: Any) -> Tuple[bool, List[str], Optional[Dict[str, Any]]]:
    errors: List[str] = []
    if not isinstance(raw_patch, dict):
        return False, ["Patch must be a JSON object."], None

    schema = raw_patch.get("schema")
    if schema and schema not in ("questos_patch_v1", "questos_patch_v2"):
        errors.append(f'Unsupported patch schema "{schema}". Expected "questos_patch_v1" or "questos_patch_v2".')

    target_date = raw_patch.get("targetDate")
    if target_date is not None and not _is_valid_iso(target_date):
        errors.append(f'Invalid targetDate "{target_date}". Use YYYY-MM-DD.')
    if not target_date:
        target_date = dt.date.today().isoformat()

    set_shield = raw_patch.get("setShield")
    if set_shield is not None and set_shield != "none" and set_shield not in VALID_SHIELDS:
        errors.append(f'Unknown shield "{set_shield}".')

    set_context_mode = raw_patch.get("setContextMode")
    if set_context_mode is not None and set_context_mode not in VALID_CONTEXT_MODES:
        errors.append(f'Unknown contextMode "{set_context_mode}".')

    add_quests_raw = raw_patch.get("addQuests", [])
    if not isinstance(add_quests_raw, list):
        errors.append("addQuests must be an array.")
        add_quests_raw = []
    add_quests: List[Dict[str, Any]] = []
    for idx, q in enumerate(add_quests_raw):
        if not isinstance(q, dict) or not str(q.get("title", "")).strip():
            errors.append(f'addQuests[{idx}] requires a non-empty "title".')
            continue
        add_quests.append(_make_quest(q))

    add_events_raw = raw_patch.get("addCalendarEvents", [])
    if not isinstance(add_events_raw, list):
        errors.append("addCalendarEvents must be an array.")
        add_events_raw = []
    add_events: List[Dict[str, Any]] = []
    for idx, ev in enumerate(add_events_raw):
        if not isinstance(ev, dict) or not str(ev.get("title", "")).strip():
            errors.append(f'addCalendarEvents[{idx}] requires a non-empty "title".')
            continue
        add_events.append(_make_calendar_event(ev, target_date))

    add_journal_raw = raw_patch.get("addJournalEntries", [])
    if not isinstance(add_journal_raw, list):
        errors.append("addJournalEntries must be an array.")
        add_journal_raw = []
    add_journals = [_make_journal_entry(e, target_date) for e in add_journal_raw if isinstance(e, dict)]

    add_detours_raw = raw_patch.get("logDetours")
    if add_detours_raw is None:
        add_detours_raw = raw_patch.get("addDetours", [])
    if not isinstance(add_detours_raw, list):
        errors.append("logDetours / addDetours must be an array.")
        add_detours_raw = []
    add_detours = [d for d in add_detours_raw if isinstance(d, dict) and str(d.get("title", "")).strip()]

    update_quests = [u for u in (raw_patch.get("updateQuests") or []) if isinstance(u, dict) and isinstance(u.get("id"), str)]
    defer_quests = [d for d in (raw_patch.get("deferQuests") or []) if isinstance(d, dict) and isinstance(d.get("id"), str)]
    remove_ids = [r for r in (raw_patch.get("removeQuestIds") or []) if isinstance(r, str)]
    remove_event_ids = [r for r in (raw_patch.get("removeCalendarEventIds") or []) if isinstance(r, str)]
    update_milestones = [m for m in (raw_patch.get("updateMilestones") or []) if isinstance(m, dict) and isinstance(m.get("id"), str)]
    update_sunsets = [s for s in (raw_patch.get("updateSunsets") or []) if isinstance(s, dict) and isinstance(s.get("id"), str)]
    ui_prefs = raw_patch.get("updateUiPreferences") if isinstance(raw_patch.get("updateUiPreferences"), dict) else {}

    if errors:
        return False, errors, None

    return True, [], {
        "schema": schema or "questos_patch_v2",
        "targetDate": target_date,
        "coachNote": str(raw_patch.get("coachNote", "")).strip(),
        "setShield": set_shield,
        "setContextMode": set_context_mode,
        "addQuests": add_quests,
        "updateQuests": update_quests,
        "deferQuests": defer_quests,
        "removeQuestIds": remove_ids,
        "updateMilestones": update_milestones,
        "addCalendarEvents": add_events,
        "removeCalendarEventIds": remove_event_ids,
        "addDetours": add_detours,
        "addJournalEntries": add_journals,
        "updateSunsets": update_sunsets,
        "updateUiPreferences": ui_prefs,
    }


def apply_patch(state: Dict[str, Any], raw_patch: Any) -> Tuple[Dict[str, Any], Dict[str, Any]]:
    ok, errors, patch = validate_patch(raw_patch)
    if not ok or patch is None:
        raise ValueError(" ".join(errors))

    rollback_snapshot = {
        "profile": copy.deepcopy(state.get("profile", {})),
        "pillars": copy.deepcopy(state.get("pillars", {})),
        "weeklyMilestones": copy.deepcopy(state.get("weeklyMilestones", [])),
        "dailyLogs": copy.deepcopy(state.get("dailyLogs", {})),
        "calendarEvents": copy.deepcopy(state.get("calendarEvents", [])),
        "journalEntries": copy.deepcopy(state.get("journalEntries", [])),
        "sunsets": copy.deepcopy(state.get("sunsets", [])),
        "contextMode": state.get("contextMode"),
        "savedAt": _now_iso(),
    }

    nxt = ensure_v2_collections(copy.deepcopy(state))
    target_date = patch["targetDate"]
    log = _ensure_day_log(nxt, target_date)
    if patch["coachNote"]:
        log["note"] = patch["coachNote"]

    if patch["removeQuestIds"]:
        rm = set(patch["removeQuestIds"])
        log["quests"] = [q for q in log.get("quests", []) if q.get("id") not in rm]

    for upd in patch["updateQuests"]:
        for q in log.get("quests", []):
            if q.get("id") == upd["id"]:
                if upd.get("title"):
                    q["title"] = str(upd["title"]).strip()
                if upd.get("tier") in VALID_TIERS:
                    q["tier"] = upd["tier"]
                if upd.get("pillar") in VALID_PILLARS:
                    q["pillar"] = upd["pillar"]
                if upd.get("timeSlot") in VALID_TIME_SLOTS:
                    q["timeSlot"] = upd["timeSlot"]
                if upd.get("durationMin") is not None:
                    q["durationMin"] = max(5, int(round(float(upd["durationMin"]))))
                if upd.get("xp") is not None:
                    q["xp"] = max(5, int(round(float(upd["xp"]))))
                if "completed" in upd:
                    q["completed"] = bool(upd["completed"])
                    q["completedAt"] = _now_iso() if q["completed"] else None
                if "note" in upd:
                    q["note"] = str(upd.get("note") or "")
                break

    for df in patch["deferQuests"]:
        idx = next((i for i, q in enumerate(log.get("quests", [])) if q.get("id") == df["id"]), None)
        if idx is None:
            continue
        moved = log["quests"].pop(idx)
        dest_date = df.get("toDate") if _is_valid_iso(df.get("toDate")) else _add_days(target_date, 1)
        dest_log = _ensure_day_log(nxt, dest_date)
        moved["slipped"] = False
        moved["frictionTag"] = None
        moved["slipNote"] = ""
        dest_log.setdefault("quests", []).append(moved)

    for q in patch["addQuests"]:
        log.setdefault("quests", []).append(q)

    if patch["removeCalendarEventIds"]:
        rm_ev = set(patch["removeCalendarEventIds"])
        nxt["calendarEvents"] = [e for e in nxt.get("calendarEvents", []) if e.get("id") not in rm_ev]

    for ev in patch["addCalendarEvents"]:
        nxt.setdefault("calendarEvents", []).append(ev)

    for det in patch["addDetours"]:
        apply_spontaneous_detour(
            nxt,
            det.get("date") or target_date,
            str(det.get("title")),
            str(det.get("startTime") or "16:00"),
            int(det.get("durationMin") or 45),
        )

    for je in patch["addJournalEntries"]:
        nxt.setdefault("journalEntries", []).append(je)

    if patch["setContextMode"]:
        nxt["profile"]["contextMode"] = patch["setContextMode"]
        nxt["contextMode"] = patch["setContextMode"]

    if patch["setShield"] == "none":
        log["activeShield"] = None
    elif patch["setShield"] in VALID_SHIELDS:
        log["activeShield"] = patch["setShield"]
        if not log.get("shieldRewarded"):
            log["shieldRewarded"] = True
            _adjust_xp(nxt, "vitality", 50)
            counts = nxt.setdefault("profile", {}).setdefault("shieldCounts", {})
            counts[patch["setShield"]] = int(counts.get(patch["setShield"], 0)) + 1

    for m_upd in patch["updateMilestones"]:
        for ms in nxt.get("weeklyMilestones", []):
            if ms.get("id") == m_upd["id"]:
                if m_upd.get("delta") is not None:
                    ms["current"] = max(0, round(float(ms.get("current", 0)) + float(m_upd["delta"]), 1))
                elif m_upd.get("current") is not None:
                    ms["current"] = max(0, float(m_upd["current"]))
                break

    for s_upd in patch["updateSunsets"]:
        for s in nxt.get("sunsets", []):
            if s.get("id") == s_upd["id"]:
                if s_upd.get("progressPct") is not None:
                    s["progressPct"] = max(0, min(100, int(round(float(s_upd["progressPct"])))))
                if s_upd.get("date") and _is_valid_iso(s_upd["date"]):
                    s["date"] = s_upd["date"]
                if "note" in s_upd:
                    s["note"] = str(s_upd.get("note") or "")
                break

    if patch["updateUiPreferences"]:
        update_ui_preferences(nxt, patch["updateUiPreferences"])

    _apply_context_and_wellbeing_pauses(nxt, target_date)

    summary = {
        "id": _uid("pat"),
        "schema": patch["schema"],
        "appliedAt": _now_iso(),
        "targetDate": target_date,
        "coachNote": patch["coachNote"],
        "setShield": patch["setShield"],
        "setContextMode": patch["setContextMode"],
        "addCount": len(patch["addQuests"]),
        "addTitles": [q["title"] for q in patch["addQuests"]],
        "addEventCount": len(patch["addCalendarEvents"]),
        "addDetourCount": len(patch["addDetours"]),
        "addJournalCount": len(patch["addJournalEntries"]),
        "updateCount": len(patch["updateQuests"]),
        "deferCount": len(patch["deferQuests"]),
        "removeCount": len(patch["removeQuestIds"]),
        "milestoneCount": len(patch["updateMilestones"]),
    }

    sync = nxt.setdefault("agentSync", {"adapterMode": "local_bridge", "serverUrl": "", "history": []})
    sync["lastSyncAt"] = summary["appliedAt"]
    sync["rollbackSnapshot"] = rollback_snapshot
    sync["history"] = [summary] + list(sync.get("history") or [])[:19]
    nxt.setdefault("profile", {})["updatedAt"] = summary["appliedAt"]

    return nxt, summary


def rollback_state(state: Dict[str, Any]) -> Dict[str, Any]:
    snap = (state.get("agentSync") or {}).get("rollbackSnapshot")
    if not snap:
        raise ValueError("No rollback snapshot available.")
    nxt = copy.deepcopy(state)
    nxt["profile"] = copy.deepcopy(snap["profile"])
    nxt["pillars"] = copy.deepcopy(snap["pillars"])
    nxt["weeklyMilestones"] = copy.deepcopy(snap["weeklyMilestones"])
    nxt["dailyLogs"] = copy.deepcopy(snap["dailyLogs"])
    if "calendarEvents" in snap:
        nxt["calendarEvents"] = copy.deepcopy(snap["calendarEvents"])
    if "journalEntries" in snap:
        nxt["journalEntries"] = copy.deepcopy(snap["journalEntries"])
    if "sunsets" in snap:
        nxt["sunsets"] = copy.deepcopy(snap["sunsets"])
    if "contextMode" in snap and snap["contextMode"] is not None:
        nxt["contextMode"] = snap["contextMode"]
    nxt["agentSync"]["rollbackSnapshot"] = None
    nxt["profile"]["updatedAt"] = _now_iso()
    return nxt


def update_ui_preferences(state: Dict[str, Any], prefs: Dict[str, Any]) -> Dict[str, Any]:
    ensure_v2_collections(state)
    profile = state["profile"]
    updated: Dict[str, Any] = {}
    if prefs.get("theme") in ("dark", "light"):
        profile["theme"] = prefs["theme"]
        updated["theme"] = prefs["theme"]
    if "soundMuted" in prefs and prefs["soundMuted"] is not None:
        profile["soundMuted"] = bool(prefs["soundMuted"])
        updated["soundMuted"] = profile["soundMuted"]
    if prefs.get("activeWeekParity") in ("A", "B"):
        profile["activeWeekParity"] = prefs["activeWeekParity"]
        updated["activeWeekParity"] = prefs["activeWeekParity"]
    if prefs.get("clockShiftMinutes") is not None:
        shift = max(-180, min(180, int(round(float(prefs["clockShiftMinutes"])))))
        profile["clockShiftMinutes"] = shift
        updated["clockShiftMinutes"] = shift
    if "shortcutsEnabled" in prefs and prefs["shortcutsEnabled"] is not None:
        profile["shortcutsEnabled"] = bool(prefs["shortcutsEnabled"])
        updated["shortcutsEnabled"] = profile["shortcutsEnabled"]
    if prefs.get("contextMode") in VALID_CONTEXT_MODES:
        profile["contextMode"] = prefs["contextMode"]
        state["contextMode"] = prefs["contextMode"]
        updated["contextMode"] = prefs["contextMode"]
    profile["updatedAt"] = _now_iso()
    return updated


# ---------------------------------------------------------------------------
# Image Upload & Inbox Media Handling
# ---------------------------------------------------------------------------

def _sanitize_image_filename(raw_name: str, mime_type: str) -> str:
    base = Path(str(raw_name or "capture")).name
    stem = re.sub(r"[^A-Za-z0-9._-]+", "_", Path(base).stem).strip("._") or "capture"
    stem = stem[:48]
    ext = ALLOWED_IMAGE_MIMES.get(mime_type.lower(), ".png")
    stamp = dt.datetime.now(dt.timezone.utc).strftime("%Y%m%d_%H%M%S")
    return f"{stamp}_{uuid.uuid4().hex[:6]}_{stem}{ext}"


def save_inbox_image(
    state: Dict[str, Any],
    data_dir: Path,
    filename: str,
    mime_type: str,
    data_base64: str,
    caption: str = "",
    date_iso: Optional[str] = None,
) -> Dict[str, Any]:
    ensure_v2_collections(state)
    raw_b64 = str(data_base64 or "").strip()
    if not raw_b64:
        raise ValueError("dataBase64 is required.")

    detected_mime = str(mime_type or "").strip().lower()
    if raw_b64.startswith("data:"):
        header, _, b64_part = raw_b64.partition(",")
        m = re.match(r"^data:([^;]+);base64$", header.strip(), flags=re.IGNORECASE)
        if m and not detected_mime:
            detected_mime = m.group(1).lower()
        raw_b64 = b64_part.strip()

    if not detected_mime:
        guessed, _ = mimetypes.guess_type(str(filename or ""))
        detected_mime = (guessed or "image/png").lower()

    if detected_mime not in ALLOWED_IMAGE_MIMES:
        raise ValueError(f'Unsupported image mimeType "{detected_mime}". Allowed: {", ".join(sorted(ALLOWED_IMAGE_MIMES))}.')

    try:
        image_bytes = base64.b64decode(raw_b64, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise ValueError(f"Invalid base64 image payload: {exc}")

    if not image_bytes:
        raise ValueError("Decoded image payload is empty.")
    if len(image_bytes) > MAX_IMAGE_BYTES:
        raise ValueError(f"Image exceeds maximum allowed size of {MAX_IMAGE_BYTES // (1024 * 1024)} MB.")

    safe_name = _sanitize_image_filename(filename, detected_mime)
    media_dir = data_dir / "inbox_media"
    media_dir.mkdir(parents=True, exist_ok=True)
    dest_path = (media_dir / safe_name).resolve()
    dest_path.relative_to(media_dir.resolve())

    fd, tmp_name = tempfile.mkstemp(prefix=".questos_img_", suffix=".tmp", dir=str(media_dir))
    try:
        with os.fdopen(fd, "wb") as handle:
            handle.write(image_bytes)
        os.replace(tmp_name, dest_path)
    except Exception:
        try:
            os.unlink(tmp_name)
        except OSError:
            pass
        raise

    item_date = date_iso if (date_iso and _is_valid_iso(date_iso)) else _resolve_date(state)
    item = {
        "id": _uid("img"),
        "filename": safe_name,
        "originalName": Path(str(filename or safe_name)).name,
        "mimeType": detected_mime,
        "sizeBytes": len(image_bytes),
        "caption": str(caption or "").strip(),
        "date": item_date,
        "url": f"/media/{safe_name}",
        "path": str(dest_path),
        "status": "pending",
        "agentNotes": "",
        "createdAt": _now_iso(),
        "resolvedAt": None,
    }
    state.setdefault("inboxMedia", []).insert(0, item)
    state.setdefault("profile", {})["updatedAt"] = item["createdAt"]
    return item


# ---------------------------------------------------------------------------
# Widget Payload & Reviews
# ---------------------------------------------------------------------------

def _short_sunset_label(title: str) -> str:
    clean = re.sub(r"[^A-Za-z0-9 ]+", "", str(title or "")).strip().upper()
    words = clean.split()
    if len(words) >= 2:
        return f"{words[0][:4]} {words[1][:3]}".strip()
    return clean[:7] or "SUNSET"


def build_widget_payload(state: Dict[str, Any], date_iso: Optional[str] = None) -> Dict[str, Any]:
    """Build compact JSON snapshot for iPhone Scriptable & WidgetKit widgets."""
    ensure_v2_collections(state)
    ref_date = _resolve_date(state, date_iso)
    profile = state.get("profile") or {}
    context_mode = str(profile.get("contextMode") or state.get("contextMode") or "normal")
    momentum_score = gdocs_sync.compute_momentum_score(state, ref_date)

    # Next timeline block (prefer upcoming calendarEvent today, fallback to scheduleTemplate)
    now_hhmm = dt.datetime.now().strftime("%H:%M")
    now_min = _hhmm_to_min(now_hhmm) or 0
    candidates: List[Tuple[int, Dict[str, Any]]] = []
    for ev in state.get("calendarEvents") or []:
        if ev.get("date") != ref_date:
            continue
        sm = _hhmm_to_min(ev.get("startTime", ""))
        em = _hhmm_to_min(ev.get("endTime", ""))
        dur = ev.get("durationMin") or ((em - sm) if (sm is not None and em is not None and em > sm) else 60)
        if sm is not None:
            candidates.append((sm, {
                "startTime": ev.get("startTime"),
                "endTime": ev.get("endTime"),
                "start": ev.get("startTime"),
                "end": ev.get("endTime"),
                "durationMin": int(dur),
                "title": ev.get("title"),
                "pillar": ev.get("pillar", "academics"),
                "anchored": bool(ev.get("anchored", True)),
            }))

    if not candidates:
        day_key = DAY_KEY_MAP[dt.date.fromisoformat(ref_date).weekday()]
        parity = "weekB" if profile.get("activeWeekParity") == "B" else "weekA"
        for sl in (state.get("scheduleTemplate") or {}).get(parity, {}).get(day_key) or []:
            sm = _hhmm_to_min(sl.get("start", ""))
            em = _hhmm_to_min(sl.get("end", ""))
            dur = (em - sm) if (sm is not None and em is not None and em > sm) else 60
            if sm is not None:
                candidates.append((sm, {
                    "startTime": sl.get("start"),
                    "endTime": sl.get("end"),
                    "start": sl.get("start"),
                    "end": sl.get("end"),
                    "durationMin": int(dur),
                    "title": sl.get("title"),
                    "pillar": sl.get("pillar", "vitality"),
                    "anchored": bool(sl.get("protected", False) or sl.get("anchored", False)),
                }))

    candidates.sort(key=lambda pair: pair[0])
    next_block: Optional[Dict[str, Any]] = None
    for sm, block in candidates:
        if sm >= now_min:
            next_block = block
            break
    if next_block is None and candidates:
        next_block = candidates[0][1]

    reminders = gdocs_sync.get_active_reminders(state, ref_date)

    sunsets_out = []
    for s in state.get("sunsets") or []:
        if not isinstance(s, dict):
            continue
        days_left = _days_between(ref_date, str(s.get("date") or "")) if _is_valid_iso(s.get("date")) else 0
        rem = max(0, days_left)
        short_code = _short_sunset_label(str(s.get("title", "")))
        sunsets_out.append({
            "id": s.get("id", ""),
            "code": short_code,
            "title": s.get("title", ""),
            "shortLabel": short_code,
            "date": s.get("date", ""),
            "daysRemaining": rem,
            "daysLeft": rem,
            "progressPct": int(s.get("progressPct") or 0),
        })

    # 7-day monochrome heatmap strip
    end_d = dt.date.fromisoformat(ref_date)
    logs = state.get("dailyLogs") or {}
    heatmap_7d: List[Dict[str, Any]] = []
    for offset in range(6, -1, -1):
        d_iso = (end_d - dt.timedelta(days=offset)).isoformat()
        dlog = logs.get(d_iso) or {}
        qs = [q for q in (dlog.get("quests") or []) if not q.get("pausedByWellbeing")]
        total = len(qs)
        done = sum(1 for q in qs if q.get("completed"))
        ratio = (done / float(total)) if total else 0.0
        score = int(round(ratio * 100))
        if total == 0:
            level = 0
        elif ratio >= 0.85:
            level = 4
        elif ratio >= 0.65:
            level = 3
        elif ratio >= 0.35:
            level = 2
        elif done > 0:
            level = 1
        else:
            level = 0
        heatmap_7d.append({
            "date": d_iso,
            "completed": done,
            "total": total,
            "score": score,
            "level": level,
        })

    return {
        "ok": True,
        "date": ref_date,
        "contextMode": context_mode,
        "momentumScore": momentum_score,
        "nextBlock": next_block,
        "activeReminders": reminders,
        "sunsets": sunsets_out,
        "heatmap7d": heatmap_7d,
        "dailyPrompt": gdocs_sync.get_daily_prompt(ref_date),
        "updatedAt": _now_iso(),
    }


def compute_arc_review(
    state: Dict[str, Any],
    period: str = "weekly",
    date_iso: Optional[str] = None,
) -> Dict[str, Any]:
    ensure_v2_collections(state)
    ref_date = _resolve_date(state, date_iso)
    days_span = 1 if period == "daily" else 7
    end_d = dt.date.fromisoformat(ref_date)
    logs = state.get("dailyLogs") or {}

    completed_total = 0
    planned_total = 0
    pillar_completed: Counter = Counter()
    friction_counts: Counter = Counter()
    detour_count = 0

    for offset in range(days_span):
        d_iso = (end_d - dt.timedelta(days=offset)).isoformat()
        dlog = logs.get(d_iso) or {}
        detour_count += len(dlog.get("detours") or [])
        for q in dlog.get("quests") or []:
            if q.get("pausedByWellbeing") or q.get("pausedByShield"):
                continue
            planned_total += 1
            if q.get("completed"):
                completed_total += 1
                pillar_completed[str(q.get("pillar") or "commitments")] += 1
            if q.get("slipped") and q.get("frictionTag"):
                friction_counts[str(q.get("frictionTag"))] += 1

    completion_pct = int(round((completed_total / float(planned_total)) * 100)) if planned_total else 0
    momentum_score = gdocs_sync.compute_momentum_score(state, ref_date)

    # Scope-creep check (e.g. >4 active mains on today or >2 ai_fluency blocks in week)
    today_quests = (logs.get(ref_date) or {}).get("quests") or []
    active_mains = [q for q in today_quests if q.get("tier") == "main" and not q.get("pausedByWellbeing")]
    scope_alerts: List[str] = []
    mode_cfg = VALID_CONTEXT_MODES.get(str(state.get("profile", {}).get("contextMode") or "normal"), VALID_CONTEXT_MODES["normal"])
    if len(active_mains) > mode_cfg["mainCap"]:
        scope_alerts.append(
            f"Today has {len(active_mains)} active Main Quests (cap for {mode_cfg['label']} mode is {mode_cfg['mainCap']})."
        )

    return {
        "period": "daily" if period == "daily" else "weekly",
        "date": ref_date,
        "momentumScore": momentum_score,
        "completionPct": completion_pct,
        "completedQuests": completed_total,
        "plannedQuests": planned_total,
        "detoursLogged": detour_count,
        "pillarCompleted": dict(pillar_completed),
        "topFrictionTags": [{"tag": k, "count": v} for k, v in friction_counts.most_common(3)],
        "scopeCreepAlerts": scope_alerts,
        "activeReminders": gdocs_sync.get_active_reminders(state, ref_date),
        "philosophyLenses": gdocs_sync.get_philosophy_lens_stats(state),
        "sunsets": build_widget_payload(state, ref_date)["sunsets"],
    }


# ---------------------------------------------------------------------------
# Thread-safe Atomic StateStore
# ---------------------------------------------------------------------------

class StateStore:
    def __init__(self, path: Path) -> None:
        self.path = path
        self.data_dir = path.parent
        self.lock = threading.Lock()

    def read(self) -> Dict[str, Any]:
        with self.lock:
            if not self.path.exists():
                raise FileNotFoundError(f"State file not found: {self.path}")
            with self.path.open("r", encoding="utf-8") as f:
                data = json.load(f)
            return ensure_v2_collections(data)

    def write(self, data: Dict[str, Any], refresh_derived: bool = True, include_journal: bool = True) -> None:
        with self.lock:
            ensure_v2_collections(data)
            self.path.parent.mkdir(parents=True, exist_ok=True)
            fd, tmp_name = tempfile.mkstemp(prefix=".questos_", suffix=".json", dir=str(self.path.parent))
            try:
                with os.fdopen(fd, "w", encoding="utf-8") as f:
                    json.dump(data, f, indent=2, ensure_ascii=False)
                    f.write("\n")
                os.replace(tmp_name, self.path)
            except Exception:
                try:
                    os.unlink(tmp_name)
                except OSError:
                    pass
                raise
            if refresh_derived:
                gdocs_sync.refresh_derived_files(data, self.data_dir, include_journal=include_journal)


# ---------------------------------------------------------------------------
# HTTP Request Handler
# ---------------------------------------------------------------------------

def make_handler(
    static_dir: Path,
    store: StateStore,
    gdocs_cli_runner: Optional[Callable[[List[str], int], Tuple[int, str, str]]] = None,
    gdocs_bin: Optional[str] = None,
):
    static_root = static_dir.resolve()
    media_root = (store.data_dir / "inbox_media").resolve()

    class QuestOSHandler(BaseHTTPRequestHandler):
        def log_message(self, fmt: str, *args: Any) -> None:
            return

        def _send_json(self, code: int, payload: Any) -> None:
            body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.send_header("Access-Control-Allow-Methods", "GET, PUT, POST, OPTIONS")
            self.end_headers()
            self.wfile.write(body)

        def _read_json_body(self, allow_empty: bool = False) -> Any:
            length = int(self.headers.get("Content-Length", "0") or "0")
            if length == 0 and allow_empty:
                return {}
            if length <= 0 or length > MAX_JSON_BODY_BYTES:
                raise ValueError("Invalid or oversized request body.")
            raw = self.rfile.read(length)
            return json.loads(raw.decode("utf-8"))

        def _serve_file(self, root: Path, rel: str, cache_control: Optional[str] = None) -> None:
            if "\x00" in rel or not rel:
                self._send_json(403, {"error": "Forbidden"})
                return
            candidate = (root / rel).resolve()
            try:
                candidate.relative_to(root)
            except ValueError:
                self._send_json(403, {"error": "Forbidden"})
                return
            if not candidate.is_file():
                self._send_json(404, {"error": "Not found"})
                return

            ctype, _ = mimetypes.guess_type(str(candidate))
            if candidate.suffix.lower() == ".woff2":
                ctype = "font/woff2"
            content = candidate.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", ctype or "application/octet-stream")
            self.send_header("Content-Length", str(len(content)))
            if cache_control:
                self.send_header("Cache-Control", cache_control)
            self.end_headers()
            self.wfile.write(content)

        def do_OPTIONS(self) -> None:
            self.send_response(HTTPStatus.NO_CONTENT)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.send_header("Access-Control-Allow-Methods", "GET, PUT, POST, OPTIONS")
            self.end_headers()

        def do_GET(self) -> None:
            parsed = urlparse(self.path)
            req_path = unquote(parsed.path)
            query = parse_qs(parsed.query)

            if req_path == "/api/health":
                self._send_json(200, {
                    "ok": True,
                    "service": "questos-bridge",
                    "version": "2.0",
                    "statePath": str(store.path),
                    "stateExists": store.path.exists(),
                    "contextPath": str(store.data_dir / "antigravity_context.md"),
                    "gdocsAvailable": bool(gdocs_bin if gdocs_bin is not None else gdocs_sync.find_gdocs_cli()),
                    "timestamp": _now_iso(),
                })
                return

            if req_path == "/api/state":
                try:
                    data = store.read()
                    self._send_json(200, data)
                except FileNotFoundError:
                    self._send_json(404, {"error": "state.json not found"})
                except json.JSONDecodeError:
                    self._send_json(500, {"error": "state.json is invalid JSON"})
                return

            if req_path == "/api/context":
                try:
                    data = store.read()
                    ref_date = query.get("date", [None])[0]
                    ctx = gdocs_sync.write_antigravity_context(data, store.data_dir, ref_date=ref_date)
                    self._send_json(200, {"ok": True, **ctx})
                except FileNotFoundError:
                    self._send_json(404, {"error": "state.json not found"})
                return

            if req_path == "/api/widget":
                try:
                    data = store.read()
                    ref_date = query.get("date", [None])[0]
                    self._send_json(200, build_widget_payload(data, date_iso=ref_date))
                except FileNotFoundError:
                    self._send_json(404, {"error": "state.json not found"})
                return

            if req_path.startswith("/media/"):
                rel_media = req_path[len("/media/") :]
                # Block subdirectories or traversal inside /media/
                if "/" in rel_media or "\\" in rel_media or ".." in rel_media:
                    self._send_json(403, {"error": "Forbidden"})
                    return
                media_root.mkdir(parents=True, exist_ok=True)
                self._serve_file(media_root, rel_media, cache_control="no-store")
                return

            # Safe static file serving with path-traversal protection
            if req_path in ("/", ""):
                rel = "index.html"
            else:
                rel = req_path.lstrip("/")
            self._serve_file(static_root, rel)

        def do_PUT(self) -> None:
            parsed = urlparse(self.path)
            if parsed.path != "/api/state":
                self._send_json(404, {"error": "Not found"})
                return
            try:
                payload = self._read_json_body()
                if not isinstance(payload, dict) or not any(k in payload for k in REQUIRED_KEYS):
                    self._send_json(400, {"error": "Invalid QuestOS state payload."})
                    return
                store.write(payload, refresh_derived=True, include_journal=True)
                self._send_json(200, {"ok": True, "updatedAt": payload.get("profile", {}).get("updatedAt")})
            except (ValueError, json.JSONDecodeError) as exc:
                self._send_json(400, {"error": str(exc)})

        def do_POST(self) -> None:
            parsed = urlparse(self.path)
            if parsed.path == "/api/patch":
                try:
                    patch = self._read_json_body()
                    current = store.read()
                    updated, summary = apply_patch(current, patch)
                    store.write(updated, refresh_derived=True, include_journal=True)
                    self._send_json(200, {"ok": True, "summary": summary, "state": updated})
                except FileNotFoundError:
                    self._send_json(404, {"error": "state.json not found"})
                except (ValueError, json.JSONDecodeError) as exc:
                    self._send_json(400, {"error": str(exc)})
                return

            if parsed.path == "/api/rollback":
                try:
                    current = store.read()
                    reverted = rollback_state(current)
                    store.write(reverted, refresh_derived=True, include_journal=True)
                    self._send_json(200, {"ok": True, "state": reverted})
                except FileNotFoundError:
                    self._send_json(404, {"error": "state.json not found"})
                except ValueError as exc:
                    self._send_json(400, {"error": str(exc)})
                return

            if parsed.path == "/api/upload-image":
                try:
                    body = self._read_json_body()
                    if not isinstance(body, dict):
                        raise ValueError("Request body must be a JSON object.")
                    current = store.read()
                    item = save_inbox_image(
                        current,
                        store.data_dir,
                        filename=str(body.get("filename") or "capture.png"),
                        mime_type=str(body.get("mimeType") or ""),
                        data_base64=str(body.get("dataBase64") or ""),
                        caption=str(body.get("caption") or ""),
                        date_iso=body.get("date"),
                    )
                    store.write(current, refresh_derived=True, include_journal=False)
                    self._send_json(200, {"ok": True, "item": item})
                except FileNotFoundError:
                    self._send_json(404, {"error": "state.json not found"})
                except (ValueError, json.JSONDecodeError) as exc:
                    self._send_json(400, {"error": str(exc)})
                return

            if parsed.path == "/api/journal/sync-gdocs":
                try:
                    body = self._read_json_body(allow_empty=True)
                    if not isinstance(body, dict):
                        body = {}
                    current = store.read()
                    result = gdocs_sync.sync_journal(
                        current,
                        store.data_dir,
                        gdoc_id=body.get("gdocId"),
                        title=str(body.get("title") or "QuestOS Stoic Journal"),
                        cli_runner=gdocs_cli_runner,
                        gdocs_bin=gdocs_bin,
                    )
                    if result.get("mode") == "gdocs_synced":
                        store.write(current, refresh_derived=False)
                    self._send_json(200, result)
                except FileNotFoundError:
                    self._send_json(404, {"error": "state.json not found"})
                except (ValueError, json.JSONDecodeError) as exc:
                    self._send_json(400, {"error": str(exc)})
                return

            self._send_json(404, {"error": "Not found"})

    return QuestOSHandler


def main() -> None:
    parser = argparse.ArgumentParser(description="QuestOS v2 local workspace bridge server")
    parser.add_argument("--host", default="127.0.0.1", help="Bind address (default: 127.0.0.1)")
    parser.add_argument("--port", type=int, default=8765, help="Port to listen on (default: 8765)")
    parser.add_argument("--lan", action="store_true", help="Bind to 0.0.0.0 for local Wi-Fi iPhone access")
    parser.add_argument("--state-path", default=str(DEFAULT_STATE_PATH), help="Path to state.json")
    args = parser.parse_args()

    host = "0.0.0.0" if args.lan else args.host
    store = StateStore(Path(args.state_path).resolve())
    server = ThreadingHTTPServer((host, args.port), make_handler(APP_DIR, store))
    print(f"QuestOS v2 bridge running at http://{host}:{args.port} (state: {store.path})")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down QuestOS v2 bridge.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
