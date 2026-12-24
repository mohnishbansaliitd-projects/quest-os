/**
 * QuestOS v2 — Pure View & Component Renderers
 * Visual Identity: Opal × Are.na × Structured × Bear × Vestaboard × HabitKit
 * Strict Anti-Slop Rules:
 *   - ZERO circular progress gauges or rings
 *   - ZERO raw emojis
 *   - ZERO neon SaaS gradients
 */

import { icon } from './icons.js';
import {
  DEFAULT_SYNC_FILE,
  DEFAULT_SYNC_REPO,
  buildDevicePairURL,
  isSyncConfigured,
} from './cloud_sync.js';
import { renderQRSVG } from './qr.js';
import {
  CONTEXT_MODE_MAP,
  DAY_KEYS,
  DAY_LABELS,
  ENERGY_LEVELS,
  FRICTION_TAGS,
  GUARDRAIL_PORTFOLIO,
  PHILOSOPHY_LENSES,
  PHILOSOPHY_LENS_MAP,
  PILLARS,
  PILLAR_MAP,
  STATE_WORDS,
  STOIC_CIRCUIT_BREAKER,
  STOIC_DECK_CARDS,
  TIME_SLOTS,
  buildShortcutUrl,
  compileAntigravityContextMarkdown,
  computeArcReview,
  computeCircadianCurve,
  computeHeatmapData,
  computeMomentumScore,
  computePillarBalance,
  computeReadiness,
  computeSunsetCountdowns,
  ensureDayLog,
  formatShortDate,
  getActiveReminders,
  getPhilosophyLensStats,
  getTimelineForDate,
  matchCampusGaps,
  parseNaturalCapture,
  timeToMinutes,
} from './model.js';

export const MCP_TOOL_CATALOG = [
  { name: 'questos_get_context', desc: 'Read live antigravity_context.md personal brief' },
  { name: 'questos_quick_capture', desc: 'Parse natural-language task or reminder event' },
  { name: 'questos_add_calendar_event', desc: 'Add anchored event with remind_days_before' },
  { name: 'questos_log_spontaneous_detour', desc: 'Log outing/coffee and ripple flex blocks' },
  { name: 'questos_match_campus_gaps', desc: 'Find 40-100m gaps + social debrief options' },
  { name: 'questos_switch_context_mode', desc: 'Switch Normal / Exam-Crunch / Travel / Recovery' },
  { name: 'questos_add_journal_entry', desc: 'Write Bear journal + 1-2 minor changes + lens' },
  { name: 'questos_sync_journal_to_gdocs', desc: 'Sync local Markdown journal to Google Docs' },
  { name: 'questos_list_inbox_images', desc: 'Inspect snapped whiteboard/notice photos' },
  { name: 'questos_focus_session', desc: 'Log Opal focus block or urge intercept' },
  { name: 'questos_run_review', desc: 'Run weekly/daily arc & scope-creep audit' },
  { name: 'questos_manage_sunset', desc: 'Update Vestaboard hard sunset progress' },
];

export const IOS_SHORTCUTS_LIST = [
  {
    id: 'focus_start',
    name: 'QuestOS-Focus-Start',
    label: 'Start iOS Focus + Opal Block',
    desc: 'Turns on Deep Focus (triggering Opal app blocking) and starts a native countdown.',
    url: buildShortcutUrl('QuestOS-Focus-Start', '25'),
  },
  {
    id: 'focus_end',
    name: 'QuestOS-Focus-End',
    label: 'End iOS Focus Cleanly',
    desc: 'Disables Deep Focus and unblocks apps when a session wraps.',
    url: buildShortcutUrl('QuestOS-Focus-End'),
  },
  {
    id: 'quick_dump',
    name: 'QuestOS-Quick-Dump',
    label: 'Action Button Quick Capture',
    desc: 'Voice/text capture from iPhone 16 Action Button into ?capture= or /api/patch.',
    url: buildShortcutUrl('QuestOS-Quick-Dump'),
  },
  {
    id: 'snap_to_agent',
    name: 'QuestOS-Snap-To-Agent',
    label: 'Snap Photo to Agentic OS',
    desc: 'Captures a whiteboard or notice and posts directly to /api/upload-image.',
    url: buildShortcutUrl('QuestOS-Snap-To-Agent'),
  },
  {
    id: 'context_switch',
    name: 'QuestOS-Context-Switch',
    label: 'Sync Context Mode to iOS Focus',
    desc: 'Maps Normal, Exam-Crunch, Travel, or Recovery to your matching iOS Focus.',
    url: buildShortcutUrl('QuestOS-Context-Switch', 'Normal'),
  },
];

export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function clamp(n, lo, hi) {
  return Math.max(lo, Math.min(hi, n));
}

function formatDuration(min) {
  const m = Number(min) || 0;
  if (m >= 60) {
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return rem ? `${h}h ${rem}m` : `${h}h`;
  }
  return `${m}m`;
}

function formatClockSeconds(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/* --------------------------------------------------------------------------
 * Shared Micro-Components (Zero Circular Gauges)
 * -------------------------------------------------------------------------- */

function renderLinearMeter(pct, { pillar = '', size = '', label = '' } = {}) {
  const safePct = clamp(Math.round(Number(pct) || 0), 0, 100);
  const sizeCls = size === 'thin' ? ' linear-meter--thin' : size === 'md' ? ' linear-meter--md' : '';
  const pillarAttr = pillar ? ` data-pillar="${esc(pillar)}"` : '';
  const aria = label ? ` aria-label="${esc(label)}: ${safePct}%"` : '';
  return `<div class="linear-meter${sizeCls}"${pillarAttr} role="progressbar" aria-valuenow="${safePct}" aria-valuemin="0" aria-valuemax="100"${aria}>
    <div class="linear-meter-fill" style="width: ${safePct}%"></div>
  </div>`;
}

function renderCircadianSvg(circadian) {
  const pts = (circadian?.points || []).filter((p) => p.hour >= 7 && p.hour <= 23);
  if (!pts.length) return '';
  const height = 240;
  const width = 18;
  const coords = pts.map((p, i) => {
    const y = Math.round((i / Math.max(1, pts.length - 1)) * (height - 16) + 8);
    const x = Math.round(3 + (clamp(p.energyPct, 10, 100) / 100) * (width - 6));
    return `${x},${y}`;
  });
  const areaCoords = `2,8 ${coords.join(' ')} 2,${height - 8}`;
  return `<svg class="circadian-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-label="Circadian energy wave">
    <polygon points="${areaCoords}" fill="var(--pillar-vitality)" fill-opacity="0.14" />
    <polyline points="${coords.join(' ')}" fill="none" stroke="var(--pillar-vitality)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
  </svg>`;
}

function renderVestaboardRow(sunset) {
  const days = Number(sunset.daysLeft) || 0;
  let tiles;
  if (sunset.isPast || days <= 0) {
    tiles = ['D', 'O', 'N', 'E'].map((ch) => `<span class="flap-tile flap-tile--done">${ch}</span>`).join('');
  } else {
    const padded = String(Math.min(999, days)).padStart(3, '0');
    tiles = [
      `<span class="flap-tile">${padded[0]}</span>`,
      `<span class="flap-tile">${padded[1]}</span>`,
      `<span class="flap-tile">${padded[2]}</span>`,
      `<span class="flap-tile flap-tile--accent">D</span>`,
    ].join('');
  }
  const pct = clamp(Number(sunset.progressPct) || 0, 0, 100);
  return `<div class="flap-row" data-sunset-id="${esc(sunset.id)}">
    <div class="flap-info">
      <div class="flap-label">${esc(sunset.title)}</div>
      <div class="flap-date">${esc(sunset.dateLabel || sunset.date)} · ${pct}% WRAP</div>
    </div>
    <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
      <button type="button" class="btn-ghost btn-sm" data-action="bump-sunset" data-sunset-id="${esc(sunset.id)}" title="Advance sunset wrap progress by 10%">+10%</button>
      <div class="flap-group" aria-label="${esc(sunset.title)} ${days} days remaining">${tiles}</div>
    </div>
  </div>`;
}

export function renderCapturePreviewHTML(rawText, refDate) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return '';
  const parsed = parseNaturalCapture(trimmed, refDate);
  const chips = [];
  if (parsed.kind === 'event' && parsed.event) {
    chips.push(`<span class="parsed-chip">EVENT · ANCHORED</span>`);
    chips.push(`<span class="parsed-chip">${esc(parsed.event.date)} ${esc(parsed.event.startTime)}</span>`);
    if (parsed.remindDaysBefore > 0) {
      chips.push(`<span class="parsed-chip">REMIND ${parsed.remindDaysBefore}D BEFORE</span>`);
    }
    chips.push(`<span class="parsed-chip">${esc(PILLAR_MAP[parsed.event.pillar]?.shortName || parsed.event.pillar)}</span>`);
  } else if (parsed.quest) {
    chips.push(`<span class="parsed-chip">QUEST · ${parsed.anchored ? 'ANCHORED' : 'FLEX'}</span>`);
    chips.push(`<span class="parsed-chip">${esc(parsed.targetDate)}${parsed.quest.scheduledStart ? ` ${esc(parsed.quest.scheduledStart)}` : ''}</span>`);
    chips.push(`<span class="parsed-chip">${formatDuration(parsed.quest.durationMin)}</span>`);
    chips.push(`<span class="parsed-chip">${esc(PILLAR_MAP[parsed.quest.pillar]?.shortName || parsed.quest.pillar)}</span>`);
  }
  return chips.join('');
}

/* --------------------------------------------------------------------------
 * TAB 1: TODAY (Command & Hybrid Flexible Timeline)
 * -------------------------------------------------------------------------- */

