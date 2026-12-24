/**
 * QuestOS v3 — Pure View & Component Renderers ("Calm Unlock")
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
  CONTEXT_MODES,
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
  setContextMode,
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

function renderCircadianSparkline(circadian, nowMin) {
  const pts = (circadian?.points || []).filter((p) => p.hour >= 7 && p.hour <= 23);
  if (!pts.length) return '';
  const width = 180;
  const height = 22;
  const coords = pts.map((p, i) => {
    const x = Math.round((i / Math.max(1, pts.length - 1)) * (width - 8) + 4);
    const y = Math.round(height - 3 - (clamp(p.energyPct, 10, 100) / 100) * (height - 6));
    return { x, y, hour: p.hour, energyPct: p.energyPct };
  });
  const line = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const area = `4,${height - 2} ${line} ${width - 4},${height - 2}`;

  // Current time dot clamped inside 07:00..23:00
  const clampedHour = clamp(nowMin / 60, 7, 23);
  const ratio = (clampedHour - 7) / 16;
  const dotIdx = clamp(Math.round(ratio * (coords.length - 1)), 0, coords.length - 1);
  const dot = coords[dotIdx];

  return `<svg class="calm-circadian-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-label="Circadian energy wave">
    <polygon points="${area}" fill="var(--pillar-vitality)" fill-opacity="0.12" />
    <polyline points="${line}" fill="none" stroke="var(--pillar-vitality)" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" />
    <line x1="${dot.x}" y1="2" x2="${dot.x}" y2="${height - 2}" stroke="var(--ink)" stroke-opacity="0.32" stroke-width="1" stroke-dasharray="2 2" />
  </svg>`;
}

function getCurrentMinutesOfDay() {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

function pickNextTwoBlocks(timeline, nowMin) {
  const nonSleep = (timeline || []).filter((b) => b.kind !== 'sleep');
  const pool = nonSleep.length ? nonSleep : timeline || [];
  const upcoming = pool.filter((b) => b.endMin > nowMin);
  if (upcoming.length >= 2) {
    return { blocks: upcoming.slice(0, 2), label: 'UP NEXT' };
  }
  if (upcoming.length === 1) {
    return { blocks: upcoming, label: 'UP NEXT' };
  }
  return { blocks: pool.slice(0, 2), label: "TODAY'S ANCHORS" };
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
    <div class="flap-right">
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
 * TAB 1: TODAY (Calm Unlock — Hero, Next 2 Events, Quests, Whisper Drawers)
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
  const pulse = log.pulse || {};
  const nowMin = getCurrentMinutesOfDay();

  const quests = log.quests || [];
  const activeQuests = quests.filter((q) => !q.pausedByWellbeing && !q.pausedByShield && !q.pausedByMode);
  const pausedQuests = quests.filter((q) => q.pausedByWellbeing || q.pausedByShield || q.pausedByMode);
  const completedCount = activeQuests.filter((q) => q.completed).length;
  const totalCount = activeQuests.length;
  const dayPct = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;

  // Sort active quests: incomplete first, completed dimmed below
  const sortedQuests = [
    ...activeQuests.filter((q) => !q.completed),
    ...activeQuests.filter((q) => q.completed),
  ];

  // 1. Dismissible Advance Reminders Strip (ONLY when active)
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

  // 2. Frameless Breathing Hero + Whisper Unlock for Check-In & Stoic Deck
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

  const tierCls = readiness.tier === 'red' ? 'is-red' : readiness.tier === 'amber' ? 'is-amber' : 'is-green';
  const heroEyebrow = `${readiness.contextMode !== 'normal' ? `${modeMeta.shortLabel.toUpperCase()} · ` : ''}${String(pulse.stateWord || 'Composed').toUpperCase()} · ~${readiness.capacityPct}%`;

  const checkinDrawerHtml = ui.openTodayCheckin
    ? `<div class="calm-drawer">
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

          <button type="button" class="calm-whisper-btn calm-whisper-btn--left" data-action="toggle-drawer" data-drawer="todayDeck" aria-expanded="${ui.openTodayDeck ? 'true' : 'false'}">
            <span>Stoic Check-In Deck (0${deckIdx + 1}/0${STOIC_DECK_CARDS.length})</span>
            <span class="calm-chevron-inline${ui.openTodayDeck ? ' is-open' : ''}">${icon('chevron-down', 13)}</span>
          </button>

          ${
            ui.openTodayDeck
              ? `<div class="stoic-card" data-card-id="${esc(activeCard.id)}">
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
                </div>`
              : ''
          }
        </div>
      </div>`
    : '';

  const heroHtml = `<section class="calm-hero" aria-label="Today readiness summary">
    <span class="calm-eyebrow">${esc(heroEyebrow)}</span>
    <div class="calm-hero-metric">
      <span class="calm-hero-num">${completedCount}</span>
      <span class="calm-hero-den">/ ${totalCount}</span>
    </div>
    <span class="calm-hero-sub">CLEARED TODAY</span>
    <div class="calm-hairline" role="progressbar" aria-valuenow="${dayPct}" aria-valuemin="0" aria-valuemax="100" aria-label="Daily quest progress">
      <span class="calm-hairline-fill ${tierCls}" style="width: ${dayPct}%"></span>
    </div>
    <button type="button" class="calm-whisper-btn" data-action="toggle-drawer" data-drawer="todayCheckin" aria-expanded="${ui.openTodayCheckin ? 'true' : 'false'}">
      <span>Peak ${esc(circadian.peakWindow)} · ${esc(pulse.sleep || '7h')} sleep · Momentum ${momentum.score}</span>
      <span class="calm-chevron-inline${ui.openTodayCheckin ? ' is-open' : ''}">${icon('chevron-down', 12)}</span>
    </button>
    ${checkinDrawerHtml}
  </section>`;

  // 3. Active Context Mode Banner (ONLY when not normal)
  const modeBannerHtml =
    readiness.contextMode !== 'normal'
      ? `<section class="calm-mode-banner" data-mode="${esc(readiness.contextMode)}" aria-label="Active context mode">
          <div class="calm-mode-banner-copy">
            <strong>${esc(modeMeta.label)}</strong>
            <span>Cap ${readiness.mainCap} main · ${pausedQuests.length} paused${readiness.vitalityXpMultiplier > 1 ? ' · 1.5x Vitality' : ''}</span>
          </div>
          <div class="calm-mode-banner-actions">
            <button type="button" class="calm-link-btn" data-action="open-context-mode">Change</button>
            <button type="button" class="calm-link-btn calm-link-btn--strong" data-action="select-context-mode" data-mode="normal">Normal</button>
          </div>
        </section>`
      : '';

  // 4. Clean 1-Line Quick Capture
  const capturePreviewHtml = renderCapturePreviewHTML(ui.captureDraft, refDate);
  const captureBarHtml = `<section class="calm-capture" aria-label="Natural-language quick capture">
    <form class="capture-row" id="quick-capture-form">
      <input
        type="text"
        id="capture-input"
        class="capture-input"
        value="${esc(ui.captureDraft || '')}"
        placeholder="Capture quest or event..."
        autocomplete="off"
      />
      <div class="capture-actions">
        <button type="button" class="calm-capture-icon" data-action="open-camera-capture" title="Snap whiteboard or notice" aria-label="Snap or upload image">
          ${icon('camera', 16)}
        </button>
        <button type="submit" class="calm-capture-submit" aria-label="Add capture">
          ${icon('plus', 16)}
        </button>
      </div>
    </form>
    ${capturePreviewHtml ? `<div class="capture-preview" id="capture-preview">${capturePreviewHtml}</div>` : `<div class="capture-preview" id="capture-preview"></div>`}
  </section>`;

  // 5. Up Next — ONLY Next 2 Timeline Events + Minimal Circadian Sparkline
  const { blocks: nextBlocks, label: nextLabel } = pickNextTwoBlocks(timeline, nowMin);

  const nextListHtml = nextBlocks.length
    ? `<div class="calm-next-list">
        ${nextBlocks
          .map((b) => {
            const tag = b.kind === 'detour' ? 'DETOUR' : b.anchored ? 'LOCK' : 'FLEX';
            return `<div class="calm-next-row" data-pillar="${esc(b.pillar || 'commitments')}">
              <span class="calm-next-time tabular">${esc(b.startTime)}</span>
              <span class="calm-next-title">${esc(b.title)}</span>
              <span class="calm-next-tag">${tag}</span>
            </div>`;
          })
          .join('')}
      </div>`
    : `<div class="calm-empty-line">Open canvas today. Add an event or start a focus block.</div>`;

  // Full timeline drawer (unlocked only when toggled)
  const timelineItems = [];
  timeline.forEach((blk) => timelineItems.push({ sortMin: blk.startMin, kind: 'block', data: blk }));
  (gapResult.gaps || []).forEach((gap) => timelineItems.push({ sortMin: timeToMinutes(gap.startTime), kind: 'gap', data: gap }));
  timelineItems.sort((a, b) => a.sortMin - b.sortMin);

  const fullTimelineDrawerHtml = ui.openTodayFullTimeline
    ? `<div class="calm-drawer calm-drawer--timeline">
        <div class="calm-drawer-toolbar">
          <span class="mono-label">DIP ${esc(circadian.dipWindow)} · 2ND WIND ${esc(circadian.secondWindWindow)}</span>
          <button type="button" class="calm-link-btn" data-action="open-add-event">${icon('plus', 12)} Event</button>
        </div>
        <div class="timeline-track">
          ${
            timelineItems.length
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
                          <span class="mono-label">${g.isSweetCampusGap ? 'CAMPUS' : 'OPEN'}</span>
                        </div>
                        <div class="gap-suggestions">${questChips}${socialChip}</div>
                      </div>`;
                    }
                    const b = item.data;
                    const kindCls = b.kind === 'detour' ? 'is-detour' : b.anchored ? 'is-anchored' : 'is-flex';
                    const badgeHtml =
                      b.kind === 'detour'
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
              : `<div class="calm-empty-line">No timeline blocks scheduled for today.</div>`
          }
        </div>
      </div>`
    : '';

  const upNextSectionHtml = `<section class="calm-section" aria-label="Up next timeline">
    <div class="calm-section-head">
      <span class="eyebrow">${nextLabel}</span>
      <div class="calm-inline-actions">
        <button type="button" class="calm-link-btn" data-action="open-detour">+ Detour</button>
        <span class="calm-dot-sep" aria-hidden="true">·</span>
        <button type="button" class="calm-link-btn" data-action="toggle-drawer" data-drawer="todayFullTimeline" aria-expanded="${ui.openTodayFullTimeline ? 'true' : 'false'}">
          Full day (${timeline.length}) ${ui.openTodayFullTimeline ? '▴' : '▾'}
        </button>
      </div>
    </div>
    <div class="calm-circadian-strip" title="Circadian energy wave · Peak ${esc(circadian.peakWindow)}">
      ${renderCircadianSparkline(circadian, nowMin)}
      <span class="calm-circadian-label">PEAK ${esc(circadian.peakWindow)}</span>
    </div>
    ${nextListHtml}
    ${fullTimelineDrawerHtml}
  </section>`;

  // 6. Frameless Today's Quests Checklist
  const renderQuestRow = (q) => {
    const pillarInfo = PILLAR_MAP[q.pillar] || PILLAR_MAP.commitments;
    const statusCls = `${q.completed ? ' is-done' : ''}${q.slipped ? ' is-slipped' : ''}`;
    return `<article class="calm-quest-row${statusCls}" data-pillar="${esc(q.pillar)}" data-quest-id="${esc(q.id)}">
      <button type="button" class="quest-check" data-action="toggle-quest" data-quest-id="${esc(q.id)}" aria-label="${q.completed ? 'Mark incomplete' : 'Complete quest'}: ${esc(q.title)}" aria-pressed="${q.completed ? 'true' : 'false'}">
        <span class="quest-check-inner">${q.completed ? icon('check', 13) : ''}</span>
      </button>
      <div class="calm-quest-copy">
        <div class="calm-quest-title">${esc(q.title)}</div>
        <div class="calm-quest-meta">
          <span class="tabular">${formatDuration(q.durationMin)}</span>
          <span>·</span>
          <span>${esc(pillarInfo.shortName)}</span>
          ${q.scheduledStart ? `<span>· ${esc(q.scheduledStart)}</span>` : ''}
          ${q.slipped ? `<span class="calm-micro-tag">SLIPPED</span>` : ''}
        </div>
      </div>
      ${
        !q.completed
          ? `<div class="calm-quest-actions">
              <button type="button" class="calm-row-icon-btn" data-action="focus-quest" data-quest-id="${esc(q.id)}" title="Focus on this quest" aria-label="Focus on ${esc(q.title)}">${icon('focus', 14)}</button>
              <button type="button" class="calm-row-slip-btn" data-action="open-slip" data-quest-id="${esc(q.id)}">Slip</button>
            </div>`
          : ''
      }
    </article>`;
  };

  const pausedDrawerHtml = pausedQuests.length
    ? `<div class="calm-paused-wrap">
        <button type="button" class="calm-whisper-btn calm-whisper-btn--left" data-action="toggle-drawer" data-drawer="todayPaused" aria-expanded="${ui.openTodayPaused ? 'true' : 'false'}">
          <span>${pausedQuests.length} paused by ${esc(readiness.contextMode !== 'normal' ? modeMeta.label : 'Recovery')} (zero penalty)</span>
          <span class="calm-chevron-inline${ui.openTodayPaused ? ' is-open' : ''}">${icon('chevron-down', 12)}</span>
        </button>
        ${
          ui.openTodayPaused
            ? `<div class="calm-paused-list">
                ${pausedQuests
                  .map((q) => {
                    const reason = q.pausedByMode
                      ? CONTEXT_MODE_MAP[q.pausedByMode]?.shortLabel || q.pausedByMode
                      : q.pausedByShield
                        ? 'Shield'
                        : 'Recovery';
                    return `<div class="calm-quest-row is-paused" data-pillar="${esc(q.pillar)}">
                      <span class="calm-paused-dot" aria-hidden="true"></span>
                      <div class="calm-quest-copy">
                        <div class="calm-quest-title">${esc(q.title)}</div>
                        <div class="calm-quest-meta"><span>Paused · ${esc(reason)}</span></div>
                      </div>
                    </div>`;
                  })
                  .join('')}
              </div>`
            : ''
        }
      </div>`
    : '';

  const questsSectionHtml = `<section class="calm-section" aria-label="Today's quests">
    <div class="calm-section-head">
      <span class="eyebrow">QUESTS · ${completedCount}/${totalCount}</span>
      <button type="button" class="calm-link-btn" data-action="open-add-quest">+ Quest</button>
    </div>
    <div class="calm-quest-list">
      ${sortedQuests.length ? sortedQuests.map(renderQuestRow).join('') : `<div class="calm-empty-line">All clear for today. Capture a quest above to add one.</div>`}
    </div>
    ${pausedDrawerHtml}
  </section>`;

  // 7. Quiet Bottom Nightly Shutdown CTA (inside scroll flow, zero floating bar clutter)
  const shutdownDone = Boolean(log?.nightlyShutdownDone);
  const shutdownFooterHtml = `<button type="button" class="calm-footer-cta" data-action="open-shutdown">
    <span class="calm-footer-cta-left">
      ${icon(shutdownDone ? 'check' : 'moon', 15)}
      <span>${shutdownDone ? 'Shutdown Logged · Review & AI Sync' : 'Nightly 5-Min Shutdown & AI Sync'}</span>
    </span>
    ${icon('arrow-right', 14)}
  </button>`;

  return `<div class="calm-stack">
    ${reminderStripHtml}
    ${heroHtml}
    ${modeBannerHtml}
    ${captureBarHtml}
    ${upNextSectionHtml}
    ${questsSectionHtml}
    ${shutdownFooterHtml}
  </div>`;
}

export function renderStickyShutdownCTA() {
  return '';
}

/* --------------------------------------------------------------------------
 * TAB 2: FOCUS (Opal Atmospheric Focus Sanctuary + Collapsed Drawers)
 * -------------------------------------------------------------------------- */

