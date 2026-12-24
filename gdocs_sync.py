#!/usr/bin/env python3
"""QuestOS v2 — Local Markdown Journal, Antigravity Live Context & Google Docs Sync.

Pure Python 3.9+ stdlib module (zero external dependencies).
- Exports journal entries to dated Markdown files (`journal/YYYY-MM-DD.md`)
  and a master chronological archive (`journal/QuestOS_Stoic_Journal_Full.md`).
- Compiles and writes `antigravity_context.md`, a live personal context brief
  so Antigravity always knows Mohnish's current state, philosophy insights,
  upcoming reminders, sunsets, momentum, and pending image inbox items.
- Syncs cleanly to Google Docs via the installed `gdocs` CLI when available
  and signed in; otherwise falls back gracefully to `local_markdown_ready`.
"""
from __future__ import annotations

import datetime as dt
import json
import os
import re
import shutil
import subprocess
import tempfile
from collections import Counter
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Tuple

PHILOSOPHY_LENS_LABELS: Dict[str, str] = {
    "stoicism": "Stoicism",
    "existentialism": "Existentialism",
    "vedanta_gita": "Bhagavad Gita / Vedanta",
    "buddhism": "Buddhism",
    "absurdism": "Absurdism",
    "self_inquiry": "Self-Inquiry",
}

STOIC_DAILY_PROMPTS: List[Dict[str, str]] = [
    {
        "author": "Marcus Aurelius",
        "lens": "stoicism",
        "prompt": "What is one small discipline today that is completely inside your control?",
    },
    {
        "author": "Seneca",
        "lens": "stoicism",
        "prompt": "Where are you rehearsing future friction instead of doing the single concrete step in front of you?",
    },
    {
        "author": "Epictetus",
        "lens": "stoicism",
        "prompt": "Separate today's bother into two columns: what belongs to your will, and what does not.",
    },
    {
        "author": "Bhagavad Gita 2.47",
        "lens": "vedanta_gita",
        "prompt": "Which block today deserves clean, unattached craft without obsessing over the scoreboard?",
    },
    {
        "author": "Viktor Frankl",
        "lens": "existentialism",
        "prompt": "Between stimulus and response there is a space. Where did you protect that space today?",
    },
    {
        "author": "Albert Camus",
        "lens": "absurdism",
        "prompt": "Even on a noisy campus day, what tiny ritual keeps your work lucid and self-authored?",
    },
    {
        "author": "Ramana Maharshi",
        "lens": "self_inquiry",
        "prompt": "What minor habit tweak (1–2 changes) would quietly dissolve the biggest recurring drag this week?",
    },
]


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


def _days_between(from_iso: str, to_iso: str) -> int:
    try:
        a = dt.date.fromisoformat(from_iso)
        b = dt.date.fromisoformat(to_iso)
        return (b - a).days
    except ValueError:
        return 0


def _resolve_ref_date(state: Dict[str, Any], ref_date: Optional[str] = None) -> str:
    if ref_date and _is_valid_iso(ref_date):
        return ref_date
    today = dt.date.today().isoformat()
    logs = state.get("dailyLogs") or {}
    if today in logs:
        return today
    valid_dates = sorted([d for d in logs.keys() if _is_valid_iso(d)])
    if valid_dates:
        return valid_dates[-1]
    return today