export function renderTodayView({ state, refDate, ui }) {
  const log = ensureDayLog(state, refDate);
  const readiness = computeReadiness(state, refDate);
  const reminders = getActiveReminders(state, refDate);
  const timeline = getTimelineForDate(state, refDate);
  const gapResult = matchCampusGaps(state, refDate);
  const circadian = computeCircadianCurve(state, refDate);
  const momentum = computeMomentumScore(state, refDate, 14);
  const modeMeta = CONTEXT_MODE_MAP[readiness.contextMode] || CONTEXT_MODE_MAP.normal;

  const quests = log.quests || [];
  const activeQuests = quests.filter((q) => !q.pausedByWellbeing && !q.pausedByShield && !q.pausedByMode);
  const completedCount = activeQuests.filter((q) => q.completed).length;
  const totalCount = activeQuests.length;
  const dayPct = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;

  // 1. Active Advance Reminders Strip
  const reminderStripHtml = reminders.length
    ? `<section class="reminder-strip" aria-label="Active advance reminders">
        ${reminders
          .map((r) => {
            const urgentCls = r.daysUntil <= 1 ? ' is-urgent' : '';
            const dayTag = r.daysUntil === 0 ? 'TODAY' : r.daysUntil === 1 ? '1D' : `${r.daysUntil}D`;
            return `<div class="reminder-pill${urgentCls}" data-pillar="${esc(r.pillar)}">
              <span class="reminder-days">${dayTag}</span>
              <span class="reminder-text">${esc(r.urgencyLabel)} · ${esc(r.startTime)}</span>
              <button type="button" class="reminder-dismiss" data-action="dismiss-reminder" data-event-id="${esc(r.eventId)}" aria-label="Dismiss reminder">${icon('x', 13)}</button>
            </div>`;
          })
          .join('')}
      </section>`
    : '';

  // 2. Natural-Language Quick Capture + Camera/Image Drop Bar
  const capturePreviewHtml = renderCapturePreviewHTML(ui.captureDraft, refDate);
  const captureBarHtml = `<section class="capture-bar" aria-label="Natural-language quick capture">
    <form class="capture-row" id="quick-capture-form">
      <input
        type="text"
        id="capture-input"
        class="capture-input"
        value="${esc(ui.captureDraft || '')}"
        placeholder='Capture: "DSA 90m tomorrow 10am #academics" or "Extra tutorial 2026-12-26 15:00 remind 2d"'
        autocomplete="off"
      />
      <div class="capture-actions">
        <button type="button" class="capture-cam-btn" data-action="open-camera-capture" title="Snap whiteboard or notice for Agentic OS" aria-label="Snap or upload image">
          ${icon('camera', 16)}
        </button>
        <button type="submit" class="btn-primary btn-sm" aria-label="Add capture">
          ${icon('send', 14)}
          <span>Add</span>
        </button>
      </div>
    </form>
    <div class="capture-preview" id="capture-preview">${capturePreviewHtml}</div>
  </section>`;

  // 3. Hybrid Flexible Vertical Timeline + RISE Circadian Energy Wave
  const gapsByStart = new Map();
  (gapResult.gaps || []).forEach((g) => gapsByStart.set(timeToMinutes(g.startTime), g));

  const timelineItems = [];
  timeline.forEach((blk) => {
    timelineItems.push({ sortMin: blk.startMin, kind: 'block', data: blk });
  });
  (gapResult.gaps || []).forEach((gap) => {
    timelineItems.push({ sortMin: timeToMinutes(gap.startTime), kind: 'gap', data: gap });
  });
  timelineItems.sort((a, b) => a.sortMin - b.sortMin);

  const timelineTrackHtml = timelineItems.length
    ? timelineItems
        .map((item) => {
          if (item.kind === 'gap') {
            const g = item.data;
            const questChips = (g.suggestedQuests || [])
              .slice(0, 2)
              .map((q) => {
                const hasDur = /(\d+\s*[hm]\b)/i.test(String(q.title || ''));
                const label = hasDur ? q.title : `${q.title} · ${formatDuration(q.durationMin)}`;
                return `<button type="button" class="gap-chip" data-action="assign-gap-quest" data-quest-id="${esc(q.id)}" data-start="${esc(g.startTime)}" data-title="${esc(q.title)}">${esc(label)}</button>`;
              })
              .join('');
            const socialChip = g.socialOption
              ? `<button type="button" class="gap-chip gap-chip--social" data-action="log-gap-social" data-start="${esc(g.startTime)}" data-title="${esc(g.socialOption.title)}">${esc(g.socialOption.title)}</button>`
              : '';
            return `<div class="gap-window">
              <div class="gap-window-head">
                <span class="eyebrow">OPEN GAP · ${esc(g.startTime)}–${esc(g.endTime)} (${g.durationMin}M)</span>
                <span class="mono-label">${g.isSweetCampusGap ? 'CAMPUS WINDOW' : 'OPEN'}</span>
              </div>
              <div class="gap-suggestions">${questChips}${socialChip}</div>
            </div>`;
          }
          const b = item.data;
          const kindCls = b.kind === 'detour' ? 'is-detour' : b.anchored ? 'is-anchored' : 'is-flex';
          const badgeHtml = b.kind === 'detour'
            ? `<span class="anchor-badge">${icon('detour', 11)} DETOUR</span>`
            : b.anchored
              ? `<span class="anchor-badge">${icon('lock', 11)} ANCHORED</span>`
              : `<span class="anchor-badge">${icon('unlock', 11)} FLEX${b.shiftedByDetour ? ' · SHIFTED' : ''}</span>`;
          return `<div class="time-block ${kindCls}" data-pillar="${esc(b.pillar || 'commitments')}">
            <div class="time-block-top">
              <span class="time-block-time">${esc(b.startTime)}–${esc(b.endTime)}</span>
              ${badgeHtml}
            </div>
            <div class="time-block-title">${esc(b.title)}</div>
            <div class="time-block-meta">
              <span>${esc(PILLAR_MAP[b.pillar]?.shortName || b.pillar || 'General')}</span>
              <span>·</span>
              <span>${formatDuration(b.durationMin)}</span>
              ${b.location ? `<span>· ${esc(b.location)}</span>` : ''}
            </div>
          </div>`;
        })
        .join('')
    : `<div class="empty-state">No timeline blocks scheduled for today. Use Quick Capture or System Timetable to add blocks.</div>`;

  const timelinePanelHtml = `<section class="panel" aria-label="Hybrid flexible timeline">
    <div class="panel-head">
      <div class="panel-head-copy">
        <span class="eyebrow">HYBRID TIMELINE · CIRCADIAN WAVE</span>
        <h2 class="panel-title">Today's Architecture</h2>
      </div>
      <div class="timeline-header-actions">
        <button type="button" class="detour-btn" data-action="open-detour">
          ${icon('detour', 13)}
          <span>+ Detour</span>
        </button>
        <button type="button" class="btn-secondary btn-sm" data-action="open-add-event">
          ${icon('plus', 13)}
          <span>Event</span>
        </button>
      </div>
    </div>
    <div class="panel-meta" style="margin-bottom:12px;">
      <span>PEAK ${esc(circadian.peakWindow)} · DIP ${esc(circadian.dipWindow)} · 2ND WIND ${esc(circadian.secondWindWindow)}</span>
    </div>
    <div class="timeline-shell">
      <div class="timeline-hours" aria-hidden="true">
        <span>08:00</span>
        <span>11:00</span>
        <span>14:00</span>
        <span>17:00</span>
        <span>20:00</span>
        <span>22:30</span>
      </div>
      <div class="circadian-rail" title="RISE Circadian Energy Curve (${esc(circadian.peakWindow)} peak)">
        ${renderCircadianSvg(circadian)}
      </div>
      <div class="timeline-track">${timelineTrackHtml}</div>
    </div>
  </section>`;

  // 4. Today's Quests with Cosmos Double-Bezel Checks & Zero-Guilt Slip
  const renderQuestItem = (q) => {
    const pausedReason = q.pausedByMode
      ? `PAUSED (${q.pausedByMode})`
      : q.pausedByShield
        ? `SHIELDED`
        : q.pausedByWellbeing
          ? `RECOVERY PAUSED`
          : '';
    const statusCls = `${q.completed ? ' is-done' : ''}${q.slipped ? ' is-slipped' : ''}`;
    const pillarInfo = PILLAR_MAP[q.pillar] || PILLAR_MAP.commitments;
    return `<article class="quest-card${statusCls}" data-pillar="${esc(q.pillar)}" data-quest-id="${esc(q.id)}">
      <button type="button" class="quest-check" data-action="toggle-quest" data-quest-id="${esc(q.id)}" aria-label="${q.completed ? 'Mark incomplete' : 'Complete quest'}: ${esc(q.title)}" aria-pressed="${q.completed ? 'true' : 'false'}">
        <span class="quest-check-inner">${q.completed ? icon('check', 13) : ''}</span>
      </button>
      <div class="quest-content">
        <div class="quest-title">${esc(q.title)}</div>
        <div class="quest-sub">
          <span class="tabular">${formatDuration(q.durationMin)}</span>
          <span>·</span>
          <span>${esc(pillarInfo.shortName)}</span>
          <span>·</span>
          <span class="tabular">+${Number(q.xp) || 0} XP</span>
          ${q.scheduledStart ? `<span>· ${esc(q.scheduledStart)}</span>` : ''}
          ${pausedReason ? `<span class="badge badge--neutral">${esc(pausedReason)}</span>` : ''}
          ${q.slipped ? `<span class="badge badge--neutral">SLIPPED</span>` : ''}
        </div>
      </div>
      <div class="quest-actions">
        ${
          !q.completed
            ? `<button type="button" class="icon-btn" style="width:28px;height:28px;" data-action="focus-quest" data-quest-id="${esc(q.id)}" title="Focus on this quest" aria-label="Focus on ${esc(q.title)}">${icon('focus', 14)}</button>
               <button type="button" class="slip-btn" data-action="open-slip" data-quest-id="${esc(q.id)}">Slip</button>`
            : ''
        }
      </div>
    </article>`;
  };

  const questsPanelHtml = `<section class="panel" aria-label="Today's quests">
    <div class="panel-head">
      <div class="panel-head-copy">
        <span class="eyebrow">EXECUTION · ${completedCount}/${totalCount} CLEARED · CAP ${readiness.mainCap} MAIN</span>
        <h2 class="panel-title">Today's Quests</h2>
      </div>
      <button type="button" class="btn-secondary btn-sm" data-action="open-add-quest">
        ${icon('plus', 13)}
        <span>Quest</span>
      </button>
    </div>
    <div style="margin-bottom:14px;">
      ${renderLinearMeter(dayPct, { pillar: 'vitality', size: 'md', label: 'Daily quest completion' })}
    </div>
    <div class="quest-list">
      ${quests.length ? quests.map(renderQuestItem).join('') : `<div class="empty-state">All clear. Capture a quest above or add one to begin.</div>`}
    </div>
  </section>`;

  // 5. Stoic Monochrome Editorial Swipe Check-In Deck (EL-05 + FEAT-04)
  const pulse = log.pulse || {};
  const sleepDebt = readiness.sleepDebtAdvisory || { status: 'clear', label: 'Sleep Floor Intact', advisory: '' };
  const sleepChipCls = sleepDebt.status === 'trim' ? 'is-trim' : sleepDebt.status === 'watch' ? 'is-watch' : 'is-ok';

  const deckIdx = clamp(Number(ui.stoicDeckIndex) || 0, 0, STOIC_DECK_CARDS.length - 1);
  const activeCard = STOIC_DECK_CARDS[deckIdx];
  const savedCardData = (log.stoicDeck && log.stoicDeck[activeCard.id]) || {};
  const deckDraft = ui.stoicDeckDraft || {};

  let deckFieldsHtml = '';
  if (activeCard.id === 'dichotomy_of_control') {
    const inVal = deckDraft.inMyControl ?? savedCardData.inMyControl ?? '';
    const outVal = deckDraft.outsideMyControl ?? savedCardData.outsideMyControl ?? '';
    deckFieldsHtml = `<div class="dichotomy-grid">
      <div class="dichotomy-col is-control">
        <span class="eyebrow">IN MY CONTROL</span>
        <textarea class="field-textarea" rows="2" data-deck-field="inMyControl" placeholder="Effort, focus blocks, composure...">${esc(inVal)}</textarea>
      </div>
      <div class="dichotomy-col is-outside">
        <span class="eyebrow">OUTSIDE MY CONTROL</span>
        <textarea class="field-textarea" rows="2" data-deck-field="outsideMyControl" placeholder="Others' pace, outcomes, noise...">${esc(outVal)}</textarea>
      </div>
    </div>`;
  } else {
    const f0 = activeCard.fields[0];
    const f1 = activeCard.fields[1];
    const v0 = deckDraft[f0] ?? savedCardData[f0] ?? '';
    const v1 = deckDraft[f1] ?? savedCardData[f1] ?? '';
    const labels = {
      changeOne: 'Minor Change 01',
      changeTwo: 'Minor Change 02',
      frictionSource: 'Primary Friction',
      counterMove: 'Structural Counter-Move',
      lensId: 'Philosophy Anchor',
      takeaway: 'Concrete Conduct Takeaway',
    };
    deckFieldsHtml = `<div class="field-group">
      <input type="text" class="field-input" data-deck-field="${esc(f0)}" value="${esc(v0)}" placeholder="${esc(labels[f0] || f0)}" />
      <input type="text" class="field-input" data-deck-field="${esc(f1)}" value="${esc(v1)}" placeholder="${esc(labels[f1] || f1)}" />
    </div>`;
  }

  const stoicDeckPanelHtml = `<section class="panel" aria-label="Bandwidth check-in and Stoic deck">
    <div class="panel-head">
      <div class="panel-head-copy">
        <span class="eyebrow">BANDWIDTH & STOIC CHECK-IN · ~${readiness.capacityPct}% CAPACITY</span>
        <h2 class="panel-title">State & Control</h2>
      </div>
      <span class="badge badge--neutral">${esc(modeMeta.shortLabel)}</span>
    </div>

    <div class="stoic-deck">
      <div class="bandwidth-row" role="group" aria-label="Energy bandwidth">
        ${ENERGY_LEVELS.map(
          (lvl) => `<button type="button" class="bandwidth-btn${pulse.energyLevel === lvl.id ? ' is-active' : ''}" data-action="set-energy" data-energy="${esc(lvl.id)}">
            <span class="bw-pct">${lvl.capacityBase}%</span>
            <span class="bw-lbl">${esc(lvl.label)}</span>
          </button>`
        ).join('')}
      </div>

      <div class="state-word-grid" role="group" aria-label="State word">
        ${STATE_WORDS.map(
          (sw) => `<button type="button" class="state-word-btn${pulse.stateWord === sw.id ? ' is-active' : ''}" data-action="set-state-word" data-word="${esc(sw.id)}">${esc(sw.label)}</button>`
        ).join('')}
      </div>

      <div class="sleep-row">
        <div class="segmented-control segmented-control--auto segmented-control--compact" role="group" aria-label="Last night sleep">
          ${['8h+', '7h', '<6.5h']
            .map(
              (sVal) => `<button type="button" class="seg-btn${pulse.sleep === sVal ? ' is-active' : ''}" data-action="set-sleep" data-sleep="${esc(sVal)}" aria-pressed="${pulse.sleep === sVal ? 'true' : 'false'}">${esc(sVal)}</button>`
            )
            .join('')}
        </div>
        <span class="sleep-chip ${sleepChipCls}" title="${esc(sleepDebt.advisory)}">${esc(sleepDebt.label)}</span>
      </div>

      <blockquote class="stoic-guidance">${esc(readiness.stoicGuidance)}</blockquote>

      <div class="stoic-card" data-card-id="${esc(activeCard.id)}">
        <div class="deck-header">
          <span class="eyebrow">${esc(activeCard.eyebrow)}</span>
          <span class="deck-counter">0${deckIdx + 1} / 0${STOIC_DECK_CARDS.length}</span>
        </div>
        <div class="deck-body">
          <h3 class="panel-title" style="font-size:0.95rem;">${esc(activeCard.title)}</h3>
          <p style="font-size:var(--text-xs);color:var(--ink-secondary);">${esc(activeCard.prompt)}</p>
          <div class="lens-picker">
            ${(activeCard.quickChips || [])
              .map(
                (chip) => `<button type="button" class="lens-chip" data-action="deck-chip" data-chip="${esc(chip)}">${esc(chip)}</button>`
              )
              .join('')}
          </div>
          ${deckFieldsHtml}
        </div>
        <div class="deck-footer">
          <div class="deck-dots" aria-hidden="true">
            ${STOIC_DECK_CARDS.map((_, i) => `<span class="deck-dot${i === deckIdx ? ' is-active' : ''}"></span>`).join('')}
          </div>
          <div style="display:flex;align-items:center;gap:6px;">
            <button type="button" class="btn-ghost btn-sm" data-action="deck-prev">Prev</button>
            <button type="button" class="btn-secondary btn-sm" data-action="deck-save">Save Card</button>
            <button type="button" class="btn-ghost btn-sm" data-action="deck-next">Next</button>
          </div>
        </div>
      </div>
    </div>
  </section>`;

  // 6. Quiet Resilient Momentum & Mode Telemetry Card
  const momentumCardHtml = `<section class="panel" aria-label="Resilient momentum overview">
    <div class="panel-head">
      <div class="panel-head-copy">
        <span class="eyebrow">14-DAY RESILIENT MOMENTUM · NO BRITTLE STREAKS</span>
        <h2 class="panel-title">${momentum.score} / 100 · ${esc(momentum.trend.toUpperCase())}</h2>
      </div>
      <span class="mono-label">${momentum.activeDays14d}/14 ACTIVE</span>
    </div>
    ${renderLinearMeter(momentum.score, { pillar: 'philosophy', size: 'md', label: 'Resilient momentum' })}
    <p style="margin-top:10px;font-size:var(--text-xs);color:var(--ink-secondary);">${esc(momentum.resilienceNote)}</p>
    <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;">
      <button type="button" class="btn-secondary btn-sm" data-action="switch-tab" data-tab="focus">${icon('focus', 13)} Focus Sanctuary</button>
      <button type="button" class="btn-secondary btn-sm" data-action="switch-tab" data-tab="journal">${icon('journal', 13)} Bear Journal</button>
      <button type="button" class="btn-ghost btn-sm" data-action="switch-tab" data-tab="arcs">${icon('arcs', 13)} Sunsets & Heatmap</button>
    </div>
  </section>`;

  return `<div class="screen-stack">
    ${reminderStripHtml}
    ${captureBarHtml}
    <div class="desktop-split">
      <div class="col-stack">
        ${timelinePanelHtml}
        ${questsPanelHtml}
      </div>
      <div class="col-stack">
        ${stoicDeckPanelHtml}
        ${momentumCardHtml}
      </div>
    </div>
  </div>`;
}