export function renderFocusView({ state, refDate, focus, ui = {} }) {
  const log = ensureDayLog(state, refDate);
  const openQuests = (log.quests || []).filter((q) => !q.completed && !q.pausedByMode && !q.pausedByWellbeing);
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
  const recentSessions = (state.focusSessions || []).slice(0, 8);

  return `<div class="calm-stack">
    <section class="focus-sanctuary calm-focus-sanctuary" aria-label="Opal atmospheric focus sanctuary">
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
          <span>Complete</span>
        </button>
      </div>

      <div class="calm-intercept-strip">
        <span class="calm-intercept-copy">Urge resisted · <strong class="tabular">${focus.interceptsThisSession}</strong> <span class="muted">(${state.focusStats?.totalIntercepts || 0} total)</span></span>
        <button type="button" class="btn-ghost btn-sm" data-action="focus-intercept">${icon('shield-check', 13)} +1</button>
      </div>
    </section>

    <div class="calm-drawer-stack">
      <div class="calm-drawer-card">
        <button type="button" class="calm-drawer-head" data-action="toggle-drawer" data-drawer="focusIos" aria-expanded="${ui.openFocusIos ? 'true' : 'false'}">
          <span>iOS Focus & Opal App Block</span>
          <span class="calm-drawer-meta">
            <span>SHORTCUTS</span>
            <span class="calm-chevron-inline${ui.openFocusIos ? ' is-open' : ''}">${icon('chevron-down', 13)}</span>
          </span>
        </button>
        ${
          ui.openFocusIos
            ? `<div class="calm-drawer-body">
                <p class="calm-helper-copy">Trigger native iOS Deep Focus and Opal app-blocking on iPhone 16 via Apple Shortcuts.</p>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <a class="btn-primary btn-sm" href="${esc(shortcutStartUrl)}" data-action="trigger-shortcut" data-shortcut-name="QuestOS-Focus-Start">
                    ${icon('shortcut', 13)}
                    <span>Launch Focus Shortcut</span>
                  </a>
                  <a class="btn-secondary btn-sm" href="${esc(shortcutEndUrl)}">
                    <span>End Focus</span>
                  </a>
                </div>
              </div>`
            : ''
        }
      </div>

      <div class="calm-drawer-card">
        <button type="button" class="calm-drawer-head" data-action="toggle-drawer" data-drawer="focusHistory" aria-expanded="${ui.openFocusHistory ? 'true' : 'false'}">
          <span>Recent Sessions</span>
          <span class="calm-drawer-meta">
            <span class="tabular">${state.profile?.focusMinutesTotal || 0}m logged</span>
            <span class="calm-chevron-inline${ui.openFocusHistory ? ' is-open' : ''}">${icon('chevron-down', 13)}</span>
          </span>
        </button>
        ${
          ui.openFocusHistory
            ? `<div class="calm-drawer-body">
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
                      : `<div class="calm-empty-line">No focus blocks logged yet. Start a 25m or 50m sanctuary session above.</div>`
                  }
                </div>
              </div>`
            : ''
        }
      </div>
    </div>
  </div>`;
}