def _atomic_write_text(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(prefix=".questos_md_", suffix=".tmp", dir=str(path.parent))
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            handle.write(text)
        os.replace(tmp_name, path)
    except Exception:
        try:
            os.unlink(tmp_name)
        except OSError:
            pass
        raise


def get_daily_prompt(date_iso: str) -> Dict[str, str]:
    try:
        ordinal = dt.date.fromisoformat(date_iso).toordinal()
    except ValueError:
        ordinal = dt.date.today().toordinal()
    item = dict(STOIC_DAILY_PROMPTS[ordinal % len(STOIC_DAILY_PROMPTS)])
    item["text"] = item["prompt"]
    return item


def compute_momentum_score(state: Dict[str, Any], ref_date: str, window_days: int = 14) -> int:
    """Compute a resilient exponentially-weighted momentum score (0..100).

    Never snaps to 0 on a single missed day.
    """
    logs = state.get("dailyLogs") or {}
    try:
        end_d = dt.date.fromisoformat(ref_date)
    except ValueError:
        end_d = dt.date.today()

    weighted_sum = 0.0
    weight_total = 0.0
    decay = 0.86
    for offset in range(window_days):
        day_iso = (end_d - dt.timedelta(days=offset)).isoformat()
        log = logs.get(day_iso)
        weight = decay ** offset
        if not isinstance(log, dict):
            # Missing day contributes soft neutral decay rather than harsh zero
            day_score = 45.0
        else:
            quests = log.get("quests") or []
            active = [q for q in quests if not q.get("pausedByWellbeing") and not q.get("pausedByShield")]
            if active:
                done = sum(1 for q in active if q.get("completed"))
                completion_ratio = done / float(len(active))
            else:
                completion_ratio = 0.5
            bonus = 12.0 if log.get("shutdownDone") else 0.0
            bonus += 10.0 if log.get("activeShield") else 0.0
            day_score = min(100.0, round(completion_ratio * 82.0 + bonus, 1))
        weighted_sum += day_score * weight
        weight_total += weight

    if weight_total <= 0:
        return 50
    return max(0, min(100, int(round(weighted_sum / weight_total))))


def get_active_reminders(state: Dict[str, Any], ref_date: str) -> List[Dict[str, Any]]:
    """Return upcoming calendar events within their `remindDaysBefore` lead window."""
    events = state.get("calendarEvents") or []
    reminders: List[Dict[str, Any]] = []
    for ev in events:
        if not isinstance(ev, dict):
            continue
        ev_date = ev.get("date")
        if not _is_valid_iso(ev_date):
            continue
        if ev.get("reminderDismissed"):
            continue
        lead = int(ev.get("remindDaysBefore") or 0)
        days_until = _days_between(ref_date, ev_date)
        if 0 <= days_until <= max(0, lead):
            if days_until == 0:
                prefix = "Today"
            elif days_until == 1:
                prefix = "Tomorrow"
            else:
                prefix = f"{days_until}d until"
            reminders.append({
                "id": ev.get("id", ""),
                "title": ev.get("title", "Upcoming Event"),
                "date": ev_date,
                "startTime": ev.get("startTime", ""),
                "endTime": ev.get("endTime", ""),
                "location": ev.get("location", ""),
                "anchored": bool(ev.get("anchored", True)),
                "remindDaysBefore": lead,
                "daysUntil": days_until,
                "label": f"{prefix}: {ev.get('title', 'Event')}",
            })
    reminders.sort(key=lambda r: (r["daysUntil"], r["startTime"] or "99:99", r["title"]))
    return reminders


def get_philosophy_lens_stats(state: Dict[str, Any]) -> List[Dict[str, Any]]:
    entries = state.get("journalEntries") or []
    counts: Counter = Counter()
    for entry in entries:
        if not isinstance(entry, dict):
            continue
        lenses = entry.get("philosophyLenses") or entry.get("lenses") or []
        for lens in lenses:
            key = str(lens).strip().lower()
            if key:
                counts[key] += 1
    total = sum(counts.values())
    stats: List[Dict[str, Any]] = []
    for lens_id, count in counts.most_common():
        stats.append({
            "id": lens_id,
            "label": PHILOSOPHY_LENS_LABELS.get(lens_id, lens_id.replace("_", " ").title()),
            "count": count,
            "pct": int(round((count / float(total)) * 100)) if total else 0,
        })
    return stats


def _extract_minor_changes(entry: Dict[str, Any]) -> List[str]:
    raw = entry.get("minorChanges")
    if isinstance(raw, list):
        return [str(item).strip() for item in raw if str(item).strip()]
    if isinstance(raw, str) and raw.strip():
        return [line.strip("- ").strip() for line in raw.splitlines() if line.strip()]
    return []


def render_journal_entry_markdown(entry: Dict[str, Any]) -> str:
    date_str = str(entry.get("date") or "Undated")
    title = str(entry.get("title") or "Daily Reflection").strip()
    body = str(entry.get("body") or "").strip()
    minor_changes = _extract_minor_changes(entry)
    bothered = str(entry.get("whatBotheredMe") or "").strip()
    in_ctrl = str(entry.get("inMyControl") or "").strip()
    out_ctrl = str(entry.get("outsideMyControl") or "").strip()
    lenses = entry.get("philosophyLenses") or entry.get("lenses") or []
    lens_labels = [PHILOSOPHY_LENS_LABELS.get(str(l).lower(), str(l)) for l in lenses if str(l).strip()]

    lines: List[str] = [f"## {date_str} — {title}"]
    if lens_labels:
        lines.append(f"**Philosophy & Dharma Lenses:** {', '.join(lens_labels)}")
    lines.append("")

    if body:
        lines.append("### Daily Brain Dump")
        lines.append(body)
        lines.append("")

    if minor_changes:
        lines.append("### 1–2 Minor Changes That Go a Long Way")
        for change in minor_changes:
            lines.append(f"- {change}")
        lines.append("")

    if bothered or in_ctrl or out_ctrl:
        lines.append("### Dichotomy of Control")
        if bothered:
            lines.append(f"- **What bothered me:** {bothered}")
        if in_ctrl:
            lines.append(f"- **In my control:** {in_ctrl}")
        if out_ctrl:
            lines.append(f"- **Outside my control:** {out_ctrl}")
        lines.append("")

    if entry.get("syncedToGDocsAt"):
        lines.append(f"_Last synced to Google Docs: {entry['syncedToGDocsAt']}_")
        lines.append("")

    return "\n".join(lines).rstrip() + "\n"


def write_local_journal_markdown(state: Dict[str, Any], data_dir: Path) -> Dict[str, Any]:
    """Write per-date `journal/YYYY-MM-DD.md` files and master `QuestOS_Stoic_Journal_Full.md`."""
    journal_dir = data_dir / "journal"
    journal_dir.mkdir(parents=True, exist_ok=True)

    raw_entries = [e for e in (state.get("journalEntries") or []) if isinstance(e, dict)]
    sorted_entries = sorted(
        raw_entries,
        key=lambda e: (str(e.get("date") or ""), str(e.get("updatedAt") or e.get("createdAt") or e.get("id") or "")),
        reverse=True,
    )

    by_date: Dict[str, List[Dict[str, Any]]] = {}
    for entry in sorted_entries:
        d_key = str(entry.get("date") or "undated")
        if not _is_valid_iso(d_key):
            d_key = "undated"
        by_date.setdefault(d_key, []).append(entry)

    daily_paths: List[str] = []
    for date_key, day_entries in sorted(by_date.items()):
        header = [
            f"# QuestOS Journal — {date_key}",
            "",
            f"_Entries: {len(day_entries)} · Local-first Stoic & Dharma archive_",
            "",
            "---",
            "",
        ]
        blocks = [render_journal_entry_markdown(e) for e in day_entries]
        day_path = journal_dir / f"{date_key}.md"
        _atomic_write_text(day_path, "\n".join(header) + "\n---\n\n".join(blocks))
        daily_paths.append(str(day_path))

    lens_stats = get_philosophy_lens_stats(state)
    master_lines: List[str] = [
        "# QuestOS — Stoic & Philosophy Journal",
        "",
        f"- **Owner:** {state.get('profile', {}).get('name', 'Mohnish')}",
        f"- **Updated:** {_now_iso()}",
        f"- **Total Entries:** {len(sorted_entries)}",
    ]
    if lens_stats:
        top_lenses = ", ".join(f"{s['label']} ({s['count']})" for s in lens_stats[:5])
        master_lines.append(f"- **Top Philosophy Lenses:** {top_lenses}")
    master_lines.extend(["", "---", ""])

    if sorted_entries:
        master_body = "\n---\n\n".join(render_journal_entry_markdown(e) for e in sorted_entries)
    else:
        master_body = "_No journal entries logged yet._\n"

    master_path = journal_dir / "QuestOS_Stoic_Journal_Full.md"
    _atomic_write_text(master_path, "\n".join(master_lines) + master_body)

    return {
        "journalDir": str(journal_dir),
        "masterPath": str(master_path),
        "dailyPaths": daily_paths,
        "entryCount": len(sorted_entries),
    }


def compile_antigravity_context(state: Dict[str, Any], ref_date: Optional[str] = None) -> Tuple[str, Dict[str, Any]]:
    """Build live Markdown snapshot + structured summary for Antigravity."""
    date_iso = _resolve_ref_date(state, ref_date)
    profile = state.get("profile") or {}
    context_mode = str(profile.get("contextMode") or state.get("contextMode") or "normal")
    momentum_score = compute_momentum_score(state, date_iso)
    day_log = (state.get("dailyLogs") or {}).get(date_iso) or {}

    # Expressive check-in (privacy rule: NEVER include stressTag in compiled external context!)
    checkin = day_log.get("checkin") or {}
    pulse = day_log.get("pulse") or {}
    energy_level = pulse.get("energyLevel") or checkin.get("energyLevel") or pulse.get("energy") or "steady"
    state_word = pulse.get("stateWord") or checkin.get("stateWord") or pulse.get("mind") or "Composed"
    sleep_band = pulse.get("sleep") or checkin.get("sleep") or "7h"
    capacity_pct = checkin.get("capacityPct")

    quests = day_log.get("quests") or []
    completed_quests = [q for q in quests if q.get("completed")]
    pending_quests = [q for q in quests if not q.get("completed") and not q.get("pausedByWellbeing") and not q.get("pausedByShield")]
    detours = day_log.get("detours") or []

    reminders = get_active_reminders(state, date_iso)
    upcoming_events = []
    for ev in state.get("calendarEvents") or []:
        if not isinstance(ev, dict) or not _is_valid_iso(ev.get("date")):
            continue
        days_until = _days_between(date_iso, ev["date"])
        if 0 <= days_until <= 14:
            upcoming_events.append({
                "id": ev.get("id", ""),
                "title": ev.get("title", ""),
                "date": ev["date"],
                "startTime": ev.get("startTime", ""),
                "endTime": ev.get("endTime", ""),
                "anchored": bool(ev.get("anchored", True)),
                "remindDaysBefore": int(ev.get("remindDaysBefore") or 0),
                "daysUntil": days_until,
            })
    upcoming_events.sort(key=lambda e: (e["daysUntil"], e["startTime"] or "99:99"))

    sunsets_summary = []
    for s in state.get("sunsets") or []:
        if not isinstance(s, dict):
            continue
        d_left = _days_between(date_iso, str(s.get("date") or "")) if _is_valid_iso(s.get("date")) else None
        sunsets_summary.append({
            "id": s.get("id", ""),
            "title": s.get("title", ""),
            "date": s.get("date", ""),
            "daysLeft": d_left,
            "progressPct": int(s.get("progressPct") or 0),
            "note": s.get("note", ""),
        })

    entries = [e for e in (state.get("journalEntries") or []) if isinstance(e, dict)]
    recent_entries = sorted(
        entries,
        key=lambda e: (str(e.get("date") or ""), str(e.get("updatedAt") or e.get("createdAt") or "")),
        reverse=True,
    )[:3]
    lens_stats = get_philosophy_lens_stats(state)

    recent_minor_changes: List[str] = []
    recent_bothers: List[Dict[str, str]] = []
    for e in recent_entries:
        for mc in _extract_minor_changes(e):
            recent_minor_changes.append(f"[{e.get('date', '')}] {mc}")
        bothered = str(e.get("whatBotheredMe") or "").strip()
        if bothered:
            recent_bothers.append({
                "date": str(e.get("date") or ""),
                "whatBotheredMe": bothered,
                "inMyControl": str(e.get("inMyControl") or "").strip(),
                "outsideMyControl": str(e.get("outsideMyControl") or "").strip(),
                "lenses": ", ".join(
                    PHILOSOPHY_LENS_LABELS.get(str(l).lower(), str(l))
                    for l in (e.get("philosophyLenses") or e.get("lenses") or [])
                ),
            })

    inbox_media = [m for m in (state.get("inboxMedia") or []) if isinstance(m, dict)]
    pending_images = [m for m in inbox_media if str(m.get("status") or "pending") != "resolved"]

    focus_sessions = [s for s in (state.get("focusSessions") or []) if isinstance(s, dict)]
    today_focus = [s for s in focus_sessions if s.get("date") == date_iso]
    today_focus_min = sum(int(s.get("actualMin") or s.get("durationMin") or 0) for s in today_focus)

    lines: List[str] = [
        f"# QuestOS v2 — Live Antigravity Context ({date_iso})",
        "",
        f"> Auto-generated snapshot for Antigravity. Read this to know {profile.get('name', 'Mohnish')}'s active priorities, state, reflections, reminders, and media inbox.",
        "",
        "## 1. Current State & Bandwidth",
        f"- **Context Mode:** `{context_mode}`",
        f"- **Momentum Score (Resilient 14d):** `{momentum_score}/100`",
        f"- **Check-In:** Energy `{energy_level}` · State `{state_word}` · Sleep `{sleep_band}`"
        + (f" · Capacity `{capacity_pct}%`" if capacity_pct is not None else ""),
        f"- **Active Shield:** `{day_log.get('activeShield') or 'none'}` · **Week Parity:** `{profile.get('activeWeekParity', 'A')}`",
        f"- **Today's Quests:** `{len(completed_quests)}/{len(quests)}` completed (`{len(pending_quests)}` active remaining) · **Focus Today:** `{today_focus_min}m`",
        "",
    ]

    if pending_quests:
        lines.append("### Active Remaining Quests Today")
        for q in pending_quests[:8]:
            lines.append(
                f"- [{q.get('tier', 'main').upper()}] **{q.get('title', '')}** "
                f"(`{q.get('pillar', 'commitments')}`, `{q.get('durationMin', 45)}m`, slot `{q.get('timeSlot', 'evening')}`)"
            )
        lines.append("")

    if detours:
        lines.append("### Spontaneous Detours Logged Today")
        for d in detours:
            lines.append(f"- {d.get('startTime', '')} — **{d.get('title', 'Detour')}** (`{d.get('durationMin', 30)}m`)")
        lines.append("")

    lines.append("## 2. Active Advance Reminders & Upcoming Anchored Events")
    if reminders:
        for r in reminders:
            loc = f" @ {r['location']}" if r.get("location") else ""
            tm = f" {r['startTime']}" if r.get("startTime") else ""
            lines.append(f"- **REMINDER ({r['label']})** — `{r['date']}{tm}`{loc}")
    else:
        lines.append("- No active advance reminders firing today.")
    if upcoming_events:
        lines.append("")
        lines.append("### Upcoming Calendar Events (Next 14 Days)")
        for ev in upcoming_events[:8]:
            tag = "ANCHORED" if ev["anchored"] else "FLEX"
            lines.append(
                f"- `{ev['date']} {ev['startTime'] or '--:--'}` [{tag}] **{ev['title']}** "
                f"(in {ev['daysUntil']}d, remind `{ev['remindDaysBefore']}d` before)"
            )
    lines.append("")

    lines.append("## 3. Hard Sunset Countdowns")
    for s in sunsets_summary:
        d_txt = f"{s['daysLeft']}d left" if s["daysLeft"] is not None else "TBD"
        lines.append(f"- **{s['title']}** (`{s['date']}` · **{d_txt}** · `{s['progressPct']}%`): {s['note']}")
    lines.append("")

    lines.append("## 4. Recent Brain Dumps, Micro-Improvements & Philosophy Lenses")
    if lens_stats:
        lines.append(
            "- **Philosophy Lenses Helping Most:** "
            + ", ".join(f"{s['label']} ({s['count']}× / {s['pct']}%)" for s in lens_stats[:5])
        )
    if recent_minor_changes:
        lines.append("- **Recent 1–2 Daily Micro-Improvements:**")
        for mc in recent_minor_changes[:6]:
            lines.append(f"  - {mc}")
    if recent_bothers:
        lines.append("- **What Bothered Him & Dichotomy of Control:**")
        for b in recent_bothers[:3]:
            lens_note = f" _({b['lenses']})_" if b["lenses"] else ""
            lines.append(f"  - `{b['date']}`: {b['whatBotheredMe']}{lens_note}")
            if b["inMyControl"]:
                lines.append(f"    - In control: {b['inMyControl']}")
            if b["outsideMyControl"]:
                lines.append(f"    - Outside control: {b['outsideMyControl']}")
    if recent_entries:
        lines.append("- **Recent Day Dumps:**")
        for e in recent_entries:
            snippet = re.sub(r"\s+", " ", str(e.get("body") or "")).strip()
            if len(snippet) > 220:
                snippet = snippet[:217].rstrip() + "..."
            lines.append(f"  - `{e.get('date', '')}` **{e.get('title', 'Reflection')}**: {snippet}")
    else:
        lines.append("- No journal entries yet.")
    lines.append("")

    lines.append("## 5. Pending Agentic Image Inbox (Ready for Antigravity Vision)")
    if pending_images:
        for img in pending_images[:10]:
            lines.append(
                f"- `{img.get('id', '')}` ({img.get('date', '')}) **{img.get('caption') or img.get('originalName') or img.get('filename')}** — "
                f"file: `{img.get('path') or img.get('filename')}`"
            )
    else:
        lines.append("- No pending inbox images.")
    lines.append("")

    markdown = "\n".join(lines).rstrip() + "\n"
    summary: Dict[str, Any] = {
        "date": date_iso,
        "contextMode": context_mode,
        "momentumScore": momentum_score,
        "checkin": {
            "energyLevel": energy_level,
            "stateWord": state_word,
            "sleep": sleep_band,
            "capacityPct": capacity_pct,
        },
        "questsCompleted": len(completed_quests),
        "questsTotal": len(quests),
        "activeRemindersCount": len(reminders),
        "activeReminders": reminders,
        "sunsets": sunsets_summary,
        "philosophyLenses": lens_stats,
        "recentMinorChanges": recent_minor_changes[:6],
        "pendingInboxImagesCount": len(pending_images),
        "pendingInboxImages": pending_images[:10],
        "todayFocusMinutes": today_focus_min,
        "updatedAt": _now_iso(),
    }
    return markdown, summary


def write_antigravity_context(
    state: Dict[str, Any],
    data_dir: Path,
    ref_date: Optional[str] = None,
) -> Dict[str, Any]:
    markdown, summary = compile_antigravity_context(state, ref_date=ref_date)
    context_path = data_dir / "antigravity_context.md"
    _atomic_write_text(context_path, markdown)
    return {
        "contextPath": str(context_path),
        "markdown": markdown,
        "summary": summary,
    }


def refresh_derived_files(
    state: Dict[str, Any],
    data_dir: Path,
    ref_date: Optional[str] = None,
    include_journal: bool = True,
) -> Dict[str, Any]:
    """Refresh `antigravity_context.md` and (optionally) local `journal/*.md` files."""
    ctx_info = write_antigravity_context(state, data_dir, ref_date=ref_date)
    journal_info = write_local_journal_markdown(state, data_dir) if include_journal else None
    return {
        "context": ctx_info,
        "journal": journal_info,
    }


def find_gdocs_cli() -> Optional[str]:
    """Locate the `gdocs` CLI binary if installed on PATH."""
    found = shutil.which("gdocs")
    if found:
        return found
    return None


def _default_cli_runner(cmd: List[str], timeout: int = 25) -> Tuple[int, str, str]:
    try:
        proc = subprocess.run(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            timeout=timeout,
            check=False,
        )
        return proc.returncode, proc.stdout or "", proc.stderr or ""
    except (OSError, subprocess.TimeoutExpired) as exc:
        return 1, "", str(exc)


def _extract_gdoc_id_and_url(stdout_text: str) -> Tuple[Optional[str], Optional[str]]:
    doc_id: Optional[str] = None
    doc_url: Optional[str] = None
    stripped = stdout_text.strip()
    if stripped:
        try:
            parsed = json.loads(stripped)
            if isinstance(parsed, dict):
                doc_id = (
                    parsed.get("documentId")
                    or parsed.get("document_id")
                    or parsed.get("id")
                    or (parsed.get("document") or {}).get("documentId")
                )
                doc_url = (
                    parsed.get("url")
                    or parsed.get("webViewLink")
                    or parsed.get("documentUrl")
                    or (parsed.get("document") or {}).get("url")
                )
        except json.JSONDecodeError:
            pass

    if not doc_url:
        url_match = re.search(r"https://docs\.google\.com/document/d/([A-Za-z0-9_-]+)", stripped)
        if url_match:
            doc_url = url_match.group(0) + "/edit"
            if not doc_id:
                doc_id = url_match.group(1)

    if doc_id and not doc_url:
        doc_url = f"https://docs.google.com/document/d/{doc_id}/edit"

    return doc_id, doc_url


def sync_journal(
    state: Dict[str, Any],
    data_dir: Path,
    gdoc_id: Optional[str] = None,
    title: str = "QuestOS Stoic Journal",
    cli_runner: Optional[Callable[[List[str], int], Tuple[int, str, str]]] = None,
    gdocs_bin: Optional[str] = None,
) -> Dict[str, Any]:
    """Export local Markdown journals and sync to Google Docs if `gdocs` CLI is authenticated.

    Always succeeds locally even if offline or `gdocs` is not signed in.
    """
    journal_info = write_local_journal_markdown(state, data_dir)
    write_antigravity_context(state, data_dir)

    master_path = journal_info["masterPath"]
    synced_count = int(journal_info["entryCount"])

    sync_meta = state.setdefault("agentSync", {})
    existing_doc_id = gdoc_id or sync_meta.get("journalGdocId")
    existing_doc_url = sync_meta.get("journalGdocUrl")

    runner = cli_runner or _default_cli_runner
    cli_path = gdocs_bin if gdocs_bin is not None else find_gdocs_cli()

    if not cli_path:
        return {
            "ok": True,
            "mode": "local_markdown_ready",
            "markdownPath": master_path,
            "dailyPaths": journal_info["dailyPaths"],
            "gdocUrl": existing_doc_url,
            "gdocId": existing_doc_id,
            "syncedCount": synced_count,
            "note": "Local Markdown journal saved. `gdocs` CLI not found on PATH; connect Google Docs plugin to push online.",
        }

    # Verify auth status before attempting mutation
    rc, auth_out, auth_err = runner([cli_path, "auth", "status"], 10)
    combined_auth = f"{auth_out}\n{auth_err}".lower()
    if rc != 0 or "not logged in" in combined_auth or "unauthenticated" in combined_auth:
        return {
            "ok": True,
            "mode": "local_markdown_ready",
            "markdownPath": master_path,
            "dailyPaths": journal_info["dailyPaths"],
            "gdocUrl": existing_doc_url,
            "gdocId": existing_doc_id,
            "syncedCount": synced_count,
            "note": "Local Markdown journal saved. Google Docs CLI is installed but not signed in (run `gdocs auth login`).",
        }

    cmd = [cli_path, "mutate", "import-md", master_path, "--title", title, "--json"]
    if existing_doc_id:
        cmd.extend(["--update", str(existing_doc_id)])

    rc, out, err = runner(cmd, 45)
    if rc != 0 and existing_doc_id:
        # Retry creating a fresh doc if the previously stored doc ID was deleted/inaccessible
        retry_cmd = [cli_path, "mutate", "import-md", master_path, "--title", title, "--json"]
        rc, out, err = runner(retry_cmd, 45)

    if rc != 0:
        err_msg = (err or out or "gdocs CLI error").strip().splitlines()[0] if (err or out) else "gdocs CLI error"
        return {
            "ok": True,
            "mode": "local_markdown_ready",
            "markdownPath": master_path,
            "dailyPaths": journal_info["dailyPaths"],
            "gdocUrl": existing_doc_url,
            "gdocId": existing_doc_id,
            "syncedCount": synced_count,
            "note": f"Local Markdown journal saved. Google Docs push skipped ({err_msg}).",
        }

    doc_id, doc_url = _extract_gdoc_id_and_url(out)
    final_id = doc_id or existing_doc_id
    final_url = doc_url or existing_doc_url
    now_iso = _now_iso()

    sync_meta["journalGdocId"] = final_id
    sync_meta["journalGdocUrl"] = final_url
    sync_meta["lastJournalSyncAt"] = now_iso
    for entry in state.get("journalEntries") or []:
        if isinstance(entry, dict):
            entry["syncedToGDocsAt"] = now_iso
            if final_url:
                entry["gdocUrl"] = final_url

    # Re-write local markdown so synced timestamp is reflected
    write_local_journal_markdown(state, data_dir)
    write_antigravity_context(state, data_dir)

    return {
        "ok": True,
        "mode": "gdocs_synced",
        "markdownPath": master_path,
        "dailyPaths": journal_info["dailyPaths"],
        "gdocUrl": final_url,
        "gdocId": final_id,
        "syncedCount": synced_count,
        "syncedAt": now_iso,
        "note": "Synced cleanly to Google Docs and local Markdown archive.",
    }