export function renderStickyShutdownCTA(activeTab, state, refDate) {
  if (activeTab !== 'today') return '';
  const log = state.dailyLogs?.[refDate];
  const done = Boolean(log?.nightlyShutdownDone);
  return `<button type="button" class="sticky-shutdown-cta" data-action="open-shutdown">
    ${icon(done ? 'check' : 'moon', 15)}
    <span>${done ? 'Shutdown Logged · Review & AI Sync' : 'Nightly 5-Min Shutdown & AI Sync'}</span>
  </button>`;
}

/* --------------------------------------------------------------------------
 * TAB 2: FOCUS (Opal Atmospheric Focus Sanctuary UI-11)
 * -------------------------------------------------------------------------- */

export function renderFocusView({ state, refDate, focus }) {
  const log = ensureDayLog(state, refDate);
  const openQuests = (log.quests || []).filter((q) => !q.completed);
  const totalSec = focus.mode === 'flow' ? Math.max(1, focus.elapsedSec) : Math.max(1, focus.plannedMin * 60);
  const displaySec = focus.mode === 'flow' ? focus.elapsedSec : focus.remainingSec;
  const pct =
    focus.mode === 'flow'
      ? Math.min(100, Math.round((focus.elapsedSec / (60 * 60)) * 100))
      : clamp(Math.round(((totalSec - focus.remainingSec) / totalSec) * 100), 0, 100);

  const modeTitle =
    focus.mode === 'pomodoro_25'
      ? 'POMODORO · 25 / 5'
      : focus.mode === 'pomodoro_50'
        ? 'DEEP WORK · 50 / 10'
        : 'NON-LINEAR FLOW · STOPWATCH';
  const statusLabel = focus.running ? 'IN SESSION' : focus.elapsedSec > 0 ? 'PAUSED' : 'STANDBY';

  const shortcutStartUrl = buildShortcutUrl('QuestOS-Focus-Start', String(focus.plannedMin || 25));
  const shortcutEndUrl = buildShortcutUrl('QuestOS-Focus-End');

  const recentSessions = (state.focusSessions || []).slice(0, 6);

  return `<div class="screen-stack">
    <section class="focus-sanctuary" aria-label="Opal atmospheric focus sanctuary">
      <div class="segmented-control segmented-control--auto" role="group" aria-label="Focus mode">
        <button type="button" class="seg-btn${focus.mode === 'pomodoro_25' ? ' is-active' : ''}" data-action="focus-mode" data-focus-mode="pomodoro_25" aria-pressed="${focus.mode === 'pomodoro_25' ? 'true' : 'false'}">25 / 5</button>
        <button type="button" class="seg-btn${focus.mode === 'pomodoro_50' ? ' is-active' : ''}" data-action="focus-mode" data-focus-mode="pomodoro_50" aria-pressed="${focus.mode === 'pomodoro_50' ? 'true' : 'false'}">50 / 10</button>
        <button type="button" class="seg-btn${focus.mode === 'flow' ? ' is-active' : ''}" data-action="focus-mode" data-focus-mode="flow" aria-pressed="${focus.mode === 'flow' ? 'true' : 'false'}">Flow</button>
      </div>

      <span class="focus-eyebrow" id="focus-eyebrow">${modeTitle} · ${statusLabel}</span>
      <div class="focus-clock" id="focus-clock" aria-live="off">${formatClockSeconds(displaySec)}</div>
      <div class="focus-substatus" id="focus-substatus">${esc(focus.questTitle || 'Single-threaded focus. Leave notifications outside the room.')}</div>

      <div class="focus-linear-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Focus session progress">
        <div class="focus-linear-fill" id="focus-linear-fill" style="width: ${pct}%"></div>
      </div>

      <div class="focus-intention-row">
        <select class="field-select" id="focus-quest-select" aria-label="Select focus quest or intention">
          <option value="">Free Deep Work Block</option>
          ${openQuests
            .map(
              (q) =>
                `<option value="${esc(q.id)}"${focus.questId === q.id ? ' selected' : ''}>${esc(q.title)} (${formatDuration(q.durationMin)})</option>`
            )
            .join('')}
        </select>
      </div>

      <div class="focus-controls">
        <button type="button" class="btn-bezel" data-action="focus-toggle">
          <span class="btn-bezel-inner">
            ${icon(focus.running ? 'pause' : 'play', 15)}
            <span>${focus.running ? 'Pause' : focus.elapsedSec > 0 ? 'Resume' : 'Start Focus'}</span>
          </span>
        </button>
        <button type="button" class="btn-secondary" data-action="focus-reset">
          ${icon('rotate', 14)}
          <span>Reset</span>
        </button>
        <button type="button" class="btn-primary" data-action="focus-complete">
          ${icon('check', 14)}
          <span>Complete & Log</span>
        </button>
      </div>

      <div class="focus-utility-grid">
        <div class="focus-intercept-card">
          <span class="eyebrow">MINDFUL DISTRACTION INTERCEPT</span>
          <div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;">
            <span class="focus-stat-num">${focus.interceptsThisSession}</span>
            <span class="mono-label">${state.focusStats?.totalIntercepts || 0} TOTAL RESISTED</span>
          </div>
          <p style="font-size:var(--text-xs);color:var(--ink-secondary);">Felt the impulse to check feeds? Tap to register the urge and stay on track without guilt.</p>
          <button type="button" class="btn-secondary btn-sm" data-action="focus-intercept">
            ${icon('shield-check', 14)}
            <span>Urge Resisted (+1)</span>
          </button>
        </div>

        <div class="focus-shortcut-card">
          <span class="eyebrow">IOS FOCUS · OPAL APP BLOCK</span>
          <p style="font-size:var(--text-xs);color:var(--ink-secondary);">Trigger native iOS Deep Focus and Opal app-blocking on iPhone 16 via Apple Shortcuts.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:auto;">
            <a class="btn-primary btn-sm" href="${esc(shortcutStartUrl)}" data-action="trigger-shortcut" data-shortcut-name="QuestOS-Focus-Start">
              ${icon('shortcut', 13)}
              <span>Launch Focus Shortcut</span>
            </a>
            <a class="btn-ghost btn-sm" href="${esc(shortcutEndUrl)}">
              <span>End Focus</span>
            </a>
          </div>
        </div>
      </div>
    </section>

    <section class="panel" aria-label="Recent focus sessions">
      <div class="panel-head">
        <div class="panel-head-copy">
          <span class="eyebrow">TELEMETRY · ${state.profile?.focusMinutesTotal || 0} MIN LOGGED</span>
          <h2 class="panel-title">Recent Focus Blocks</h2>
        </div>
      </div>
      <div class="focus-log-list">
        ${
          recentSessions.length
            ? recentSessions
                .map(
                  (s) => `<div class="focus-log-item">
                    <div style="min-width:0;">
                      <div style="font-weight:500;color:var(--ink);">${esc(s.questTitle || 'Deep Work Block')}</div>
                      <div class="mono-label">${esc(s.date)} · ${esc(s.mode)} · ${s.interceptsResisted || 0} urges resisted</div>
                    </div>
                    <span class="badge badge--neutral tabular">${s.actualMin || s.plannedMin}m</span>
                  </div>`
                )
                .join('')
            : `<div class="empty-state">No focus blocks logged yet. Start a 25m or 50m sanctuary session above.</div>`
        }
      </div>
    </section>
  </div>`;
}