/* --------------------------------------------------------------------------
 * TAB 3: JOURNAL (Single Clean Bear Blank Page + Collapsed Drawers)
 * -------------------------------------------------------------------------- */

export function renderJournalView({ state, refDate, ui, dailyPrompt }) {
  const draft = ui.journalDraft || {};
  const selectedLenses = new Set(draft.philosophyLenses || ['stoicism']);
  const lensStats = getPhilosophyLensStats(state);
  const entries = state.journalEntries || [];
  const media = state.inboxMedia || [];

  const syncedEntries = entries.filter((e) => e.syncedToGDocsAt);
  const lastSyncShort = syncedEntries.length
    ? `Synced ${formatShortDate(syncedEntries[0].syncedToGDocsAt.slice(0, 10))}`
    : 'Sync Doc';

  return `<div class="calm-stack">
    <section class="bear-page" aria-label="Bear blank journal page">
      <div class="bear-page-top">
        <span class="eyebrow">${esc(draft.date || refDate)}${draft.id ? ' · EDITING' : ''}</span>
        <div class="calm-inline-actions">
          <button type="button" class="calm-link-btn" data-action="toggle-drawer" data-drawer="journalPrompt" aria-expanded="${ui.openJournalPrompt ? 'true' : 'false'}">
            Prompt ${ui.openJournalPrompt ? '▴' : '▾'}
          </button>
          ${draft.id ? `<span class="calm-dot-sep" aria-hidden="true">·</span><button type="button" class="calm-link-btn" data-action="journal-new">New</button>` : ''}
        </div>
      </div>

      ${
        ui.openJournalPrompt
          ? `<div class="bear-prompt-drawer">
              <p class="prompt-quote">"${esc(dailyPrompt.quote)}"</p>
              <p class="calm-helper-copy">${esc(dailyPrompt.question)}</p>
              <div class="prompt-meta-row">
                <span class="prompt-author">${esc(dailyPrompt.author)}</span>
                <button type="button" class="calm-link-btn" data-action="cycle-prompt">${icon('refresh', 12)} Next</button>
              </div>
            </div>`
          : ''
      }

      <form id="journal-form" class="bear-form">
        <input type="text" id="journal-title" class="bear-title-input" value="${esc(draft.title || '')}" placeholder="Untitled reflection..." aria-label="Journal entry title" />
        <textarea id="journal-body" class="bear-prose" rows="9" placeholder="Write freely. What happened, what mattered, what clarity emerged?" aria-label="Journal entry body">${esc(draft.body || '')}</textarea>

        ${
          ui.openJournalStructure
            ? `<div class="bear-structure-drawer">
                <div class="journal-section">
                  <span class="eyebrow">1–2 MINOR CHANGES</span>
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
                  <label class="eyebrow" for="journal-bothered">DICHOTOMY OF CONTROL</label>
                  <input type="text" id="journal-bothered" class="field-input" value="${esc(draft.whatBotheredMe || '')}" placeholder="What bothered me (optional)..." />
                  <div class="dichotomy-grid" style="margin-top:6px;">
                    <div class="dichotomy-col is-control">
                      <span class="eyebrow">IN MY CONTROL</span>
                      <textarea id="journal-in-control" class="field-textarea" rows="2" placeholder="My choices, boundaries...">${esc(draft.inMyControl || '')}</textarea>
                    </div>
                    <div class="dichotomy-col is-outside">
                      <span class="eyebrow">OUTSIDE MY CONTROL</span>
                      <textarea id="journal-outside-control" class="field-textarea" rows="2" placeholder="Others' urgency, delays...">${esc(draft.outsideMyControl || '')}</textarea>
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
              </div>`
            : ''
        }

        <div class="bear-page-bar">
          <div class="calm-inline-actions">
            <button type="button" class="calm-link-btn" data-action="toggle-drawer" data-drawer="journalStructure" aria-expanded="${ui.openJournalStructure ? 'true' : 'false'}">
              ${ui.openJournalStructure ? 'Hide structure ▴' : '+ Structure ▾'}
            </button>
            <span class="calm-dot-sep" aria-hidden="true">·</span>
            <button type="button" class="calm-link-btn" data-action="sync-gdocs">${esc(ui.gdocsSyncNote ? 'Synced' : lastSyncShort)}</button>
          </div>
          <div class="calm-inline-actions">
            ${draft.id ? `<button type="button" class="btn-danger btn-sm" data-action="journal-delete" data-entry-id="${esc(draft.id)}">Delete</button>` : ''}
            <button type="submit" class="btn-primary btn-sm">${draft.id ? 'Update' : 'Save'}</button>
          </div>
        </div>
        ${ui.gdocsSyncNote ? `<div class="mono-label" style="margin-top:6px;">${esc(ui.gdocsSyncNote)}</div>` : ''}
      </form>
    </section>

    <div class="calm-drawer-stack">
      <div class="calm-drawer-card">
        <button type="button" class="calm-drawer-head" data-action="toggle-drawer" data-drawer="journalArchive" aria-expanded="${ui.openJournalArchive ? 'true' : 'false'}">
          <span>Entries</span>
          <span class="calm-drawer-meta">
            <span class="tabular">${entries.length}</span>
            <span class="calm-chevron-inline${ui.openJournalArchive ? ' is-open' : ''}">${icon('chevron-down', 13)}</span>
          </span>
        </button>
        ${
          ui.openJournalArchive
            ? `<div class="calm-drawer-body">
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
                      : `<div class="calm-empty-line">Your saved reflections will appear here.</div>`
                  }
                </div>
              </div>`
            : ''
        }
      </div>

      <div class="calm-drawer-card">
        <button type="button" class="calm-drawer-head" data-action="toggle-drawer" data-drawer="journalAffinity" aria-expanded="${ui.openJournalAffinity ? 'true' : 'false'}">
          <span>Philosophy Lens Affinity</span>
          <span class="calm-drawer-meta">
            <span>${esc(lensStats.topLens ? lensStats.topLens.shortName : 'Exploring')}</span>
            <span class="calm-chevron-inline${ui.openJournalAffinity ? ' is-open' : ''}">${icon('chevron-down', 13)}</span>
          </span>
        </button>
        ${
          ui.openJournalAffinity
            ? `<div class="calm-drawer-body">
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
              </div>`
            : ''
        }
      </div>

      <div class="calm-drawer-card">
        <button type="button" class="calm-drawer-head" data-action="toggle-drawer" data-drawer="journalMedia" aria-expanded="${ui.openJournalMedia ? 'true' : 'false'}">
          <span>Agentic Image Inbox</span>
          <span class="calm-drawer-meta">
            <span class="tabular">${media.length}</span>
            <span class="calm-chevron-inline${ui.openJournalMedia ? ' is-open' : ''}">${icon('chevron-down', 13)}</span>
          </span>
        </button>
        ${
          ui.openJournalMedia
            ? `<div class="calm-drawer-body">
                <div style="display:flex;justify-content:flex-end;">
                  <button type="button" class="btn-secondary btn-sm" data-action="open-camera-capture">${icon('camera', 13)} Snap Photo</button>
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
                    : `<div class="calm-empty-line">Snap a timetable notice or whiteboard to drop it into your agent inbox.</div>`
                }
              </div>`
            : ''
        }
      </div>
    </div>
  </div>`;
}