/* --------------------------------------------------------------------------
 * TAB 3: JOURNAL (Bear Literary Desk & Philosophy / Dharma Lab UI-10)
 * -------------------------------------------------------------------------- */

export function renderJournalView({ state, refDate, ui, dailyPrompt }) {
  const draft = ui.journalDraft || {};
  const selectedLenses = new Set(draft.philosophyLenses || ['stoicism']);
  const lensStats = getPhilosophyLensStats(state);
  const entries = state.journalEntries || [];
  const media = state.inboxMedia || [];

  const syncedEntries = entries.filter((e) => e.syncedToGDocsAt);
  const lastSyncLabel = syncedEntries.length
    ? `SYNCED ${formatShortDate(syncedEntries[0].syncedToGDocsAt.slice(0, 10)).toUpperCase()}`
    : 'LOCAL MARKDOWN READY';

  return `<div class="screen-stack">
    <div class="desktop-split desktop-split--journal">
      <section class="bear-desk" aria-label="Bear literary journal desk">
        <div class="panel-head">
          <div class="panel-head-copy">
            <span class="eyebrow">BEAR LITERARY DESK · ${esc(draft.date || refDate)}</span>
            <h2 class="panel-title panel-title--display">${draft.id ? 'Edit Reflection' : 'Daily Brain Dump & Conduct'}</h2>
          </div>
          ${draft.id ? `<button type="button" class="btn-ghost btn-sm" data-action="journal-new">New Entry</button>` : ''}
        </div>

        <div class="journal-prompt-card">
          <p class="prompt-quote">"${esc(dailyPrompt.quote)}"</p>
          <p style="font-size:var(--text-sm);color:var(--ink-secondary);">${esc(dailyPrompt.question)}</p>
          <div class="prompt-meta-row">
            <span class="prompt-author">${esc(dailyPrompt.author)} · ${esc(PHILOSOPHY_LENS_MAP[dailyPrompt.lens]?.shortName || dailyPrompt.lens)}</span>
            <button type="button" class="btn-ghost btn-sm" data-action="cycle-prompt">${icon('refresh', 13)} Next Prompt</button>
          </div>
        </div>

        <form id="journal-form" class="col-stack" style="gap:16px;">
          <div class="journal-section">
            <label class="eyebrow" for="journal-title">TITLE</label>
            <input type="text" id="journal-title" class="journal-input" value="${esc(draft.title || '')}" placeholder="e.g. Clean morning depth before campus noise" />
          </div>

          <div class="journal-section">
            <label class="eyebrow" for="journal-body">DAILY BRAIN DUMP</label>
            <textarea id="journal-body" class="journal-textarea" rows="5" placeholder="Write clearly and honestly. What happened, what mattered, what clarity emerged?">${esc(draft.body || '')}</textarea>
          </div>

          <div class="journal-section">
            <span class="eyebrow">1–2 MINOR CHANGES THAT GO A LONG WAY</span>
            <div class="minor-changes-group">
              <div class="minor-change-row">
                <span class="minor-change-num">01</span>
                <input type="text" id="journal-change-1" class="field-input" value="${esc(draft.changeOne || '')}" placeholder="Tiny structural habit tweak #1..." />
              </div>
              <div class="minor-change-row">
                <span class="minor-change-num">02</span>
                <input type="text" id="journal-change-2" class="field-input" value="${esc(draft.changeTwo || '')}" placeholder="Tiny structural habit tweak #2 (optional)..." />
              </div>
            </div>
          </div>

          <div class="journal-section">
            <label class="eyebrow" for="journal-bothered">WHAT BOTHERED ME (DICHOTOMY OF CONTROL)</label>
            <input type="text" id="journal-bothered" class="field-input" value="${esc(draft.whatBotheredMe || '')}" placeholder="Name the friction or external noise plainly..." />
            <div class="dichotomy-grid" style="margin-top:6px;">
              <div class="dichotomy-col is-control">
                <span class="eyebrow">IN MY CONTROL</span>
                <textarea id="journal-in-control" class="field-textarea" rows="2" placeholder="My choices, boundaries, preparation...">${esc(draft.inMyControl || '')}</textarea>
              </div>
              <div class="dichotomy-col is-outside">
                <span class="eyebrow">OUTSIDE MY CONTROL</span>
                <textarea id="journal-outside-control" class="field-textarea" rows="2" placeholder="Others' urgency, curves, delays...">${esc(draft.outsideMyControl || '')}</textarea>
              </div>
            </div>
          </div>

          <div class="journal-section">
            <span class="eyebrow">PHILOSOPHY & DHARMA LENSES</span>
            <div class="lens-picker" role="group" aria-label="Philosophy lenses">
              ${PHILOSOPHY_LENSES.map(
                (lens) => `<button type="button" class="lens-chip${selectedLenses.has(lens.id) ? ' is-active' : ''}" data-action="toggle-journal-lens" data-lens-id="${esc(lens.id)}">${esc(lens.shortName)}</button>`
              ).join('')}
            </div>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
            <div style="display:flex;gap:8px;">
              <button type="submit" class="btn-primary">${icon('check', 14)} ${draft.id ? 'Update Entry' : 'Save Journal Entry'}</button>
              ${draft.id ? `<button type="button" class="btn-danger btn-sm" data-action="journal-delete" data-entry-id="${esc(draft.id)}">Delete</button>` : ''}
            </div>
            <span class="mono-label">${entries.length} ENTRIES STORED LOCALLY</span>
          </div>
        </form>

        <div class="gdocs-sync-bar">
          <div>
            <div class="eyebrow">GOOGLE DOCS & LOCAL MARKDOWN SYNC</div>
            <div style="font-size:var(--text-xs);color:var(--ink-secondary);">${esc(ui.gdocsSyncNote || lastSyncLabel)}</div>
          </div>
          <button type="button" class="btn-secondary btn-sm" data-action="sync-gdocs">
            ${icon('cloud', 14)}
            <span>Sync to Google Doc</span>
          </button>
        </div>
      </section>

      <div class="col-stack">
        <section class="panel" aria-label="Philosophy affinity breakdown">
          <div class="panel-head">
            <div class="panel-head-copy">
              <span class="eyebrow">PHILOSOPHY & DHARMA LAB</span>
              <h2 class="panel-title">Lens Affinity Over Time</h2>
            </div>
            <span class="mono-label">${lensStats.topLens ? esc(lensStats.topLens.shortName) : 'EXPLORING'}</span>
          </div>
          <div class="affinity-list">
            ${lensStats.breakdown
              .map(
                (row) => `<div class="affinity-row">
                  <div class="affinity-row-head">
                    <span style="font-weight:500;">${esc(row.name)}</span>
                    <span class="mono-label tabular">${row.count} · ${row.sharePct}%</span>
                  </div>
                  ${renderLinearMeter(row.sharePct, { pillar: 'philosophy', size: 'thin', label: row.name })}
                  <span style="font-size:0.72rem;color:var(--muted);">${esc(row.thinkers)}</span>
                </div>`
              )
              .join('')}
          </div>
        </section>

        <section class="panel" aria-label="Agentic image inbox gallery">
          <div class="panel-head">
            <div class="panel-head-copy">
              <span class="eyebrow">AGENTIC IMAGE INBOX · ${media.length} ITEMS</span>
              <h2 class="panel-title">Whiteboards & Notices</h2>
            </div>
            <button type="button" class="btn-secondary btn-sm" data-action="open-camera-capture">
              ${icon('camera', 13)}
              <span>Snap Photo</span>
            </button>
          </div>
          ${
            media.length
              ? `<div class="media-inbox-grid">
                  ${media
                    .map((item) => {
                      const src = item.url || item.dataUrl || (item.filename ? `/media/${encodeURIComponent(item.filename)}` : '');
                      return `<article class="media-card">
                        ${src ? `<img class="media-thumb" src="${esc(src)}" alt="${esc(item.caption || item.filename)}" loading="lazy" />` : ''}
                        <div class="media-card-body">
                          <div class="media-caption">${esc(item.caption || item.filename || 'Captured photo')}</div>
                          <div class="media-meta">
                            <span>${esc(item.date || refDate)} · ${esc(item.status || 'pending').toUpperCase()}</span>
                            ${
                              item.status !== 'resolved'
                                ? `<button type="button" class="btn-ghost btn-sm" data-action="resolve-media" data-media-id="${esc(item.id)}">Resolve</button>`
                                : `<span>DISCUSSED</span>`
                            }
                          </div>
                        </div>
                      </article>`;
                    })
                    .join('')}
                </div>`
              : `<div class="empty-state">Snap a timetable notice, handwritten proof, or whiteboard — it lands here and inside Antigravity's live context for instant discussion.</div>`
          }
        </section>

        <section class="panel" aria-label="Journal archive">
          <div class="panel-head">
            <div class="panel-head-copy">
              <span class="eyebrow">ARCHIVE</span>
              <h2 class="panel-title">Recent Entries</h2>
            </div>
          </div>
          <div class="journal-archive-list">
            ${
              entries.length
                ? entries
                    .map(
                      (entry) => `<article class="journal-entry-card" data-action="journal-load" data-entry-id="${esc(entry.id)}" tabindex="0" role="button">
                        <div class="journal-entry-head">
                          <span class="journal-entry-title">${esc(entry.title || 'Untitled Entry')}</span>
                          <span class="mono-label">${esc(entry.date)}</span>
                        </div>
                        <p class="journal-entry-snippet">${esc(entry.body || '')}</p>
                        <div class="lens-picker" style="margin-top:4px;">
                          ${(entry.philosophyLenses || [])
                            .map((id) => `<span class="badge badge--neutral">${esc(PHILOSOPHY_LENS_MAP[id]?.shortName || id)}</span>`)
                            .join('')}
                          ${entry.minorChanges?.length ? `<span class="badge badge--neutral">${entry.minorChanges.length} MINOR CHANGES</span>` : ''}
                        </div>
                      </article>`
                    )
                    .join('')
                : `<div class="empty-state">Your reflections will appear here.</div>`
            }
          </div>
        </section>
      </div>
    </div>
  </div>`;
}

/* --------------------------------------------------------------------------
 * TAB 4: ARCS (Vestaboard Sunsets, HabitKit OLED Heatmap & Reviews)
 * -------------------------------------------------------------------------- */

export function renderArcsView({ state, refDate, ui }) {
  const sunsets = computeSunsetCountdowns(state, refDate);
  const heatmap = computeHeatmapData(state, refDate, 90);
  const momentum = computeMomentumScore(state, refDate, 14);
  const balance = computePillarBalance(state, refDate);
  const reviewPeriod = ui.reviewPeriod === 'daily' ? 'daily' : 'weekly';
  const review = computeArcReview(state, refDate, reviewPeriod);
  const activeArc = (state.monthlyArcs || []).find((a) => a.status === 'active') || state.monthlyArcs?.[0];
  const milestones = state.weeklyMilestones || [];

  return `<div class="screen-stack">
    <section class="vestaboard" aria-label="Vestaboard mechanical sunset departure board">
      <div class="vestaboard-head">
        <span class="eyebrow">VESTABOARD · HARD SUNSETS</span>
        <span class="mono-label">${esc(activeArc ? `${activeArc.title} (${activeArc.range})` : 'SEM 4 ARC')}</span>
      </div>
      <div class="flap-list">
        ${sunsets.map(renderVestaboardRow).join('')}
      </div>
    </section>

    <div class="desktop-split desktop-split--even">
      <div class="col-stack">
        <section class="panel" aria-label="HabitKit 90-day OLED heatmap and momentum">
          <div class="panel-head">
            <div class="panel-head-copy">
              <span class="eyebrow">HABITKIT OLED · 90-DAY CONSISTENCY</span>
              <h2 class="panel-title">Resilient Momentum</h2>
            </div>
            <span class="mono-label">${heatmap.activeDays}/90 DAYS</span>
          </div>

          <div class="momentum-card" style="margin-bottom:14px;">
            <div class="momentum-head">
              <span class="momentum-score">${momentum.score}</span>
              <div style="text-align:right;">
                <div class="eyebrow">${esc(momentum.trend.toUpperCase())} TREND</div>
                <div class="mono-label">${momentum.activeDays14d}/14 ACTIVE · ${momentum.shieldedDays14d} SHIELDED</div>
              </div>
            </div>
            ${renderLinearMeter(momentum.score, { pillar: 'vitality', size: 'md', label: '14-day resilient momentum' })}
            <p style="font-size:var(--text-xs);color:var(--ink-secondary);">${esc(momentum.resilienceNote)}</p>
          </div>

          <div class="oled-heatmap">
            <div class="heatmap-scroll">
              <div class="heatmap-grid" role="img" aria-label="90-day consistency heatmap">
                ${(heatmap.cells || [])
                  .map(
                    (c) =>
                      `<span class="heatmap-cell" data-level="${clamp(Number(c.intensity) || 0, 0, 4)}" title="${esc(c.label)}: ${c.completedCount}/${c.totalCount} quests${c.hasJournal ? ' · journal' : ''}"></span>`
                  )
                  .join('')}
              </div>
            </div>
            <div class="heatmap-legend">
              <span>${esc(heatmap.startDate)} — ${esc(heatmap.endDate)}</span>
              <div class="heatmap-legend-scale">
                <span>LESS</span>
                <span class="heatmap-cell" data-level="0"></span>
                <span class="heatmap-cell" data-level="1"></span>
                <span class="heatmap-cell" data-level="2"></span>
                <span class="heatmap-cell" data-level="3"></span>
                <span class="heatmap-cell" data-level="4"></span>
                <span>MORE</span>
              </div>
            </div>
          </div>
        </section>

        <section class="panel" aria-label="Weekly and daily arc review">
          <div class="panel-head">
            <div class="panel-head-copy">
              <span class="eyebrow">SCOPE-CREEP GUARDRAIL & REVIEW</span>
              <h2 class="panel-title">Arc Audit</h2>
            </div>
            <div class="segmented-control segmented-control--auto segmented-control--compact" role="group" aria-label="Review period">
              <button type="button" class="seg-btn${reviewPeriod === 'weekly' ? ' is-active' : ''}" data-action="set-review-period" data-period="weekly" aria-pressed="${reviewPeriod === 'weekly' ? 'true' : 'false'}">Weekly</button>
              <button type="button" class="seg-btn${reviewPeriod === 'daily' ? ' is-active' : ''}" data-action="set-review-period" data-period="daily" aria-pressed="${reviewPeriod === 'daily' ? 'true' : 'false'}">Daily</button>
            </div>
          </div>

          <div class="guardrail-banner ${review.scopeCreepAlert ? 'is-warn' : 'is-clear'}" style="margin-bottom:12px;">
            ${icon(review.scopeCreepAlert ? 'sos' : 'shield-check', 16)}
            <div>
              <div class="eyebrow">${review.scopeCreepAlert ? 'SCOPE-CREEP ALERT' : 'GUARDRAILS INTACT'}</div>
              <div style="font-size:var(--text-xs);color:var(--ink-secondary);margin-top:2px;">
                ${esc(review.recommendations?.[0] || 'Portfolio within sustainable weekly boundaries.')}
              </div>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:12px;">
            <div class="focus-log-item" style="flex-direction:column;align-items:flex-start;">
              <span class="eyebrow">COMPLETION</span>
              <span class="tabular" style="font-family:var(--font-display);font-size:1.1rem;">${review.completionPct}%</span>
            </div>
            <div class="focus-log-item" style="flex-direction:column;align-items:flex-start;">
              <span class="eyebrow">FOCUS MIN</span>
              <span class="tabular" style="font-family:var(--font-display);font-size:1.1rem;">${review.focusMinutesWindow}m</span>
            </div>
            <div class="focus-log-item" style="flex-direction:column;align-items:flex-start;">
              <span class="eyebrow">OVERLOAD</span>
              <span class="tabular" style="font-family:var(--font-display);font-size:1.1rem;">${review.overloadDays}d</span>
            </div>
          </div>

          <div class="col-stack" style="gap:6px;">
            ${GUARDRAIL_PORTFOLIO.map(
              (g) => `<div style="font-size:var(--text-xs);color:var(--ink-secondary);border-left:2px solid ${esc(g.color)};padding-left:10px;">
                <strong style="color:var(--ink);">${esc(g.group)}:</strong> ${esc(g.items.join(' · '))}
              </div>`
            ).join('')}
          </div>
        </section>
      </div>

      <div class="col-stack">
        <section class="panel" aria-label="6-pillar mastery matrix">
          <div class="panel-head">
            <div class="panel-head-copy">
              <span class="eyebrow">6-PILLAR MASTERY MATRIX</span>
              <h2 class="panel-title">Life Portfolio Balance</h2>
            </div>
            <span class="mono-label">LV.${state.profile?.level || 1} · ${esc(state.profile?.rankTitle || 'Builder')}</span>
          </div>
          <div class="pillar-matrix">
            ${(balance.scores || [])
              .map(
                (p) => `<div class="pillar-row" data-pillar="${esc(p.id)}">
                  <div class="pillar-row-head">
                    <span class="pillar-row-name">
                      <span class="pillar-swatch"></span>
                      <span>${esc(p.name)}</span>
                    </span>
                    <span class="mono-label tabular">LV.${p.level} · ${p.pct}% · ${p.xp} XP</span>
                  </div>
                  ${renderLinearMeter(p.pct, { pillar: p.id, size: 'thin', label: p.name })}
                </div>`
              )
              .join('')}
          </div>
        </section>

        <section class="panel" aria-label="Milestone boarding passes">
          <div class="panel-head">
            <div class="panel-head-copy">
              <span class="eyebrow">WEEKLY MILESTONES · BOARDING PASSES</span>
              <h2 class="panel-title">Active Targets</h2>
            </div>
          </div>
          <div class="boarding-pass-grid">
            ${milestones
              .map((m) => {
                const pct = m.target ? clamp(Math.round((m.current / m.target) * 100), 0, 100) : 0;
                return `<article class="boarding-pass" data-pillar="${esc(m.pillar)}">
                  <div class="bp-top">
                    <div>
                      <div class="eyebrow">${esc(PILLAR_MAP[m.pillar]?.shortName || m.pillar)}</div>
                      <div style="font-weight:500;margin-top:2px;">${esc(m.title)}</div>
                    </div>
                    <span class="mono-label tabular">${m.current}/${m.target} ${esc(m.unit)}</span>
                  </div>
                  <div class="bp-divider"></div>
                  ${renderLinearMeter(pct, { pillar: m.pillar, size: 'thin', label: m.title })}
                  <div class="bp-bottom">
                    <span class="mono-label">${pct}% COMPLETE</span>
                    <div style="display:flex;gap:6px;">
                      <button type="button" class="btn-ghost btn-sm" data-action="inc-milestone" data-milestone-id="${esc(m.id)}" data-delta="-1">-1</button>
                      <button type="button" class="btn-secondary btn-sm" data-action="inc-milestone" data-milestone-id="${esc(m.id)}" data-delta="1">+1</button>
                    </div>
                  </div>
                </article>`;
              })
              .join('')}
          </div>
        </section>

        <section class="panel" aria-label="ICS syllabus and timetable importer">
          <div class="panel-head">
            <div class="panel-head-copy">
              <span class="eyebrow">SMART .ICS IMPORTER · FEAT-14</span>
              <h2 class="panel-title">Syllabus & Timetable Drop-Zone</h2>
            </div>
          </div>
          <div class="ics-dropzone" id="ics-dropzone" data-action="trigger-ics-pick" tabindex="0" role="button">
            ${icon('upload', 20)}
            <div style="font-weight:500;color:var(--ink);">Drop a .ics syllabus or IITD timetable file here</div>
            <div style="font-size:var(--text-xs);color:var(--muted);">Or click to browse — parses anchored events with automatic 2-day advance reminders.</div>
          </div>
        </section>
      </div>
    </div>
  </div>`;
}

/* --------------------------------------------------------------------------
 * TAB 5: SYSTEM (Flexible Timetable, Antigravity MCP & iOS Kit)
 * -------------------------------------------------------------------------- */

export function renderSystemView({ state, refDate, ui, bridge, cloud }) {
  const parity = state.profile?.activeWeekParity === 'B' ? 'B' : 'A';
  const parityKey = parity === 'B' ? 'weekB' : 'weekA';
  const dayKey = DAY_KEYS.includes(ui.selectedDay) ? ui.selectedDay : 'mon';
  const slots = state.scheduleTemplate?.[parityKey]?.[dayKey] || [];
  const shiftMin = Number(state.profile?.clockShiftMinutes) || 0;
  const shiftLabel = shiftMin === 0 ? '0h' : `${shiftMin > 0 ? '+' : ''}${Math.round((shiftMin / 60) * 10) / 10}h`;
  const events = (state.calendarEvents || []).slice().sort((a, b) => a.date.localeCompare(b.date));
  const contextMd = compileAntigravityContextMarkdown(state, refDate);

  const cloudCfg = cloud?.config || {};
  const cloudConfigured = isSyncConfigured(cloudCfg);
  const cloudStatus = cloud?.status || (cloudConfigured ? 'synced' : 'local');
  const dotCls =
    cloudStatus === 'synced'
      ? 'is-synced'
      : cloudStatus === 'syncing'
        ? 'is-syncing'
        : cloudStatus === 'offline' || cloudStatus === 'error'
          ? 'is-offline'
          : 'is-local';
  const statusText =
    cloudStatus === 'synced'
      ? 'CLOUD SYNCED'
      : cloudStatus === 'syncing'
        ? 'SYNCING...'
        : cloudStatus === 'offline'
          ? 'OFFLINE LOCAL'
          : cloudStatus === 'error'
            ? 'SYNC ERROR'
            : 'LOCAL ONLY';

  let qrCardHtml = '';
  if (ui.showPairQR && cloudConfigured) {
    try {
      const baseUrl =
        (typeof window !== 'undefined' && window.location && window.location.href
          ? window.location.href.split('?')[0].split('#')[0]
          : 'https://mohnishbansaliitd-projects.github.io/quest-os/');
      const pairUrl = buildDevicePairURL(baseUrl, cloudCfg);
      const qrSvg = renderQRSVG(pairUrl, 212);
      qrCardHtml = `<div class="qr-card" id="cloud-qr-card">
        <div class="qr-frame" aria-label="Device pairing QR code">${qrSvg}</div>
        <p class="qr-caption">Scan with iPhone 16 or iPad Camera to pair your private GitHub sync repo automatically. Credentials stay only in local browser storage and are scrubbed from the URL bar.</p>
        <div class="pair-url-box" id="cloud-pair-url">${esc(pairUrl)}</div>
        <div class="sync-actions-row">
          <button type="button" class="btn-secondary btn-sm" data-action="cloud-copy-pair-url">${icon('copy', 13)} Copy Pair Link</button>
          <button type="button" class="btn-ghost btn-sm" data-action="cloud-toggle-qr">Hide QR</button>
        </div>
      </div>`;
    } catch (err) {
      qrCardHtml = `<div class="empty-state">${esc(err?.message || 'Could not generate pairing QR.')}</div>`;
    }
  }

  const cloudSyncCardHtml = `<section class="panel cloud-sync-card" id="cloud-sync-section" aria-label="Multi-device GitHub cloud sync">
    <div class="panel-head">
      <div class="panel-head-copy">
        <span class="eyebrow">MULTI-DEVICE CLOUD SYNC · MAC · IPAD · IPHONE 16</span>
        <h2 class="panel-title">Private GitHub Repo Sync</h2>
      </div>
      <span class="sync-status-pill">
        <span class="sync-status-dot ${dotCls}"></span>
        <span>${statusText}</span>
      </span>
    </div>

    <div class="sync-form-grid">
      <div class="field-group">
        <label class="eyebrow" for="cloud-repo-input">PRIVATE DATA REPO</label>
        <input type="text" id="cloud-repo-input" class="field-input" value="${esc(ui.cloudDraft?.repo ?? cloudCfg.repo ?? DEFAULT_SYNC_REPO)}" placeholder="${esc(DEFAULT_SYNC_REPO)}" autocomplete="off" />
      </div>
      <div class="field-group">
        <label class="eyebrow" for="cloud-file-input">STATE FILENAME</label>
        <input type="text" id="cloud-file-input" class="field-input" value="${esc(ui.cloudDraft?.file ?? cloudCfg.file ?? DEFAULT_SYNC_FILE)}" placeholder="${esc(DEFAULT_SYNC_FILE)}" autocomplete="off" />
      </div>
      <div class="field-group">
        <label class="eyebrow" for="cloud-device-input">DEVICE NAME</label>
        <input type="text" id="cloud-device-input" class="field-input" value="${esc(ui.cloudDraft?.deviceName ?? cloudCfg.deviceName ?? 'Mac')}" placeholder="Mac / iPhone 16 / iPad" autocomplete="off" />
      </div>
      <div class="field-group">
        <label class="eyebrow" for="cloud-token-input">FINE-GRAINED PAT (LOCAL ONLY)</label>
        <input type="password" id="cloud-token-input" class="field-input" value="${esc(ui.cloudDraft?.token ?? cloudCfg.token ?? '')}" placeholder="github_pat_..." autocomplete="off" />
      </div>
    </div>

    <div style="font-size:var(--text-xs);color:var(--ink-secondary);line-height:1.5;">
      Create a repo-scoped Fine-Grained Token (Contents: Read & Write on <code>quest-os-data</code>):
      <a class="pat-help-link" href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">github.com/settings/personal-access-tokens/new</a>.
      Token is stored strictly in <code>quest_os_sync_cfg_v1</code> and never written to <code>state.json</code> or backups.
    </div>

    ${
      cloud?.lastSyncAt || cloud?.message
        ? `<div class="mono-label">${esc(cloud.message || `LAST SYNCED ${cloud.lastSyncAt.slice(0, 19).replace('T', ' ')} UTC`)}</div>`
        : ''
    }

    <div class="sync-actions-row">
      <button type="button" class="btn-primary btn-sm" data-action="cloud-save-sync">
        ${icon('cloud', 14)}
        <span>Save & Sync Now</span>
      </button>
      <button type="button" class="btn-secondary btn-sm" data-action="cloud-toggle-qr">
        ${icon('smartphone', 14)}
        <span>${ui.showPairQR ? 'Hide Pair QR' : 'Show QR to Pair iPhone / iPad'}</span>
      </button>
      ${
        cloudConfigured
          ? `<button type="button" class="btn-danger btn-sm" data-action="cloud-disconnect">Disconnect</button>`
          : ''
      }
    </div>

    ${qrCardHtml}
  </section>`;

  return `<div class="screen-stack">
    <div class="desktop-split">
      <div class="col-stack">
        <section class="panel" aria-label="Mon-Sun flexible timetable editor">
          <div class="panel-head">
            <div class="panel-head-copy">
              <span class="eyebrow">FLEXIBLE TIMETABLE · WEEK ${parity} · SHIFT ${shiftLabel}</span>
              <h2 class="panel-title">Mon–Sun Schedule</h2>
            </div>
            <button type="button" class="btn-secondary btn-sm" data-action="open-add-slot">
              ${icon('plus', 13)}
              <span>Slot</span>
            </button>
          </div>

          <div class="timetable-toolbar" style="margin-bottom:12px;">
            <div class="segmented-control segmented-control--auto segmented-control--compact" role="group" aria-label="Week parity">
              <button type="button" class="seg-btn${parity === 'A' ? ' is-active' : ''}" data-action="set-parity" data-parity="A" aria-pressed="${parity === 'A' ? 'true' : 'false'}">Week A</button>
              <button type="button" class="seg-btn${parity === 'B' ? ' is-active' : ''}" data-action="set-parity" data-parity="B" aria-pressed="${parity === 'B' ? 'true' : 'false'}">Week B</button>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="btn-secondary btn-sm" data-action="shift-clock" data-delta="-60">-1h</button>
              <button type="button" class="btn-secondary btn-sm" data-action="shift-clock" data-delta="60">+1h</button>
              <button type="button" class="btn-primary btn-sm" data-action="open-add-event">${icon('calendar', 13)} Anchored Event</button>
            </div>
          </div>

          <div class="day-tabs" role="tablist" aria-label="Days of week" style="margin-bottom:12px;">
            ${DAY_KEYS.map(
              (dk) => `<button type="button" class="flashlight-tab${dk === dayKey ? ' is-active' : ''}" role="tab" aria-selected="${dk === dayKey ? 'true' : 'false'}" data-action="select-day" data-day="${dk}">${esc(DAY_LABELS[dk])}</button>`
            ).join('')}
          </div>

          <div class="timetable-list">
            ${
              slots.length
                ? slots
                    .map(
                      (sl) => `<div class="timetable-slot" data-pillar="${esc(sl.pillar || 'commitments')}">
                        <div style="min-width:0;">
                          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                            <span class="time-block-time">${esc(sl.start || sl.startTime || '')}–${esc(sl.end || sl.endTime || '')}</span>
                            <span class="badge badge--neutral">${sl.anchored ? 'ANCHORED' : 'FLEX'}</span>
                          </div>
                          <div style="font-weight:500;margin-top:3px;">${esc(sl.title)}</div>
                        </div>
                        <div style="display:flex;gap:6px;flex-shrink:0;">
                          <button type="button" class="btn-ghost btn-sm" data-action="toggle-slot-anchor" data-slot-id="${esc(sl.id)}" title="Toggle Anchored / Flex">${icon(sl.anchored ? 'lock' : 'unlock', 13)}</button>
                          <button type="button" class="btn-ghost btn-sm" data-action="delete-slot" data-slot-id="${esc(sl.id)}" aria-label="Delete slot">${icon('trash', 13)}</button>
                        </div>
                      </div>`
                    )
                    .join('')
                : `<div class="empty-state">No template blocks on ${esc(DAY_LABELS[dayKey])}. Tap "+ Slot" to add one.</div>`
            }
          </div>
        </section>

        <section class="panel" aria-label="Anchored calendar events and advance reminders">
          <div class="panel-head">
            <div class="panel-head-copy">
              <span class="eyebrow">ANCHORED EVENTS & ADVANCE REMINDERS</span>
              <h2 class="panel-title">Scheduled Dates (${events.length})</h2>
            </div>
            <button type="button" class="btn-secondary btn-sm" data-action="open-add-event">${icon('plus', 13)} Add</button>
          </div>
          <div class="timetable-list">
            ${
              events.length
                ? events
                    .map(
                      (ev) => `<div class="timetable-slot" data-pillar="${esc(ev.pillar || 'academics')}">
                        <div style="min-width:0;">
                          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                            <span class="time-block-time">${esc(ev.date)} · ${esc(ev.startTime)}</span>
                            ${ev.remindDaysBefore > 0 ? `<span class="badge badge--neutral">REMIND ${ev.remindDaysBefore}D</span>` : ''}
                          </div>
                          <div style="font-weight:500;margin-top:3px;">${esc(ev.title)}</div>
                        </div>
                        <button type="button" class="btn-ghost btn-sm" data-action="delete-event" data-event-id="${esc(ev.id)}" aria-label="Delete event">${icon('trash', 13)}</button>
                      </div>`
                    )
                    .join('')
                : `<div class="empty-state">No upcoming anchored events. Use Quick Capture ("Extra tutorial 2026-12-26 15:00 remind 2d") or Add Event.</div>`
            }
          </div>
        </section>

        <section class="panel" aria-label="Local data management">
          <div class="panel-head">
            <div class="panel-head-copy">
              <span class="eyebrow">LOCAL-FIRST DATA VAULT</span>
              <h2 class="panel-title">Backup & Restore</h2>
            </div>
          </div>
          <div class="data-actions-row">
            <button type="button" class="btn-secondary btn-sm" data-action="export-json">${icon('download', 14)} Export JSON</button>
            <button type="button" class="btn-secondary btn-sm" data-action="trigger-json-import">${icon('upload', 14)} Import JSON</button>
            <button type="button" class="btn-danger btn-sm" data-action="reset-demo">${icon('rotate', 14)} Reset Seed Data</button>
          </div>
        </section>
      </div>

      <div class="col-stack">
        ${cloudSyncCardHtml}
        <section class="panel bridge-card" aria-label="Antigravity and MCP live hub">
          <div class="panel-head">
            <div class="panel-head-copy">
              <span class="eyebrow">ANTIGRAVITY & MCP LIVE HUB</span>
              <h2 class="panel-title">Agentic OS Bridge</h2>
            </div>
            <span class="status-pill">
              <span class="status-dot ${bridge.online ? 'is-live' : 'is-offline'}"></span>
              <span>${bridge.online ? 'BRIDGE LIVE' : 'OFFLINE LOCAL'}</span>
            </span>
          </div>

          <div class="field-group" style="margin-bottom:12px;">
            <label class="eyebrow" for="bridge-url-input">LOCAL BRIDGE URL (OPTIONAL, DEFAULT SAME-ORIGIN)</label>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <input type="url" id="bridge-url-input" class="field-input" style="flex:1;min-width:160px;" value="${esc(bridge.serverUrl || '')}" placeholder="http://127.0.0.1:8765" />
              <button type="button" class="btn-secondary btn-sm" data-action="bridge-sync">${icon('refresh', 13)} Sync</button>
            </div>
          </div>

          <div class="field-group" style="margin-bottom:12px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <span class="eyebrow">LIVE ANTIGRAVITY_CONTEXT.MD PREVIEW</span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="btn-ghost btn-sm" data-action="copy-context">${icon('copy', 13)} Copy Context</button>
                <button type="button" class="btn-primary btn-sm" data-action="copy-nightly-prompt">${icon('terminal', 13)} Nightly Prompt</button>
              </div>
            </div>
            <pre class="code-block">${esc(contextMd)}</pre>
          </div>

          <div class="field-group" style="margin-bottom:12px;">
            <label class="eyebrow" for="patch-input">VALIDATED QUESTOS_PATCH_V2 IMPORTER</label>
            <textarea id="patch-input" class="field-textarea" rows="3" placeholder='Paste questos_patch_v2 JSON from Antigravity, Claude, or ChatGPT...'>${esc(ui.patchDraft || '')}</textarea>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn-primary btn-sm" data-action="apply-patch">${icon('check', 13)} Apply Patch</button>
              <button type="button" class="btn-secondary btn-sm" data-action="rollback-patch">${icon('undo', 13)} Undo Last Patch</button>
            </div>
          </div>

          <div class="field-group">
            <span class="eyebrow">18-TOOL MCP SERVER (MCP_SETUP.MD)</span>
            <div class="mcp-tool-list">
              ${MCP_TOOL_CATALOG.map(
                (t) => `<div class="mcp-tool-row">
                  <span class="mcp-tool-name">${esc(t.name)}</span>
                  <span style="color:var(--muted);text-align:right;">${esc(t.desc)}</span>
                </div>`
              ).join('')}
            </div>
          </div>
        </section>

        <section class="panel" aria-label="iPhone 16 Widgets and Apple Shortcuts Hub">
          <div class="panel-head">
            <div class="panel-head-copy">
              <span class="eyebrow">IPHONE 16 · SCRIPTABLE & SHORTCUTS</span>
              <h2 class="panel-title">iOS Companion Kit</h2>
            </div>
            <button type="button" class="btn-primary btn-sm" data-action="copy-scriptable-widget">
              ${icon('smartphone', 13)}
              <span>Copy Scriptable Widget</span>
            </button>
          </div>

          <div class="ios-kit-grid">
            ${IOS_SHORTCUTS_LIST.map(
              (sc) => `<div class="shortcut-card">
                <div style="font-weight:500;font-size:var(--text-sm);">${esc(sc.label)}</div>
                <div class="mono-label">${esc(sc.name)}</div>
                <p style="font-size:var(--text-xs);color:var(--ink-secondary);">${esc(sc.desc)}</p>
                <div style="display:flex;gap:6px;margin-top:auto;flex-wrap:wrap;">
                  <a class="btn-secondary btn-sm" href="${esc(sc.url)}">${icon('shortcut', 12)} Run</a>
                  <button type="button" class="btn-ghost btn-sm" data-action="copy-text" data-copy="${esc(sc.url)}">${icon('copy', 12)} Link</button>
                </div>
              </div>`
            ).join('')}
          </div>
        </section>
      </div>
    </div>
  </div>`;
}

/* --------------------------------------------------------------------------
 * BOTTOM SHEET RENDERERS (Breaker, Slip, Detour, Shutdown, Forms)
 * -------------------------------------------------------------------------- */

export function renderCircuitBreakerSheet(breakerState) {
  const secLeft = clamp(Number(breakerState.secondsLeft) ?? 60, 0, 60);
  const elapsed = 60 - secLeft;
  const cyclePos = elapsed % 12; // 4s inhale, 2s hold, 6s exhale
  let cue = 'INHALE · 4S';
  let barPct = 0;
  if (cyclePos < 4) {
    cue = `INHALE · ${4 - cyclePos}S`;
    barPct = Math.round(((cyclePos + 1) / 4) * 100);
  } else if (cyclePos < 6) {
    cue = `HOLD · ${6 - cyclePos}S`;
    barPct = 100;
  } else {
    cue = `EXHALE · ${12 - cyclePos}S`;
    barPct = Math.round(((12 - cyclePos) / 6) * 100);
  }

  return {
    title: '60-SEC STOIC CIRCUIT BREAKER',
    body: `<div class="breaker-shell">
      <div class="breath-box">
        <span class="eyebrow">PHYSIOLOGICAL RESET · ${secLeft}S REMAINING</span>
        <div class="breath-cue" id="breaker-cue">${cue}</div>
        <div class="breath-track" aria-label="Breath pacing bar">
          <div class="breath-bar" id="breaker-bar" style="width:${barPct}%"></div>
        </div>
        <div style="display:flex;justify-content:center;gap:8px;margin-top:4px;">
          <button type="button" class="btn-secondary btn-sm" data-action="breaker-toggle">
            ${icon(breakerState.running ? 'pause' : 'play', 13)}
            <span>${breakerState.running ? 'Pause Pacer' : 'Start 60s Pacer'}</span>
          </button>
          <button type="button" class="btn-ghost btn-sm" data-action="breaker-reset">Reset</button>
        </div>
      </div>

      <div class="dichotomy-grid">
        <div class="dichotomy-col is-control">
          <span class="eyebrow">IN MY CONTROL NOW</span>
          <textarea id="breaker-in-control" class="field-textarea" rows="2" placeholder="Next single physical action, composure...">${esc(breakerState.inMyControl || '')}</textarea>
        </div>
        <div class="dichotomy-col is-outside">
          <span class="eyebrow">OUTSIDE MY CONTROL</span>
          <textarea id="breaker-outside-control" class="field-textarea" rows="2" placeholder="Past errors, others' pace, noise...">${esc(breakerState.outsideMyControl || '')}</textarea>
        </div>
      </div>

      <div class="field-group">
        <label class="eyebrow" for="breaker-next-action">ONE SMALLEST NEXT PHYSICAL ACTION</label>
        <input type="text" id="breaker-next-action" class="field-input" value="${esc(breakerState.nextAction || '')}" placeholder="Pick one zero-ego action right now..." />
        <div class="lens-picker" style="margin-top:4px;">
          ${(STOIC_CIRCUIT_BREAKER.steps?.[2]?.suggestedActions || [])
            .map(
              (act) => `<button type="button" class="lens-chip" data-action="breaker-pick-action" data-val="${esc(act)}">${esc(act)}</button>`
            )
            .join('')}
        </div>
      </div>
    </div>`,
    footer: `<button type="button" class="btn-ghost btn-sm" data-action="close-sheet">Dismiss</button>
      <button type="button" class="btn-primary btn-sm" data-action="breaker-complete">${icon('check', 14)} Log Reset & Return</button>`,
  };
}

export function renderSlipSheet(quest) {
  return {
    title: 'ZERO-GUILT SLIP PROTOCOL',
    body: `<div class="col-stack" style="gap:14px;">
      <div style="font-weight:500;">${esc(quest.title)}</div>
      <div class="field-group">
        <label class="eyebrow" for="slip-friction-select">WHAT CAUSED THE DRAG? (STRUCTURAL, ZERO BLAME)</label>
        <select id="slip-friction-select" class="field-select">
          ${FRICTION_TAGS.map((t) => `<option value="${esc(t.id)}">${esc(t.label)}</option>`).join('')}
        </select>
      </div>
      <div class="slip-options">
        <button type="button" class="slip-option-btn" data-action="slip-resolve" data-mode="tomorrow" data-quest-id="${esc(quest.id)}">
          <div>
            <div style="font-weight:500;">Reschedule to Tomorrow</div>
            <div style="font-size:var(--text-xs);color:var(--muted);">Moves cleanly without breaking momentum.</div>
          </div>
          ${icon('arrow-right', 15)}
        </button>
        <button type="button" class="slip-option-btn" data-action="slip-resolve" data-mode="shrink" data-quest-id="${esc(quest.id)}">
          <div>
            <div style="font-weight:500;">Shrink to 15-Minute Minimum</div>
            <div style="font-size:var(--text-xs);color:var(--muted);">Lower activation friction and ship a clean start.</div>
          </div>
          ${icon('arrow-right', 15)}
        </button>
        <button type="button" class="slip-option-btn" data-action="slip-resolve" data-mode="flex" data-quest-id="${esc(quest.id)}">
          <div>
            <div style="font-weight:500;">Log Slip & Keep Flexible</div>
            <div style="font-size:var(--text-xs);color:var(--muted);">Records friction telemetry for Antigravity without guilt.</div>
          </div>
          ${icon('arrow-right', 15)}
        </button>
        <button type="button" class="slip-option-btn" data-action="slip-resolve" data-mode="drop" data-quest-id="${esc(quest.id)}">
          <div>
            <div style="font-weight:500;">Drop Deliberately</div>
            <div style="font-size:var(--text-xs);color:var(--muted);">Conscious cut to protect higher-value blocks.</div>
          </div>
          ${icon('x', 15)}
        </button>
      </div>
    </div>`,
    footer: `<button type="button" class="btn-ghost btn-sm" data-action="close-sheet">Cancel</button>`,
  };
}

export function renderDetourSheet(state, refDate) {
  const timeline = getTimelineForDate(state, refDate);
  const anchoredCount = timeline.filter((b) => b.anchored).length;
  const flexCount = timeline.filter((b) => !b.anchored && b.kind !== 'detour').length;
  const presets = [
    { title: 'Chai & Walk with Friends', durationMin: 45, startTime: '16:30' },
    { title: 'Spontaneous Coffee Debrief', durationMin: 30, startTime: '14:30' },
    { title: 'Campus Outing / Dinner', durationMin: 90, startTime: '18:00' },
  ];

  return {
    title: 'SPONTANEOUS COLLEGE DETOUR',
    body: `<div class="col-stack" style="gap:14px;">
      <div class="detour-ripple-preview">
        <strong>Ripple Protection:</strong> ${anchoredCount} anchored classes stay locked in place. Only ${flexCount} unanchored flex blocks shift gently after your detour.
      </div>
      <div class="detour-presets">
        ${presets
          .map(
            (p) => `<button type="button" class="detour-preset-btn" data-action="apply-detour-preset" data-title="${esc(p.title)}" data-start="${esc(p.startTime)}" data-dur="${p.durationMin}">
              <div>
                <div style="font-weight:500;">${esc(p.title)}</div>
                <div class="mono-label">${esc(p.startTime)} · ${p.durationMin}M</div>
              </div>
              ${icon('detour', 15)}
            </button>`
          )
          .join('')}
      </div>
      <form id="custom-detour-form" class="col-stack" style="gap:10px;">
        <div class="field-group">
          <label class="eyebrow" for="detour-title">CUSTOM DETOUR</label>
          <input type="text" id="detour-title" class="field-input" placeholder="e.g. Late chai with wingmates" required />
        </div>
        <div class="field-row">
          <div class="field-group">
            <label class="eyebrow" for="detour-start">START TIME</label>
            <input type="time" id="detour-start" class="field-input" value="15:00" required />
          </div>
          <div class="field-group">
            <label class="eyebrow" for="detour-dur">DURATION (MIN)</label>
            <input type="number" id="detour-dur" class="field-input" value="45" min="15" max="240" step="15" required />
          </div>
        </div>
      </form>
    </div>`,
    footer: `<button type="button" class="btn-ghost btn-sm" data-action="close-sheet">Cancel</button>
      <button type="submit" form="custom-detour-form" class="btn-primary btn-sm">${icon('detour', 14)} Apply Detour</button>`,
  };
}

export function renderShutdownSheet(state, refDate, promptText) {
  const log = ensureDayLog(state, refDate);
  const doneCount = (log.quests || []).filter((q) => q.completed).length;
  const totalCount = (log.quests || []).length;
  const hasTodayJournal = (state.journalEntries || []).some((e) => e.date === refDate);

  return {
    title: 'NIGHTLY 5-MIN SHUTDOWN & AI SYNC',
    body: `<div class="col-stack" style="gap:14px;">
      <div class="shutdown-steps">
        <div class="shutdown-item">
          <span>1. Review Today's Quests (${doneCount}/${totalCount} cleared)</span>
          <span class="badge badge--neutral">${doneCount === totalCount && totalCount > 0 ? 'CLEARED' : 'LOGGED'}</span>
        </div>
        <div class="shutdown-item">
          <span>2. Bear Brain Dump & 1–2 Minor Changes</span>
          <button type="button" class="btn-ghost btn-sm" data-action="shutdown-go-journal">${hasTodayJournal ? 'Edit' : 'Write'}</button>
        </div>
        <div class="shutdown-item">
          <span>3. Hand Off to Antigravity / AI Agent</span>
          <button type="button" class="btn-secondary btn-sm" data-action="copy-nightly-prompt">${icon('copy', 13)} Copy Prompt</button>
        </div>
      </div>

      <div class="field-group">
        <span class="eyebrow">AGENT HANDOFF PROMPT PREVIEW (STRESSTAG STRICTLY EXCLUDED)</span>
        <pre class="code-block" style="max-height:140px;">${esc(promptText.slice(0, 1400))}${promptText.length > 1400 ? '\n...' : ''}</pre>
      </div>

      <div class="field-group">
        <label class="eyebrow" for="shutdown-patch-input">PASTE TOMORROW'S QUESTOS_PATCH_V2 JSON (OPTIONAL)</label>
        <textarea id="shutdown-patch-input" class="field-textarea" rows="3" placeholder='{"schema":"questos_patch_v2", ...}'></textarea>
      </div>
    </div>`,
    footer: `<button type="button" class="btn-ghost btn-sm" data-action="close-sheet">Close</button>
      <button type="button" class="btn-secondary btn-sm" data-action="apply-shutdown-patch">Apply Patch</button>
      <button type="button" class="btn-primary btn-sm" data-action="finish-shutdown">${icon('check', 14)} Complete Shutdown</button>`,
  };
}

export function renderAddQuestSheet() {
  return {
    title: 'ADD QUEST',
    body: `<form id="add-quest-form" class="col-stack" style="gap:12px;">
      <div class="field-group">
        <label class="eyebrow" for="aq-title">QUEST TITLE</label>
        <input type="text" id="aq-title" class="field-input" placeholder="e.g. Solve 2 Graph DP problems" required />
      </div>
      <div class="field-row">
        <div class="field-group">
          <label class="eyebrow" for="aq-pillar">PILLAR</label>
          <select id="aq-pillar" class="field-select">
            ${PILLARS.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}
          </select>
        </div>
        <div class="field-group">
          <label class="eyebrow" for="aq-tier">TIER</label>
          <select id="aq-tier" class="field-select">
            <option value="main" selected>Main Quest</option>
            <option value="vitality">Vitality Floor</option>
            <option value="side">Side / Curiosity</option>
          </select>
        </div>
      </div>
      <div class="field-row">
        <div class="field-group">
          <label class="eyebrow" for="aq-dur">DURATION (MIN)</label>
          <input type="number" id="aq-dur" class="field-input" value="45" min="10" max="240" step="5" />
        </div>
        <div class="field-group">
          <label class="eyebrow" for="aq-slot">TIME SLOT</label>
          <select id="aq-slot" class="field-select">
            ${TIME_SLOTS.map((s) => `<option value="${esc(s.id)}">${esc(s.label)}</option>`).join('')}
          </select>
        </div>
      </div>
    </form>`,
    footer: `<button type="button" class="btn-ghost btn-sm" data-action="close-sheet">Cancel</button>
      <button type="submit" form="add-quest-form" class="btn-primary btn-sm">${icon('plus', 14)} Add Quest</button>`,
  };
}

export function renderAddEventSheet(refDate) {
  return {
    title: 'ADD ANCHORED EVENT & REMINDER',
    body: `<form id="add-event-form" class="col-stack" style="gap:12px;">
      <div class="field-group">
        <label class="eyebrow" for="ae-title">EVENT TITLE</label>
        <input type="text" id="ae-title" class="field-input" placeholder="e.g. Extra COL1101 Tutorial" required />
      </div>
      <div class="field-row">
        <div class="field-group">
          <label class="eyebrow" for="ae-date">DATE</label>
          <input type="date" id="ae-date" class="field-input" value="${esc(refDate)}" required />
        </div>
        <div class="field-group">
          <label class="eyebrow" for="ae-remind">REMIND DAYS BEFORE</label>
          <input type="number" id="ae-remind" class="field-input" value="2" min="0" max="30" />
        </div>
      </div>
      <div class="field-row">
        <div class="field-group">
          <label class="eyebrow" for="ae-start">START TIME</label>
          <input type="time" id="ae-start" class="field-input" value="15:00" required />
        </div>
        <div class="field-group">
          <label class="eyebrow" for="ae-dur">DURATION (MIN)</label>
          <input type="number" id="ae-dur" class="field-input" value="60" min="15" max="300" step="15" />
        </div>
      </div>
      <div class="field-row">
        <div class="field-group">
          <label class="eyebrow" for="ae-pillar">PILLAR</label>
          <select id="ae-pillar" class="field-select">
            ${PILLARS.map((p) => `<option value="${esc(p.id)}"${p.id === 'academics' ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}
          </select>
        </div>
        <div class="field-group">
          <label class="eyebrow" for="ae-location">LOCATION (OPTIONAL)</label>
          <input type="text" id="ae-location" class="field-input" placeholder="e.g. LHC 308" />
        </div>
      </div>
    </form>`,
    footer: `<button type="button" class="btn-ghost btn-sm" data-action="close-sheet">Cancel</button>
      <button type="submit" form="add-event-form" class="btn-primary btn-sm">${icon('calendar', 14)} Save Event</button>`,
  };
}