/* --------------------------------------------------------------------------
 * TAB 4: ARCS (Vestaboard Sunsets + OLED Heatmap + 4 Collapsed Drawers)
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
  const openDrawers = ui.openArcsDrawers || {};

  // Mini 6-segment horizontal color bar preview for collapsed 6-Pillar drawer
  const totalPillarXP = Math.max(1, (balance.scores || []).reduce((acc, p) => acc + (Number(p.xp) || 0), 0));
  const miniPillarBar = `<span class="calm-pillar-mini-bar" aria-hidden="true">${(balance.scores || [])
    .map((p) => {
      const flexGrow = Math.max(4, Math.round(((Number(p.xp) || 0) / totalPillarXP) * 100));
      return `<span class="calm-pillar-mini-seg" data-pillar="${esc(p.id)}" style="flex:${flexGrow}"></span>`;
    })
    .join('')}</span>`;

  return `<div class="calm-stack">
    <section class="vestaboard" aria-label="Vestaboard mechanical sunset departure board">
      <div class="vestaboard-head">
        <span class="eyebrow">HARD SUNSETS</span>
        <span class="mono-label">${esc(activeArc ? activeArc.title : 'SEM 4 ARC')}</span>
      </div>
      <div class="flap-list">
        ${sunsets.map(renderVestaboardRow).join('')}
      </div>
    </section>

    <section class="calm-infographic-card" aria-label="90-day resilient momentum heatmap">
      <div class="calm-momentum-top">
        <div class="calm-momentum-score-wrap">
          <span class="calm-momentum-num">${momentum.score}</span>
          <span class="eyebrow">MOMENTUM</span>
        </div>
        <div class="calm-momentum-meta">
          <span class="eyebrow">${esc(momentum.trend.toUpperCase())}</span>
          <span class="mono-label tabular">${momentum.activeDays14d}/14 ACTIVE · ${heatmap.activeDays}/90D</span>
        </div>
      </div>
      <div class="calm-hairline calm-hairline--full">
        <span class="calm-hairline-fill is-green" style="width:${clamp(momentum.score, 0, 100)}%"></span>
      </div>
      <div class="oled-heatmap" style="margin-top:12px;">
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

    <div class="calm-drawer-stack">
      <div class="calm-drawer-card">
        <button type="button" class="calm-drawer-head" data-action="toggle-drawer" data-drawer="arcs:pillars" aria-expanded="${openDrawers.pillars ? 'true' : 'false'}">
          <span>6-Pillar Balance</span>
          <span class="calm-drawer-meta">
            ${miniPillarBar}
            <span class="tabular">LV.${state.profile?.level || 1}</span>
            <span class="calm-chevron-inline${openDrawers.pillars ? ' is-open' : ''}">${icon('chevron-down', 13)}</span>
          </span>
        </button>
        ${
          openDrawers.pillars
            ? `<div class="calm-drawer-body">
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
              </div>`
            : ''
        }
      </div>

      <div class="calm-drawer-card">
        <button type="button" class="calm-drawer-head" data-action="toggle-drawer" data-drawer="arcs:milestones" aria-expanded="${openDrawers.milestones ? 'true' : 'false'}">
          <span>Weekly Milestones</span>
          <span class="calm-drawer-meta">
            <span class="tabular">${milestones.length} active</span>
            <span class="calm-chevron-inline${openDrawers.milestones ? ' is-open' : ''}">${icon('chevron-down', 13)}</span>
          </span>
        </button>
        ${
          openDrawers.milestones
            ? `<div class="calm-drawer-body">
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
              </div>`
            : ''
        }
      </div>

      <div class="calm-drawer-card">
        <button type="button" class="calm-drawer-head" data-action="toggle-drawer" data-drawer="arcs:audit" aria-expanded="${openDrawers.audit ? 'true' : 'false'}">
          <span>Arc Audit & Guardrails</span>
          <span class="calm-drawer-meta">
            <span class="${review.scopeCreepAlert ? 'calm-text-amber' : 'calm-text-green'}">${review.scopeCreepAlert ? 'ALERT' : 'INTACT'}</span>
            <span class="calm-chevron-inline${openDrawers.audit ? ' is-open' : ''}">${icon('chevron-down', 13)}</span>
          </span>
        </button>
        ${
          openDrawers.audit
            ? `<div class="calm-drawer-body">
                <div style="display:flex;justify-content:flex-end;">
                  <div class="segmented-control segmented-control--auto segmented-control--compact" role="group" aria-label="Review period">
                    <button type="button" class="seg-btn${reviewPeriod === 'weekly' ? ' is-active' : ''}" data-action="set-review-period" data-period="weekly" aria-pressed="${reviewPeriod === 'weekly' ? 'true' : 'false'}">Weekly</button>
                    <button type="button" class="seg-btn${reviewPeriod === 'daily' ? ' is-active' : ''}" data-action="set-review-period" data-period="daily" aria-pressed="${reviewPeriod === 'daily' ? 'true' : 'false'}">Daily</button>
                  </div>
                </div>

                <div class="guardrail-banner ${review.scopeCreepAlert ? 'is-warn' : 'is-clear'}">
                  ${icon(review.scopeCreepAlert ? 'sos' : 'shield-check', 16)}
                  <div>
                    <div class="eyebrow">${review.scopeCreepAlert ? 'SCOPE-CREEP ALERT' : 'GUARDRAILS INTACT'}</div>
                    <div style="font-size:var(--text-xs);color:var(--ink-secondary);margin-top:2px;">
                      ${esc(review.recommendations?.[0] || 'Portfolio within sustainable weekly boundaries.')}
                    </div>
                  </div>
                </div>

                <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;">
                  <div class="focus-log-item" style="flex-direction:column;align-items:flex-start;">
                    <span class="eyebrow">DONE</span>
                    <span class="tabular" style="font-family:var(--font-display);font-size:1.05rem;">${review.completionPct}%</span>
                  </div>
                  <div class="focus-log-item" style="flex-direction:column;align-items:flex-start;">
                    <span class="eyebrow">FOCUS</span>
                    <span class="tabular" style="font-family:var(--font-display);font-size:1.05rem;">${review.focusMinutesWindow}m</span>
                  </div>
                  <div class="focus-log-item" style="flex-direction:column;align-items:flex-start;">
                    <span class="eyebrow">OVERLOAD</span>
                    <span class="tabular" style="font-family:var(--font-display);font-size:1.05rem;">${review.overloadDays}d</span>
                  </div>
                </div>

                <div class="col-stack" style="gap:6px;">
                  ${GUARDRAIL_PORTFOLIO.map(
                    (g) => `<div style="font-size:var(--text-xs);color:var(--ink-secondary);border-left:2px solid ${esc(g.color)};padding-left:10px;">
                      <strong style="color:var(--ink);">${esc(g.group)}:</strong> ${esc(g.items.join(' · '))}
                    </div>`
                  ).join('')}
                </div>
              </div>`
            : ''
        }
      </div>

      <div class="calm-drawer-card">
        <button type="button" class="calm-drawer-head" data-action="toggle-drawer" data-drawer="arcs:ics" aria-expanded="${openDrawers.ics ? 'true' : 'false'}">
          <span>Import .ics Timetable</span>
          <span class="calm-drawer-meta">
            <span>.ICS</span>
            <span class="calm-chevron-inline${openDrawers.ics ? ' is-open' : ''}">${icon('chevron-down', 13)}</span>
          </span>
        </button>
        ${
          openDrawers.ics
            ? `<div class="calm-drawer-body">
                <div class="ics-dropzone" id="ics-dropzone" data-action="trigger-ics-pick" tabindex="0" role="button">
                  ${icon('upload', 20)}
                  <div style="font-weight:500;color:var(--ink);">Drop a .ics syllabus or IITD timetable file here</div>
                  <div style="font-size:var(--text-xs);color:var(--muted);">Or tap to browse — parses anchored events with automatic 2-day reminders.</div>
                </div>
              </div>`
            : ''
        }
      </div>
    </div>
  </div>`;
}

/* --------------------------------------------------------------------------
 * TAB 5: SYSTEM (Quiet 4-Row Menu Accordion)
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
  const openSec = ui.systemSection || null;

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
      ? 'SYNCED'
      : cloudStatus === 'syncing'
        ? 'SYNCING'
        : cloudStatus === 'offline'
          ? 'OFFLINE'
          : cloudStatus === 'error'
            ? 'ERROR'
            : 'LOCAL';

  let qrCardHtml = '';
  if (ui.showPairQR && cloudConfigured) {
    try {
      const baseUrl =
        typeof window !== 'undefined' && window.location && window.location.href
          ? window.location.href.split('?')[0].split('#')[0]
          : 'https://mohnishbansaliitd-projects.github.io/quest-os/';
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
      qrCardHtml = `<div class="calm-empty-line">${esc(err?.message || 'Could not generate pairing QR.')}</div>`;
    }
  }

  const soundMuted = Boolean(state.profile?.soundMuted);
  const currentTheme = state.profile?.theme === 'light' ? 'Light' : 'Dark';

  return `<div class="calm-stack">
    <header class="calm-page-head">
      <span class="eyebrow">SYSTEM</span>
      <p class="calm-page-sub">QuestOS v3 · Calm Unlock</p>
    </header>

    <div class="calm-menu" role="list">
      <!-- Row 1: Cloud Sync & Pairing -->
      <section class="calm-menu-item${openSec === 'sync' ? ' is-open' : ''}" id="cloud-sync-section" role="listitem">
        <button type="button" class="calm-menu-row" data-action="toggle-system-section" data-section="sync" aria-expanded="${openSec === 'sync' ? 'true' : 'false'}">
          <span class="calm-menu-copy">
            <span class="calm-menu-title">Cloud Sync & Pairing</span>
            <span class="calm-menu-sub">Private GitHub repo · Mac, iPad, iPhone</span>
          </span>
          <span class="calm-drawer-meta">
            <span class="calm-status-inline"><span class="sync-status-dot ${dotCls}"></span><span>${statusText}</span></span>
            <span class="calm-chevron-inline${openSec === 'sync' ? ' is-open' : ''}">${icon('chevron-down', 14)}</span>
          </span>
        </button>
        ${
          openSec === 'sync'
            ? `<div class="calm-menu-body">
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
                <p class="calm-helper-copy">
                  Repo-scoped Fine-Grained Token (Contents: Read & Write on <code>quest-os-data</code>):
                  <a class="pat-help-link" href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">Create token</a>.
                  Stored locally in <code>quest_os_sync_cfg_v1</code> only.
                </p>
                ${
                  cloud?.lastSyncAt || cloud?.message
                    ? `<div class="mono-label">${esc(cloud.message || `LAST SYNCED ${cloud.lastSyncAt.slice(0, 19).replace('T', ' ')} UTC`)}</div>`
                    : ''
                }
                <div class="sync-actions-row">
                  <button type="button" class="btn-primary btn-sm" data-action="cloud-save-sync">${icon('cloud', 14)} Save & Sync</button>
                  <button type="button" class="btn-secondary btn-sm" data-action="cloud-toggle-qr">${icon('smartphone', 14)} ${ui.showPairQR ? 'Hide QR' : 'Pair QR'}</button>
                  ${cloudConfigured ? `<button type="button" class="btn-danger btn-sm" data-action="cloud-disconnect">Disconnect</button>` : ''}
                </div>
                ${qrCardHtml}
              </div>`
            : ''
        }
      </section>

      <!-- Row 2: Timetable & Events -->
      <section class="calm-menu-item${openSec === 'timetable' ? ' is-open' : ''}" role="listitem">
        <button type="button" class="calm-menu-row" data-action="toggle-system-section" data-section="timetable" aria-expanded="${openSec === 'timetable' ? 'true' : 'false'}">
          <span class="calm-menu-copy">
            <span class="calm-menu-title">Timetable & Events</span>
            <span class="calm-menu-sub">Week ${parity} · Shift ${shiftLabel} · ${events.length} anchored</span>
          </span>
          <span class="calm-drawer-meta">
            <span class="calm-chevron-inline${openSec === 'timetable' ? ' is-open' : ''}">${icon('chevron-down', 14)}</span>
          </span>
        </button>
        ${
          openSec === 'timetable'
            ? `<div class="calm-menu-body">
                <div class="timetable-toolbar">
                  <div class="segmented-control segmented-control--auto segmented-control--compact" role="group" aria-label="Week parity">
                    <button type="button" class="seg-btn${parity === 'A' ? ' is-active' : ''}" data-action="set-parity" data-parity="A" aria-pressed="${parity === 'A' ? 'true' : 'false'}">Week A</button>
                    <button type="button" class="seg-btn${parity === 'B' ? ' is-active' : ''}" data-action="set-parity" data-parity="B" aria-pressed="${parity === 'B' ? 'true' : 'false'}">Week B</button>
                  </div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <button type="button" class="btn-secondary btn-sm" data-action="shift-clock" data-delta="-60">-1h</button>
                    <button type="button" class="btn-secondary btn-sm" data-action="shift-clock" data-delta="60">+1h</button>
                    <button type="button" class="btn-secondary btn-sm" data-action="open-add-slot">${icon('plus', 13)} Slot</button>
                    <button type="button" class="btn-primary btn-sm" data-action="open-add-event">${icon('calendar', 13)} Event</button>
                  </div>
                </div>

                <div class="day-tabs" role="tablist" aria-label="Days of week">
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
                      : `<div class="calm-empty-line">No template blocks on ${esc(DAY_LABELS[dayKey])}.</div>`
                  }
                </div>

                <div class="divider-hairline"></div>
                <span class="eyebrow">SCHEDULED EVENTS (${events.length})</span>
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
                      : `<div class="calm-empty-line">No upcoming anchored events.</div>`
                  }
                </div>
              </div>`
            : ''
        }
      </section>

      <!-- Row 3: Antigravity & MCP Bridge -->
      <section class="calm-menu-item${openSec === 'bridge' ? ' is-open' : ''}" role="listitem">
        <button type="button" class="calm-menu-row" data-action="toggle-system-section" data-section="bridge" aria-expanded="${openSec === 'bridge' ? 'true' : 'false'}">
          <span class="calm-menu-copy">
            <span class="calm-menu-title">Antigravity & MCP Bridge</span>
            <span class="calm-menu-sub">19-tool MCP · Context & Patch sync</span>
          </span>
          <span class="calm-drawer-meta">
            <span class="calm-status-inline"><span class="status-dot ${bridge.online ? 'is-live' : 'is-offline'}"></span><span>${bridge.online ? 'LIVE' : 'LOCAL'}</span></span>
            <span class="calm-chevron-inline${openSec === 'bridge' ? ' is-open' : ''}">${icon('chevron-down', 14)}</span>
          </span>
        </button>
        ${
          openSec === 'bridge'
            ? `<div class="calm-menu-body">
                <div class="field-group">
                  <label class="eyebrow" for="bridge-url-input">LOCAL BRIDGE URL</label>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <input type="url" id="bridge-url-input" class="field-input" style="flex:1;min-width:160px;" value="${esc(bridge.serverUrl || '')}" placeholder="http://127.0.0.1:8765" />
                    <button type="button" class="btn-secondary btn-sm" data-action="bridge-sync">${icon('refresh', 13)} Sync</button>
                  </div>
                </div>

                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="btn-secondary btn-sm" data-action="copy-context">${icon('copy', 13)} Copy Context</button>
                  <button type="button" class="btn-primary btn-sm" data-action="copy-nightly-prompt">${icon('terminal', 13)} Nightly Prompt</button>
                </div>

                <details class="calm-sub-details">
                  <summary>Preview antigravity_context.md</summary>
                  <pre class="code-block" style="margin-top:8px;">${esc(contextMd)}</pre>
                </details>

                <div class="field-group">
                  <label class="eyebrow" for="patch-input">QUESTOS_PATCH_V2 IMPORTER</label>
                  <textarea id="patch-input" class="field-textarea" rows="3" placeholder='Paste questos_patch_v2 JSON...'>${esc(ui.patchDraft || '')}</textarea>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <button type="button" class="btn-primary btn-sm" data-action="apply-patch">${icon('check', 13)} Apply Patch</button>
                    <button type="button" class="btn-secondary btn-sm" data-action="rollback-patch">${icon('undo', 13)} Undo</button>
                  </div>
                </div>

                <details class="calm-sub-details">
                  <summary>MCP Tool Catalog (${MCP_TOOL_CATALOG.length} core listed)</summary>
                  <div class="mcp-tool-list" style="margin-top:8px;">
                    ${MCP_TOOL_CATALOG.map(
                      (t) => `<div class="mcp-tool-row">
                        <span class="mcp-tool-name">${esc(t.name)}</span>
                        <span style="color:var(--muted);text-align:right;">${esc(t.desc)}</span>
                      </div>`
                    ).join('')}
                  </div>
                </details>
              </div>`
            : ''
        }
      </section>

      <!-- Row 4: iOS Kit, Preferences & Vault -->
      <section class="calm-menu-item${openSec === 'kit' ? ' is-open' : ''}" role="listitem">
        <button type="button" class="calm-menu-row" data-action="toggle-system-section" data-section="kit" aria-expanded="${openSec === 'kit' ? 'true' : 'false'}">
          <span class="calm-menu-copy">
            <span class="calm-menu-title">iOS Kit, Preferences & Vault</span>
            <span class="calm-menu-sub">Shortcuts, Scriptable, Sound, Backup</span>
          </span>
          <span class="calm-drawer-meta">
            <span class="calm-chevron-inline${openSec === 'kit' ? ' is-open' : ''}">${icon('chevron-down', 14)}</span>
          </span>
        </button>
        ${
          openSec === 'kit'
            ? `<div class="calm-menu-body">
                <div class="calm-pref-row">
                  <span>Sound Chimes</span>
                  <button type="button" class="btn-secondary btn-sm" data-action="toggle-sound">
                    ${icon(soundMuted ? 'volume-off' : 'volume', 13)}
                    <span>${soundMuted ? 'Muted' : 'On'}</span>
                  </button>
                </div>
                <div class="calm-pref-row">
                  <span>Appearance</span>
                  <button type="button" class="btn-secondary btn-sm" data-action="toggle-theme">
                    ${icon(currentTheme === 'Dark' ? 'moon' : 'sun', 13)}
                    <span>${currentTheme}</span>
                  </button>
                </div>

                <div class="divider-hairline"></div>
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                  <span class="eyebrow">IOS COMPANION KIT</span>
                  <button type="button" class="btn-primary btn-sm" data-action="copy-scriptable-widget">${icon('smartphone', 13)} Copy Widget</button>
                </div>
                <div class="ios-kit-grid">
                  ${IOS_SHORTCUTS_LIST.map(
                    (sc) => `<div class="shortcut-card">
                      <div style="font-weight:500;font-size:var(--text-sm);">${esc(sc.label)}</div>
                      <div class="mono-label">${esc(sc.name)}</div>
                      <div style="display:flex;gap:6px;margin-top:auto;flex-wrap:wrap;">
                        <a class="btn-secondary btn-sm" href="${esc(sc.url)}">${icon('shortcut', 12)} Run</a>
                        <button type="button" class="btn-ghost btn-sm" data-action="copy-text" data-copy="${esc(sc.url)}">${icon('copy', 12)} Link</button>
                      </div>
                    </div>`
                  ).join('')}
                </div>

                <div class="divider-hairline"></div>
                <span class="eyebrow">LOCAL DATA VAULT</span>
                <div class="data-actions-row">
                  <button type="button" class="btn-secondary btn-sm" data-action="export-json">${icon('download', 14)} Export JSON</button>
                  <button type="button" class="btn-secondary btn-sm" data-action="trigger-json-import">${icon('upload', 14)} Import JSON</button>
                  <button type="button" class="btn-danger btn-sm" data-action="reset-demo">${icon('rotate', 14)} Reset Seed</button>
                </div>
              </div>`
            : ''
        }
      </section>
    </div>
  </div>`;
}

/* --------------------------------------------------------------------------
 * CONTEXT MODE BOTTOM SHEET (Clear Live Impact Preview)
 * -------------------------------------------------------------------------- */