export function renderAddSlotSheet(parity, dayKey) {
  return {
    title: `ADD ${DAY_LABELS[dayKey] || dayKey} SLOT (WEEK ${parity})`,
    body: `<form id="add-slot-form" class="col-stack" style="gap:12px;">
      <div class="field-group">
        <label class="eyebrow" for="as-title">BLOCK TITLE</label>
        <input type="text" id="as-title" class="field-input" placeholder="e.g. DSA Timed Set or COL1101 Lecture" required />
      </div>
      <div class="field-row">
        <div class="field-group">
          <label class="eyebrow" for="as-start">START</label>
          <input type="time" id="as-start" class="field-input" value="10:00" required />
        </div>
        <div class="field-group">
          <label class="eyebrow" for="as-end">END</label>
          <input type="time" id="as-end" class="field-input" value="11:30" required />
        </div>
      </div>
      <div class="field-row">
        <div class="field-group">
          <label class="eyebrow" for="as-pillar">PILLAR</label>
          <select id="as-pillar" class="field-select">
            ${PILLARS.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}
          </select>
        </div>
        <div class="field-group">
          <label class="eyebrow" for="as-anchored">FLEXIBILITY</label>
          <select id="as-anchored" class="field-select">
            <option value="true">Anchored (Immutable Class/Lab)</option>
            <option value="false" selected>Flexible (Ripples on Detour)</option>
          </select>
        </div>
      </div>
    </form>`,
    footer: `<button type="button" class="btn-ghost btn-sm" data-action="close-sheet">Cancel</button>
      <button type="submit" form="add-slot-form" class="btn-primary btn-sm">${icon('plus', 14)} Add Slot</button>`,
  };
}

export function renderImageUploadSheet(pendingImg) {
  return {
    title: 'SNAP TO AGENTIC OS INBOX',
    body: `<form id="image-upload-form" class="col-stack" style="gap:12px;">
      ${pendingImg.dataUrl ? `<img src="${esc(pendingImg.dataUrl)}" alt="Captured preview" style="width:100%;max-height:220px;object-fit:contain;border-radius:var(--r-md);border:1px solid var(--border);background:var(--oled-bg);" />` : ''}
      <div class="field-group">
        <label class="eyebrow" for="img-caption-input">CAPTION / QUESTION FOR ANTIGRAVITY</label>
        <input type="text" id="img-caption-input" class="field-input" value="${esc(pendingImg.caption || '')}" placeholder="e.g. Updated COL1101 tutorial schedule — add reminder 2d before" />
      </div>
    </form>`,
    footer: `<button type="button" class="btn-ghost btn-sm" data-action="close-sheet">Cancel</button>
      <button type="submit" form="image-upload-form" class="btn-primary btn-sm">${icon('upload', 14)} Save to Agentic Inbox</button>`,
  };
}