export function renderContextModeSheet(state, refDate) {
  const activeModeId = CONTEXT_MODE_MAP[state.profile?.contextMode] ? state.profile.contextMode : 'normal';
  const activeMode = CONTEXT_MODE_MAP[activeModeId];
  const shortcutUrl = buildShortcutUrl('QuestOS-Context-Switch', activeMode.label);

  const cards = CONTEXT_MODES.map((mode) => {
    const preview = setContextMode(state, mode.id, refDate);
    const previewQuests = preview.state.dailyLogs?.[refDate]?.quests || [];
    const pausedCount = previewQuests.filter((q) => q.pausedByMode || q.pausedByWellbeing).length;
    const isActive = mode.id === activeModeId;
    const metaParts = [
      `Cap ${preview.readiness.mainCap} main`,
      `${pausedCount} paused today`,
      preview.readiness.vitalityXpMultiplier > 1 ? '1.5x Vitality XP' : null,
    ].filter(Boolean);

    return `<button type="button" class="mode-option-card${isActive ? ' is-active' : ''}" data-action="select-context-mode" data-mode="${esc(mode.id)}" aria-pressed="${isActive ? 'true' : 'false'}">
      <div class="mode-option-top">
        <span class="mode-option-name">
          <span class="calm-mode-dot" data-mode="${esc(mode.id)}"></span>
          <span>${esc(mode.label)}</span>
        </span>
        ${isActive ? `<span class="badge badge--neutral">ACTIVE</span>` : ''}
      </div>
      <div class="mode-option-impact">${esc(metaParts.join(' · '))}</div>
      <div class="mode-option-desc">${esc(mode.description)}</div>
    </button>`;
  }).join('');

  return {
    title: 'CONTEXT MODE',
    body: `<div class="mode-sheet-list">${cards}</div>`,
    footer: `<a class="btn-secondary btn-sm" href="${esc(shortcutUrl)}">${icon('shortcut', 13)} Sync iOS Focus</a>
      <button type="button" class="btn-ghost btn-sm" data-action="close-sheet">Close</button>`,
  };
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
