/**
 * QuestOS v4 — Pure View & Component Renderers ("Living Sanctuary")
 * Visual Identity: Living Sanctuary (Alto's Odyssey × Ghibli Dusk × Opal × Are.na × Liquid Glass)
 * Palette: Golden-Hour Amber (#E8B45F / #8A4E12), Oxblood Rose-Crimson (#E27B74 / #7E1D22),
 *          Warm Ivory / Obsidian Charcoal (#E8E3D5 / #1D1E22)
 * Strict Anti-Slop Rules:
 *   - ZERO raw emojis
 *   - ZERO Silkscreen / Departure Mono
 *   - ZERO native <select> on Focus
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
  GITA_WISDOM_BUBBLES,
  GUARDRAIL_PORTFOLIO,
  PHILOSOPHY_LENSES,
  PHILOSOPHY_LENS_MAP,
  PILLARS,
  PILLAR_MAP,
  QUEST_PRIORITIES,
  SANCTUARY_WORLDS,
  SANCTUARY_ZONES,
  STATE_WORDS,
  STOIC_CIRCUIT_BREAKER,
  STOIC_DECK_CARDS,
  TIME_SLOTS,
  buildShortcutUrl,
  compileAntigravityContextMarkdown,
  computeArcReview,
  computeCircadianCurve,
  computeFarmhouseStatus,
  computeHeatmapData,
  computeMomentumScore,
  computePillarBalance,
  computePriorityRings,
  computeReadiness,
  computeSanctuaryProgress,
  computeSunsetCountdowns,
  ensureDayLog,
  formatShortDate,
  getActiveReminders,
  getPhilosophyLensStats,
  getTimelineForDate,
  getVacationFreeBlocks,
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

function formatShortMonthDay(iso) {
  if (!iso || typeof iso !== 'string') return '';
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[clamp(parts[1] - 1, 0, 11)]} ${parts[2]}`;
}

function formatFlapDate(iso) {
  if (!iso || typeof iso !== 'string') return '';
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso.toUpperCase();
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  return `${months[clamp(parts[1] - 1, 0, 11)]} ${String(parts[2]).padStart(2, '0')}`;
}

function pillarIconName(pillar) {
  switch (pillar) {
    case 'academics':
      return 'graph';
    case 'commitments':
      return 'briefcase';
    case 'vitality':
      return 'dumbbell';
    case 'philosophy':
      return 'book';
    case 'ai_fluency':
      return 'zap';
    case 'joy_social':
      return 'tree';
    default:
      return 'graph';
  }
}

function normalizePriority(q) {
  const p = String(q?.priority || '').toLowerCase();
  if (QUEST_PRIORITIES.includes(p)) return p;
  if (q?.pillar === 'academics' || q?.tier === 'main') return 'p1';
  if (q?.pillar === 'commitments') return 'p2';
  return 'p3';
}

function priorityRank(p) {
  return p === 'p1' ? 0 : p === 'p2' ? 1 : 2;
}

function sortQuestsByPriority(quests) {
  return [...(quests || [])].sort((a, b) => {
    if (Boolean(a.completed) !== Boolean(b.completed)) return a.completed ? 1 : -1;
    const ra = priorityRank(normalizePriority(a));
    const rb = priorityRank(normalizePriority(b));
    if (ra !== rb) return ra - rb;
    return 0;
  });
}

function priorityToneClass(priority) {
  if (priority === 'p1') return 'is-p1';
  if (priority === 'p2') return 'is-p2';
  return 'is-p3';
}

/* --------------------------------------------------------------------------
 * Shared Micro-Components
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

function getActiveWorldMeta(state, refDate, tabFallback = 'seeded_clearing') {
  const progress = computeSanctuaryProgress(state, refDate);
  const chosenId = state.profile?.sanctuaryWorld || tabFallback;
  const world = SANCTUARY_WORLDS.find((w) => w.id === chosenId) || progress.activeWorld || SANCTUARY_WORLDS[0];
  return { world, progress };
}

/* --------------------------------------------------------------------------
 * TAB 1: TODAY (Hero + 3-Card Swipeable Floating Glass Carousel)
 * -------------------------------------------------------------------------- */

export function renderTodayView({ state, refDate, ui }) {
  const log = ensureDayLog(state, refDate);
  const readiness = computeReadiness(state, refDate);
  const reminders = getActiveReminders(state, refDate);
  const timeline = getTimelineForDate(state, refDate);
  const gapResult = matchCampusGaps(state, refDate);
  const circadian = computeCircadianCurve(state, refDate);
  const vacation = getVacationFreeBlocks(state, refDate);
  const { world, progress } = getActiveWorldMeta(state, refDate, 'seeded_clearing');
  const modeMeta = CONTEXT_MODE_MAP[readiness.contextMode] || CONTEXT_MODE_MAP.normal;
  const pulse = log.pulse || {};

  const quests = log.quests || [];
  const activeQuests = quests.filter((q) => !q.pausedByWellbeing && !q.pausedByShield && !q.pausedByMode);
  const pausedQuests = quests.filter((q) => q.pausedByWellbeing || q.pausedByShield || q.pausedByMode);
  const sortedQuests = sortQuestsByPriority(activeQuests);
  const openQuests = sortedQuests.filter((q) => !q.completed);

  const slideIdx = clamp(Number(ui.todaySlide) || 0, 0, 2);

  // Determine the active quest for Card 3 (Objectives)
  const activeObjQuest =
    activeQuests.find((q) => q.id === ui.activeObjectiveQuestId) ||
    openQuests.find((q) => (q.objectives || []).length > 0) ||
    openQuests[0] ||
    sortedQuests[0] ||
    null;

  // 1. Dismissible Advance Reminders Strip (only when active)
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

  // 2. Hero Telemetry (Zero Quick Capture, Zero Circadian Wave)
  const stateLabel = STATE_WORDS.find((s) => s.id === pulse.stateWord)?.label || 'Sharp';
  const italicWord = vacation.isVacation
    ? 'Solstice'
    : readiness.contextMode !== 'normal'
      ? modeMeta.shortLabel
      : readiness.tier === 'red'
        ? 'Rest'
        : readiness.tier === 'amber'
          ? 'Steady'
          : 'Clarity';
  const vacationCopy = vacation.isVacation
    ? `No classes until ${formatShortMonthDay(vacation.vacationUntil)}`
    : `${modeMeta.label} · ${activeQuests.filter((q) => q.completed).length}/${activeQuests.length} done`;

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

  const checkinDrawerHtml = ui.openTodayCheckin
    ? `<div class="v4-glass-drawer">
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
                      <button type="button" class="btn-secondary btn-sm" data-action="deck-save">Save</button>
                      <button type="button" class="btn-ghost btn-sm" data-action="deck-next">Next</button>
                    </div>
                  </div>
                </div>`
              : ''
          }
        </div>
      </div>`
    : '';

  const heroHtml = `<section class="v4-hero" aria-label="Readiness telemetry">
    <div class="v4-hero-title-row">
      <h1 class="v4-hero-display tabular">${esc(stateLabel)} · ${readiness.capacityPct}%</h1>
      <span class="v4-hero-serif">${esc(italicWord)}</span>
    </div>
    <div class="v4-hero-meta-row">
      <span class="v4-peak-pill tabular">
        <span class="v4-dot-amber" aria-hidden="true"></span>
        <span>Peak ${esc(circadian.peakWindow)}</span>
      </span>
      <span class="v4-hero-context">${esc(vacationCopy)}</span>
    </div>
    <div class="v4-hero-whisper-row">
      <button type="button" class="v4-whisper-pill" data-action="toggle-drawer" data-drawer="todayCheckin" aria-expanded="${ui.openTodayCheckin ? 'true' : 'false'}">
        <span class="v4-dot-highlight" aria-hidden="true"></span>
        <span>${esc(world.title)} · ${progress.tendedToday} tended today</span>
        <span class="calm-chevron-inline${ui.openTodayCheckin ? ' is-open' : ''}">${icon('chevron-down', 11)}</span>
      </button>
    </div>
    ${checkinDrawerHtml}
  </section>`;

  const modeBannerHtml =
    readiness.contextMode !== 'normal'
      ? `<section class="calm-mode-banner v4-glass-surface" data-mode="${esc(readiness.contextMode)}" aria-label="Active context mode">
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

  // 3. Card 1 — Up Next (Vacation Free Block Spotlight + 2 Anchors)
  const primaryFree = (vacation.freeBlocks || [])[0] || null;
  const topP1Quest = openQuests.find((q) => normalizePriority(q) === 'p1') || openQuests[0] || null;
  const nonSleepAnchors = (vacation.anchors || []).filter((a) => a.kind !== 'sleep' && a.kind !== 'life');
  const anchorPool = nonSleepAnchors.length ? nonSleepAnchors : (vacation.anchors || []).filter((a) => a.kind !== 'sleep');
  const displayAnchors = anchorPool.slice(0, 2);

  const freeBlockSpotlightHtml = primaryFree
    ? `<button type="button" class="v4-free-block" data-action="open-free-block-slot" data-start="${esc(primaryFree.startTime)}" data-end="${esc(primaryFree.endTime)}" data-dur="${primaryFree.durationMin}">
        <div class="v4-free-block-copy">
          <span class="v4-eyebrow-amber tabular">${esc(primaryFree.startTime)} – ${esc(primaryFree.endTime)} · OPEN</span>
          <p class="v4-free-block-title tabular">Free Block · ${formatDuration(primaryFree.durationMin)}</p>
          <p class="v4-free-block-sub">${topP1Quest ? `Tap to slot ${esc(topP1Quest.title)}` : 'Tap to slot a focused block'}</p>
        </div>
        <span class="v4-amber-chip">+ Slot</span>
      </button>`
    : `<button type="button" class="v4-free-block" data-action="open-add-event">
        <div class="v4-free-block-copy">
          <span class="v4-eyebrow-amber">SCHEDULE</span>
          <p class="v4-free-block-title">Open Canvas Today</p>
          <p class="v4-free-block-sub">Tap to anchor a deep block or event</p>
        </div>
        <span class="v4-amber-chip">+ Event</span>
      </button>`;

  const cardUpNextHtml = `<article class="v4-carousel-card${slideIdx === 0 ? ' is-current' : ' is-peek'}" data-card="0" aria-label="Up Next">
    <div class="v4-card-head">
      <div>
        <span class="v4-eyebrow-amber">${vacation.isVacation ? 'VACATION WINDOW' : 'TODAY SCHEDULE'}</span>
        <h2 class="v4-card-title">Up Next</h2>
      </div>
      <span class="v4-meta-pill">${vacation.isVacation ? `${esc(formatShortMonthDay(vacation.vacationUntil))} · Resume` : `${timeline.length} blocks`}</span>
    </div>

    ${freeBlockSpotlightHtml}

    <div class="v4-anchor-list">
      ${
        displayAnchors.length
          ? displayAnchors
              .map((a) => {
                const pTone = a.pillar === 'vitality' ? 'is-ivory' : a.pillar === 'commitments' ? 'is-crimson' : 'is-amber';
                const tag = a.kind === 'detour' ? 'Detour' : a.pillar === 'vitality' ? 'Gym' : a.anchored ? 'Anchor' : 'Flex';
                return `<div class="v4-anchor-row">
                  <div class="v4-anchor-left">
                    <span class="v4-anchor-time tabular">${esc(a.startTime)}</span>
                    <div class="v4-anchor-copy">
                      <p class="v4-anchor-title">${esc(a.title)}</p>
                      <p class="v4-anchor-sub">${esc(PILLAR_MAP[a.pillar]?.shortName || 'Block')} · ${formatDuration(a.durationMin)}</p>
                    </div>
                  </div>
                  <span class="v4-anchor-tag ${pTone}">${tag}</span>
                </div>`;
              })
              .join('')
          : `<p class="v4-muted-line">No anchored classes today. Guard your deep work window.</p>`
      }
    </div>

    <div class="v4-card-foot-row">
      <button type="button" class="v4-ghost-link" data-action="open-detour">${icon('detour', 12)} <span>+ Detour</span></button>
      <button type="button" class="v4-ghost-link" data-action="toggle-drawer" data-drawer="todayFullTimeline" aria-expanded="${ui.openTodayFullTimeline ? 'true' : 'false'}">
        <span>Full Day (${timeline.length})</span>
        <span class="calm-chevron-inline${ui.openTodayFullTimeline ? ' is-open' : ''}">${icon('chevron-down', 12)}</span>
      </button>
    </div>
  </article>`;

  // 4. Card 2 — Priority-Ordered Quests (P1 -> P2 -> P3)
  const renderQuestCardRow = (q) => {
    const p = normalizePriority(q);
    const pTone = priorityToneClass(p);
    const pLabel = p.toUpperCase();
    const objList = q.objectives || [];
    const objDone = objList.filter((o) => o.done).length;
    const subParts = [
      formatDuration(q.durationMin),
      objList.length ? `${objDone}/${objList.length} obj` : (PILLAR_MAP[q.pillar]?.shortName || q.pillar),
    ];
    if (q.slipped) subParts.push('Slipped');

    return `<div class="v4-quest-item ${pTone}${q.completed ? ' is-done' : ''}" data-quest-id="${esc(q.id)}">
      <button type="button" class="v4-quest-icon-box ${pTone}" data-action="toggle-quest" data-quest-id="${esc(q.id)}" aria-label="${q.completed ? 'Mark incomplete' : 'Complete quest'}: ${esc(q.title)}" aria-pressed="${q.completed ? 'true' : 'false'}">
        ${q.completed ? icon('check', 18) : icon(pillarIconName(q.pillar), 19)}
      </button>
      <div class="v4-quest-copy">
        <div class="v4-quest-title-row">
          <button type="button" class="v4-priority-pill ${pTone}" data-action="cycle-quest-priority" data-quest-id="${esc(q.id)}" title="Tap to cycle priority (P1 / P2 / P3)">${pLabel}</button>
          <span class="v4-quest-title">${esc(q.title)}</span>
        </div>
        <p class="v4-quest-sub tabular">${esc(subParts.join(' · '))}</p>
      </div>
      ${
        !q.completed
          ? `<div class="v4-quest-cta-col">
              <div class="v4-bezel-sm ${pTone}">
                <button type="button" class="v4-start-btn ${pTone}" data-action="focus-quest" data-quest-id="${esc(q.id)}">Start</button>
              </div>
              <button type="button" class="v4-slip-micro" data-action="open-slip" data-quest-id="${esc(q.id)}">Slip</button>
            </div>`
          : `<span class="v4-done-micro">Done</span>`
      }
    </div>`;
  };

  const cardQuestsHtml = `<article class="v4-carousel-card${slideIdx === 1 ? ' is-current' : ' is-peek'}" data-card="1" aria-label="Active Quests">
    <div class="v4-card-head">
      <div>
        <span class="v4-eyebrow-amber">P1 FIRST</span>
        <h2 class="v4-card-title">Active Quests</h2>
      </div>
      <div class="v4-card-head-right">
        <span class="v4-count-chip tabular">${openQuests.length} queued</span>
        <button type="button" class="v4-ghost-icon-btn" data-action="open-add-quest" aria-label="Add quest" title="Add quest">${icon('plus', 14)}</button>
      </div>
    </div>

    <div class="v4-quest-list">
      ${
        sortedQuests.length
          ? sortedQuests.slice(0, 4).map(renderQuestCardRow).join('')
          : `<p class="v4-muted-line">All clear for today. Add a focused quest when ready.</p>`
      }
    </div>

    ${
      sortedQuests.length > 4
        ? `<div class="v4-card-foot-row"><span class="v4-muted-micro">${sortedQuests.length - 4} more queued in Focus picker</span><button type="button" class="v4-ghost-link" data-action="open-add-quest">+ Quest</button></div>`
        : pausedQuests.length
          ? `<button type="button" class="v4-ghost-link" data-action="toggle-drawer" data-drawer="todayPaused" aria-expanded="${ui.openTodayPaused ? 'true' : 'false'}">
              <span>${pausedQuests.length} paused by ${esc(readiness.contextMode !== 'normal' ? modeMeta.shortLabel : 'Recovery')}</span>
              <span class="calm-chevron-inline${ui.openTodayPaused ? ' is-open' : ''}">${icon('chevron-down', 11)}</span>
            </button>`
          : ''
    }
  </article>`;

  // 5. Card 3 — Active Quest Objectives Checklist
  const objList = activeObjQuest?.objectives || [];
  const objDoneCount = objList.filter((o) => o.done).length;
  const activeObjPillarLabel = activeObjQuest
    ? `${normalizePriority(activeObjQuest).toUpperCase()} · ${PILLAR_MAP[activeObjQuest.pillar]?.shortName || 'QUEST'}`
    : 'OBJECTIVES';

  const cardObjectivesHtml = `<article class="v4-carousel-card${slideIdx === 2 ? ' is-current' : ' is-peek'}" data-card="2" aria-label="Objectives">
    <div class="v4-card-head">
      <div style="min-width:0;">
        <span class="v4-eyebrow-amber">${esc(activeObjPillarLabel)}</span>
        <h2 class="v4-card-title">Objectives</h2>
      </div>
      <span class="v4-meta-count tabular">${objDoneCount} / ${objList.length} done</span>
    </div>

    ${activeObjQuest ? `<p class="v4-obj-parent">${esc(activeObjQuest.title)}</p>` : ''}

    <div class="v4-obj-list">
      ${
        objList.length
          ? objList
              .map(
                (o) => `<button type="button" class="v4-obj-row${o.done ? ' is-done' : ''}" data-action="toggle-objective" data-quest-id="${esc(activeObjQuest.id)}" data-objective-id="${esc(o.id)}">
                  <span class="v4-obj-box${o.done ? ' is-done' : ''}">${o.done ? icon('check', 11) : ''}</span>
                  <span class="v4-obj-text">${esc(o.title)}</span>
                </button>`
              )
              .join('')
          : `<p class="v4-muted-line">Break this quest into small concrete steps below.</p>`
      }
    </div>

    ${
      activeObjQuest
        ? `<form id="today-add-objective-form" class="v4-inline-add-form" data-quest-id="${esc(activeObjQuest.id)}">
            <input type="text" id="today-obj-input" class="v4-inline-input" placeholder="+ Add objective..." autocomplete="off" />
            <button type="submit" class="v4-inline-add-btn" aria-label="Add objective">${icon('plus', 14)}</button>
          </form>
          <div class="v4-bezel-primary">
            <button type="button" class="v4-primary-pill-btn" data-action="focus-quest" data-quest-id="${esc(activeObjQuest.id)}">
              <span>Launch Focus Sanctuary</span>
            </button>
          </div>`
        : `<div class="v4-bezel-primary">
            <button type="button" class="v4-primary-pill-btn" data-action="open-add-quest">
              <span>Add First Quest</span>
            </button>
          </div>`
    }
  </article>`;

  // Full Day Drawer (below carousel when toggled from Card 1)
  const timelineItems = [];
  timeline.forEach((blk) => timelineItems.push({ sortMin: blk.startMin, kind: 'block', data: blk }));
  (gapResult.gaps || []).forEach((gap) => timelineItems.push({ sortMin: timeToMinutes(gap.startTime), kind: 'gap', data: gap }));
  timelineItems.sort((a, b) => a.sortMin - b.sortMin);

  const fullTimelineDrawerHtml = ui.openTodayFullTimeline
    ? `<section class="v4-glass-drawer v4-section-mx" aria-label="Full day schedule">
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
                          const label = `${q.title} · ${formatDuration(q.durationMin)}`;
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
      </section>`
    : '';

  const pausedDrawerHtml =
    ui.openTodayPaused && pausedQuests.length
      ? `<section class="v4-glass-drawer v4-section-mx" aria-label="Paused quests">
          <div class="calm-paused-list">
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
                    <div class="calm-quest-meta"><span>Paused · ${esc(reason)} (zero penalty)</span></div>
                  </div>
                </div>`;
              })
              .join('')}
          </div>
        </section>`
      : '';

  // 6. Carousel Shell
  const carouselSectionHtml = `<section class="v4-carousel-section" aria-label="Today command deck">
    <div class="v4-carousel-nav">
      <div class="v4-pill-tablist" role="tablist" aria-label="Deck views">
        <button type="button" role="tab" class="v4-deck-tab${slideIdx === 0 ? ' is-active' : ''}" data-action="carousel-go" data-slide="0" aria-selected="${slideIdx === 0 ? 'true' : 'false'}">Up Next</button>
        <button type="button" role="tab" class="v4-deck-tab${slideIdx === 1 ? ' is-active' : ''}" data-action="carousel-go" data-slide="1" aria-selected="${slideIdx === 1 ? 'true' : 'false'}">Quests</button>
        <button type="button" role="tab" class="v4-deck-tab${slideIdx === 2 ? ' is-active' : ''}" data-action="carousel-go" data-slide="2" aria-selected="${slideIdx === 2 ? 'true' : 'false'}">Objectives</button>
      </div>
      <div class="v4-carousel-arrows">
        <button type="button" class="v4-arrow-btn" data-action="carousel-prev" aria-label="Previous card">${icon('chevron-left', 14)}</button>
        <button type="button" class="v4-arrow-btn" data-action="carousel-next" aria-label="Next card">${icon('chevron-right', 14)}</button>
      </div>
    </div>

    <div class="v4-carousel-viewport" id="today-deck-viewport">
      <div class="v4-carousel-track" id="today-deck-track" data-slide="${slideIdx}">
        ${cardUpNextHtml}
        ${cardQuestsHtml}
        ${cardObjectivesHtml}
      </div>
    </div>
  </section>`;

  // 7. Compact Speed Nightly Shutdown Pill
  const shutdownDone = Boolean(log?.nightlyShutdownDone);
  const shutdownPillHtml = `<div class="v4-shutdown-wrap">
    <button type="button" class="v4-shutdown-pill" data-action="open-shutdown">
      <span class="v4-shutdown-icon">${icon(shutdownDone ? 'check' : 'moon', 15)}</span>
      <span>${shutdownDone ? 'Shutdown Logged' : 'Speed Nightly Shutdown'}</span>
    </button>
  </div>`;

  return `<div class="v4-today-stack">
    ${reminderStripHtml}
    ${heroHtml}
    ${modeBannerHtml}
    ${carouselSectionHtml}
    ${fullTimelineDrawerHtml}
    ${pausedDrawerHtml}
    ${shutdownPillHtml}
  </div>`;
}

export function renderStickyShutdownCTA() {
  return '';
}

/* --------------------------------------------------------------------------
 * TAB 2: FOCUS (Opal Sanctuary + Solar Halo + Custom Quest Picker + Objectives)
 * -------------------------------------------------------------------------- */

export function renderFocusView({ state, refDate, focus, ui = {} }) {
  const log = ensureDayLog(state, refDate);
  const openQuests = sortQuestsByPriority(
    (log.quests || []).filter((q) => !q.completed && !q.pausedByMode && !q.pausedByWellbeing)
  );
  const activeQuest = (log.quests || []).find((q) => q.id === focus.questId) || openQuests[0] || null;

  const totalSec = focus.mode === 'flow' ? Math.max(1, focus.elapsedSec) : Math.max(1, focus.plannedMin * 60);
  const displaySec = focus.mode === 'flow' ? focus.elapsedSec : focus.remainingSec;
  const pct =
    focus.mode === 'flow'
      ? Math.min(100, Math.round((focus.elapsedSec / (60 * 60)) * 100))
      : clamp(Math.round(((totalSec - focus.remainingSec) / totalSec) * 100), 0, 100);

  const eyebrowLabel = focus.running
    ? 'DEEP SANCTUARY · ACTIVE'
    : focus.elapsedSec > 0
      ? 'DEEP SANCTUARY · PAUSED'
      : focus.mode === 'flow'
        ? 'NON-LINEAR FLOW · STANDBY'
        : 'DEEP SANCTUARY · STANDBY';

  const shortcutStartUrl = buildShortcutUrl('QuestOS-Focus-Start', String(focus.plannedMin || 25));
  const shortcutEndUrl = buildShortcutUrl('QuestOS-Focus-End');
  const recentSessions = (state.focusSessions || []).slice(0, 8);

  const selectedQuestObj = (log.quests || []).find((q) => q.id === focus.questId) || null;
  const pickerPriority = selectedQuestObj ? normalizePriority(selectedQuestObj) : 'p1';
  const pickerTone = priorityToneClass(pickerPriority);
  const pickerTitle = selectedQuestObj ? selectedQuestObj.title : focus.questTitle || 'Free Deep Work Block';
  const pickerIconName = selectedQuestObj ? pillarIconName(selectedQuestObj.pillar) : 'target';
  const pickerOpen = Boolean(ui.openFocusPicker);

  const objectives = activeQuest?.objectives || [];
  const objDone = objectives.filter((o) => o.done).length;
  const totalUrges = state.focusStats?.totalIntercepts || 0;
  const urgeCount = focus.interceptsThisSession || 0;

  return `<div class="v4-focus-stack">
    <!-- Breathing golden solar orb behind countdown -->
    <div class="v4-solar-orb" aria-hidden="true"></div>

    <div class="v4-focus-mode-wrap">
      <div class="v4-pill-tablist" role="tablist" aria-label="Focus timer modes">
        <button type="button" role="tab" class="v4-deck-tab tabular${focus.mode === 'pomodoro_25' ? ' is-active' : ''}" data-action="focus-mode" data-focus-mode="pomodoro_25" aria-selected="${focus.mode === 'pomodoro_25' ? 'true' : 'false'}">25/5</button>
        <button type="button" role="tab" class="v4-deck-tab tabular${focus.mode === 'pomodoro_50' ? ' is-active' : ''}" data-action="focus-mode" data-focus-mode="pomodoro_50" aria-selected="${focus.mode === 'pomodoro_50' ? 'true' : 'false'}">50/10</button>
        <button type="button" role="tab" class="v4-deck-tab${focus.mode === 'flow' ? ' is-active' : ''}" data-action="focus-mode" data-focus-mode="flow" aria-selected="${focus.mode === 'flow' ? 'true' : 'false'}">Flow</button>
      </div>
    </div>

    <section class="v4-focus-hero" aria-label="Focus timer">
      <span class="v4-eyebrow-amber" id="focus-eyebrow">${eyebrowLabel}</span>
      <div class="v4-focus-clock tabular" id="focus-clock" aria-live="off">${formatClockSeconds(displaySec)}</div>
      <div class="v4-focus-substatus" id="focus-substatus">${esc(focus.questTitle || 'Single-threaded focus. Leave noise outside.')}</div>

      <div class="v4-focus-hairline" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Focus session progress">
        <div class="v4-focus-hairline-fill" id="focus-linear-fill" style="width: ${pct}%"></div>
      </div>

      <div class="v4-focus-controls">
        <div class="v4-bezel-primary v4-bezel-inline">
          <button type="button" class="v4-primary-pill-btn v4-focus-start-btn" data-action="focus-toggle">
            ${icon(focus.running ? 'pause' : 'play', 14)}
            <span>${focus.running ? 'Pause' : focus.elapsedSec > 0 ? 'Resume' : 'Start'}</span>
          </button>
        </div>
        <button type="button" class="v4-glass-pill-btn" data-action="focus-reset">Reset</button>
        <button type="button" class="v4-glass-pill-btn is-ivory" data-action="focus-complete">Complete</button>
      </div>
    </section>

    <!-- Custom Frosted-Glass In-App Quest Picker (ZERO native <select>) -->
    <section class="v4-focus-quest-section" aria-label="Active quest and objectives">
      <div class="v4-picker-wrap">
        <button type="button" class="v4-picker-trigger" id="focus-picker-trigger" data-action="toggle-focus-picker" aria-haspopup="listbox" aria-expanded="${pickerOpen ? 'true' : 'false'}">
          <span class="v4-picker-left">
            <span class="v4-picker-icon ${pickerTone}">${icon(pickerIconName, 17)}</span>
            <span class="v4-picker-copy">
              <span class="v4-picker-title-row">
                ${selectedQuestObj ? `<span class="v4-priority-micro ${pickerTone}">${pickerPriority.toUpperCase()}</span>` : ''}
                <span class="v4-picker-title">${esc(pickerTitle)}</span>
              </span>
              <span class="v4-picker-sub">Tap to switch active quest</span>
            </span>
          </span>
          <span class="calm-chevron-inline${pickerOpen ? ' is-open' : ''}">${icon('chevron-down', 15)}</span>
        </button>

        ${
          pickerOpen
            ? `<ul class="v4-picker-menu" role="listbox" aria-label="Choose active quest">
                <li role="option" class="v4-picker-option${!focus.questId ? ' is-selected' : ''}" aria-selected="${!focus.questId ? 'true' : 'false'}" data-action="pick-focus-quest" data-quest-id="">
                  <span class="v4-picker-opt-left">${icon('target', 14)} <span>Free Deep Work Block</span></span>
                  <span class="v4-priority-micro is-ivory">FLOW</span>
                </li>
                ${openQuests
                  .map((q) => {
                    const p = normalizePriority(q);
                    const tone = priorityToneClass(p);
                    const isSel = focus.questId === q.id;
                    return `<li role="option" class="v4-picker-option${isSel ? ' is-selected' : ''}" aria-selected="${isSel ? 'true' : 'false'}" data-action="pick-focus-quest" data-quest-id="${esc(q.id)}">
                      <span class="v4-picker-opt-left">${icon(pillarIconName(q.pillar), 14)} <span class="v4-picker-opt-title">${esc(q.title)}</span></span>
                      <span class="v4-priority-micro ${tone}">${p.toUpperCase()}</span>
                    </li>`;
                  })
                  .join('')}
              </ul>`
            : ''
        }
      </div>

      <!-- Interactive Objectives Checklist -->
      <div class="v4-glass-card v4-focus-obj-card">
        <div class="v4-card-mini-head">
          <span class="v4-eyebrow-muted">OBJECTIVES</span>
          <span class="v4-eyebrow-amber tabular">${objDone} / ${objectives.length} done</span>
        </div>

        <div class="v4-obj-list">
          ${
            objectives.length
              ? objectives
                  .map(
                    (o) => `<button type="button" class="v4-obj-row${o.done ? ' is-done' : ''}" data-action="toggle-objective" data-quest-id="${esc(activeQuest.id)}" data-objective-id="${esc(o.id)}">
                      <span class="v4-obj-box${o.done ? ' is-done' : ''}">${o.done ? icon('check', 11) : ''}</span>
                      <span class="v4-obj-text">${esc(o.title)}</span>
                    </button>`
                  )
                  .join('')
              : `<p class="v4-muted-line">${activeQuest ? 'Add a quick objective to anchor this block.' : 'Select a quest above to load its objectives.'}</p>`
          }
        </div>

        ${
          activeQuest
            ? `<form id="focus-add-objective-form" class="v4-inline-add-form" data-quest-id="${esc(activeQuest.id)}">
                <input type="text" id="focus-obj-input" class="v4-inline-input" placeholder="+ Add objective..." autocomplete="off" />
                <button type="submit" class="v4-inline-add-btn" aria-label="Add objective">${icon('plus', 14)}</button>
              </form>`
            : ''
        }
      </div>
    </section>

    <div class="v4-urge-wrap">
      <button type="button" class="v4-urge-pill tabular" data-action="focus-intercept">
        ${icon('shield-check', 13)}
        <span>URGES RESISTED · ${String(urgeCount).padStart(2, '0')} (${totalUrges} total) · +1</span>
      </button>
    </div>

    <div class="calm-drawer-stack">
      <div class="calm-drawer-card v4-glass-card-flush">
        <button type="button" class="calm-drawer-head" data-action="toggle-drawer" data-drawer="focusIos" aria-expanded="${ui.openFocusIos ? 'true' : 'false'}">
          <span>iOS Focus Shortcuts</span>
          <span class="calm-drawer-meta">
            <span>OPAL</span>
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

      <div class="calm-drawer-card v4-glass-card-flush">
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
 * TAB 3: MINDSET (4-World Realm Switcher + Gita Constellation + Reading + Antigravity + Reflections Drawer)
 * -------------------------------------------------------------------------- */

export function renderMindsetView({ state, refDate, ui, dailyPrompt }) {
  const { world } = getActiveWorldMeta(state, refDate, 'seeded_clearing');
  const activeGitaId = ui.activeGitaId || GITA_WISDOM_BUBBLES[0].id;
  const activeGita = GITA_WISDOM_BUBBLES.find((b) => b.id === activeGitaId) || GITA_WISDOM_BUBBLES[0];

  const reading = state.readingSession || {
    title: 'Meditations · Marcus Aurelius',
    minutesToday: 25,
    pageCurrent: 64,
    pageTotal: 192,
    articles: [],
  };

  // Preserved Bear Journal + Archive + Affinity + Image Inbox inside bottom collapsed drawer
  const draft = ui.journalDraft || {};
  const selectedLenses = new Set(draft.philosophyLenses || ['stoicism']);
  const lensStats = getPhilosophyLensStats(state);
  const entries = state.journalEntries || [];
  const media = state.inboxMedia || [];
  const syncedEntries = entries.filter((e) => e.syncedToGDocsAt);
  const lastSyncShort = syncedEntries.length
    ? `Synced ${formatShortDate(syncedEntries[0].syncedToGDocsAt.slice(0, 10))}`
    : 'Sync Doc';

  return `<div class="v4-mindset-stack">
    <header class="v4-page-header">
      <div>
        <h1 class="v4-page-title">Mindset</h1>
        <p class="v4-eyebrow-amber">GITA WISDOM CONSTELLATION</p>
      </div>
      <div class="v4-header-orb-icon">${icon('shield', 18)}</div>
    </header>

    <!-- 4-World Living Sanctuary Realm Switcher -->
    <div class="v4-realm-bar" role="tablist" aria-label="Sanctuary realms">
      ${SANCTUARY_WORLDS.map((w) => {
        const active = w.id === world.id;
        return `<button type="button" role="tab" class="v4-realm-tab${active ? ' is-active' : ''}" data-action="set-sanctuary-world" data-world-id="${esc(w.id)}" aria-selected="${active ? 'true' : 'false'}" title="${esc(w.subtitle)}">${esc(w.shortName)}</button>`;
      }).join('')}
    </div>

    <!-- Bhagavad Gita Wisdom Constellation -->
    <section class="v4-gita-section" aria-label="Bhagavad Gita Wisdom Constellation">
      <div class="v4-bubble-field">
        ${GITA_WISDOM_BUBBLES.map((b, idx) => {
          const active = b.id === activeGita.id;
          const floatCls = idx % 2 === 0 ? 'orb-a' : 'orb-b';
          return `<button type="button" class="v4-wisdom-bubble ${floatCls}${active ? ' is-active' : ''}" data-action="select-gita" data-gita-id="${esc(b.id)}" aria-pressed="${active ? 'true' : 'false'}">
            <span>${esc(b.label)}</span>
            <span class="v4-bubble-ref tabular">${esc(b.ref)}</span>
          </button>`;
        }).join('')}
      </div>

      <article class="v4-glass-card v4-gita-card">
        <div class="v4-card-mini-head">
          <span class="v4-eyebrow-amber">GITA ${esc(activeGita.ref)} · ${esc(activeGita.label.toUpperCase())}</span>
          <span class="v4-eyebrow-muted">VERSE ESSENCE</span>
        </div>
        <p class="v4-gita-quote">“${esc(activeGita.highlight)}”</p>
        <p class="v4-gita-understanding">${esc(activeGita.understanding)}</p>
        <div class="v4-gita-action-box">
          <span class="v4-eyebrow-ivory">STRENGTH ACTION</span>
          <p class="v4-gita-action-text">${esc(activeGita.strengthAction)}</p>
        </div>
      </article>
    </section>

    <!-- Compact Translucent Reading Session Card -->
    <section class="v4-glass-card v4-reading-card" aria-label="Reading session">
      <div class="v4-reading-top">
        <div class="v4-reading-left">
          <span class="v4-reading-icon">${icon('book', 16)}</span>
          <div class="v4-reading-copy">
            <p class="v4-reading-title">${esc(reading.title || 'Current Reading')}</p>
            <p class="v4-reading-stats tabular">${Number(reading.minutesToday) || 0}m today · Page ${Number(reading.pageCurrent) || 0} / ${Number(reading.pageTotal) || 192}</p>
          </div>
        </div>
        <div class="v4-reading-btns">
          <button type="button" class="v4-micro-pill tabular" data-action="reading-add-min">+15m</button>
          <button type="button" class="v4-micro-pill tabular" data-action="reading-add-page">+10p</button>
        </div>
      </div>

      <button type="button" class="v4-whisper-inline" data-action="toggle-drawer" data-drawer="mindsetReading" aria-expanded="${ui.openMindsetReading ? 'true' : 'false'}">
        <span>Edit Title &amp; Antigravity Articles (${(reading.articles || []).length})</span>
        <span class="calm-chevron-inline${ui.openMindsetReading ? ' is-open' : ''}">${icon('chevron-down', 11)}</span>
      </button>

      ${
        ui.openMindsetReading
          ? `<div class="v4-reading-drawer">
              <form id="reading-edit-form" class="v4-reading-edit-form">
                <input type="text" id="reading-title-input" class="field-input" value="${esc(reading.title || '')}" placeholder="Book or essay title" />
                <div class="field-row">
                  <input type="number" id="reading-page-total" class="field-input" value="${Number(reading.pageTotal) || 192}" min="1" max="5000" placeholder="Total pages" />
                  <button type="submit" class="btn-secondary btn-sm">Update</button>
                </div>
              </form>
              <div class="v4-article-list">
                ${(reading.articles || []).map((a) => `<div class="v4-article-item">${icon('doc', 12)} <span>${esc(a)}</span></div>`).join('')}
              </div>
              <form id="reading-article-form" class="v4-inline-add-form">
                <input type="text" id="reading-article-input" class="v4-inline-input" placeholder="+ Add Antigravity article..." autocomplete="off" />
                <button type="submit" class="v4-inline-add-btn" aria-label="Add article">${icon('plus', 14)}</button>
              </form>
            </div>`
          : ''
      }
    </section>

    <!-- Prominent Cosmos Double-Bezel Start Antigravity Session CTA -->
    <div class="v4-bezel-primary">
      <button type="button" class="v4-primary-pill-btn" data-action="start-antigravity-session">
        ${icon('zap', 15)}
        <span>Start Antigravity Session</span>
      </button>
    </div>

    <!-- Quiet Collapsed Past Reflections & GDocs Sync Drawer (preserves 100% of Journal/Media features) -->
    <div class="calm-drawer-card v4-glass-card-flush">
      <button type="button" class="calm-drawer-head" data-action="toggle-drawer" data-drawer="mindsetReflections" aria-expanded="${ui.openMindsetReflections ? 'true' : 'false'}">
        <span>Past Reflections &amp; GDocs Sync</span>
        <span class="calm-drawer-meta">
          <span class="tabular">${entries.length} entries</span>
          <span class="calm-chevron-inline${ui.openMindsetReflections ? ' is-open' : ''}">${icon('chevron-down', 13)}</span>
        </span>
      </button>
      ${
        ui.openMindsetReflections
          ? `<div class="calm-drawer-body">
              <section class="bear-page v4-nested-bear" aria-label="Bear reflection journal">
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
                  <textarea id="journal-body" class="bear-prose" rows="6" placeholder="Write freely. What happened, what mattered, what clarity emerged?" aria-label="Journal entry body">${esc(draft.body || '')}</textarea>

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
                            <span class="eyebrow">PHILOSOPHY &amp; DHARMA LENSES</span>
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
                <div class="calm-drawer-card v4-nested-drawer">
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

                <div class="calm-drawer-card v4-nested-drawer">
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
                                </div>`
                              )
                              .join('')}
                          </div>
                        </div>`
                      : ''
                  }
                </div>

                <div class="calm-drawer-card v4-nested-drawer">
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
            </div>`
          : ''
      }
    </div>
  </div>`;
}

export const renderJournalView = renderMindsetView;

/* --------------------------------------------------------------------------
 * TAB 4: ARCS (Apple Watch Concentric Rings + HOURS DEVOTED + Objectives + View World)
 * -------------------------------------------------------------------------- */

function renderConcentricRingsSvg(rings) {
  const byId = Object.fromEntries((rings || []).map((r) => [r.id, r]));
  const rDsa = byId.dsa || { pct: 0 };
  const rCmt = byId.commitments || { pct: 0 };
  const rGym = byId.vitality || { pct: 0 };

  const spec = [
    { r: 58, pct: clamp(rDsa.pct, 0, 100), cls: 'ring-dsa' },
    { r: 43, pct: clamp(rCmt.pct, 0, 100), cls: 'ring-cmt' },
    { r: 28, pct: clamp(rGym.pct, 0, 100), cls: 'ring-gym' },
  ];

  const circles = spec
    .map((s) => {
      const circ = 2 * Math.PI * s.r;
      const offset = circ * (1 - s.pct / 100);
      return `<circle class="v4-ring-track ${s.cls}" cx="72" cy="72" r="${s.r}" fill="none" stroke-width="11" />
      <circle class="v4-ring-arc ${s.cls}" cx="72" cy="72" r="${s.r}" fill="none" stroke-width="11" stroke-linecap="round" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}" />`;
    })
    .join('');

  return `<svg class="v4-rings-svg" viewBox="0 0 144 144" role="img" aria-label="Concentric priority activity rings">${circles}</svg>`;
}

export function renderArcsView({ state, refDate, ui }) {
  const ringData = computePriorityRings(state, refDate);
  const sunsets = computeSunsetCountdowns(state, refDate);
  const vacation = getVacationFreeBlocks(state, refDate);
  const heatmap = computeHeatmapData(state, refDate, 90);
  const momentum = computeMomentumScore(state, refDate, 14);
  const balance = computePillarBalance(state, refDate);
  const reviewPeriod = ui.reviewPeriod === 'daily' ? 'daily' : 'weekly';
  const review = computeArcReview(state, refDate, reviewPeriod);
  const milestones = state.weeklyMilestones || [];
  const openDrawers = ui.openArcsDrawers || {};
  const revealed = Boolean(ui.arcsWorldRevealed);

  const rings = ringData.rings || [];
  const bars = ringData.weeklyBars || [];
  const maxBarHours = Math.max(8, Math.ceil(Math.max(0, ...bars.map((b) => Number(b.total) || 0)) / 4) * 4);
  const midTick = Math.round(maxBarHours / 2);

  // Pick single-line primary sunset
  const primarySunset = vacation.isVacation
    ? { title: 'CLASSES RESUME', dateLabel: formatFlapDate(vacation.vacationUntil), daysLeft: vacation.daysUntilClasses }
    : sunsets[0]
      ? { title: String(sunsets[0].title || 'SUNSET').toUpperCase().slice(0, 14), dateLabel: formatFlapDate(sunsets[0].date), daysLeft: sunsets[0].daysLeft }
      : { title: 'NEXT ARC', dateLabel: 'JAN 04', daysLeft: 11 };

  const weekNum = (() => {
    const d = new Date(`${refDate}T00:00:00`);
    const start = new Date(d.getFullYear(), 0, 1);
    return Math.max(1, Math.ceil(((d - start) / 86400000 + start.getDay() + 1) / 7));
  })();

  return `<div class="v4-arcs-stack${revealed ? ' is-world-revealed' : ''}">
    <header class="v4-page-header ui-fade">
      <div>
        <div class="v4-arcs-title-row">
          <h1 class="v4-page-title">Arcs</h1>
          <span class="v4-hero-serif">Growth</span>
        </div>
        <p class="v4-eyebrow-muted tabular">WEEKLY TRAJECTORY · WK ${weekNum}</p>
      </div>
      <div class="v4-arcs-head-right">
        <button type="button" class="v4-view-world-pill" data-action="toggle-view-world" aria-pressed="${revealed ? 'true' : 'false'}">
          ${icon(revealed ? 'eye-off' : 'eye', 13)}
          <span>View World</span>
        </button>
        <span class="v4-meta-pill tabular">${ringData.totalHours}h TOTAL</span>
      </div>
    </header>

    <div class="v4-arcs-body ui-fade">
      <!-- Apple Watch Concentric Activity Rings -->
      <section class="v4-glass-card v4-rings-card" aria-label="Priority activity rings">
        ${renderConcentricRingsSvg(rings)}
        <div class="v4-rings-legend">
          ${rings
            .map((r) => {
              const cls = r.id === 'dsa' ? 'is-dsa' : r.id === 'commitments' ? 'is-cmt' : 'is-gym';
              return `<div class="v4-ring-legend-row ${cls}">
                <span class="v4-ring-legend-icon">${icon(pillarIconName(r.pillar), 15)}</span>
                <div class="v4-ring-legend-copy">
                  <p class="v4-ring-legend-val tabular">${r.pct}% · ${r.hoursDone}h</p>
                  <p class="v4-ring-legend-lbl">${esc(r.label)}</p>
                </div>
              </div>`;
            })
            .join('')}
        </div>
      </section>

      <!-- Clearly Labeled HOURS DEVOTED Stacked Bar Graph -->
      <section class="v4-glass-card v4-bars-card" aria-label="Hours devoted graph">
        <div class="v4-card-mini-head">
          <span class="v4-eyebrow-ink">HOURS DEVOTED</span>
          <div class="v4-bar-legend">
            <span class="v4-bar-legend-item"><span class="v4-legend-dot is-dsa"></span>DSA</span>
            <span class="v4-bar-legend-item"><span class="v4-legend-dot is-cmt"></span>CMT</span>
            <span class="v4-bar-legend-item"><span class="v4-legend-dot is-gym"></span>GYM</span>
          </div>
        </div>

        <div class="v4-chart-shell">
          <div class="v4-y-axis tabular">
            <span>${maxBarHours}h</span>
            <span>${midTick}h</span>
            <span>0h</span>
          </div>
          <div class="v4-chart-area">
            <div class="v4-gridlines" aria-hidden="true">
              <span class="v4-gridline is-dashed"></span>
              <span class="v4-gridline is-dashed"></span>
              <span class="v4-gridline is-solid"></span>
            </div>
            <div class="v4-bar-cols">
              ${bars
                .map((b) => {
                  const dsaH = Math.round(((Number(b.dsa) || 0) / maxBarHours) * 100);
                  const cmtH = Math.round(((Number(b.commitments) || 0) / maxBarHours) * 100);
                  const gymH = Math.round(((Number(b.vitality) || 0) / maxBarHours) * 100);
                  return `<div class="v4-bar-col${b.isToday ? ' is-today' : ''}">
                    <div class="v4-bar-stack" title="${esc(b.dayLabel)}: ${b.total}h (DSA ${b.dsa}h · CMT ${b.commitments}h · GYM ${b.vitality}h)">
                      ${gymH > 0 ? `<span class="v4-bar-seg is-gym" style="height:${gymH}%"></span>` : ''}
                      ${cmtH > 0 ? `<span class="v4-bar-seg is-cmt" style="height:${cmtH}%"></span>` : ''}
                      ${dsaH > 0 ? `<span class="v4-bar-seg is-dsa" style="height:${dsaH}%"></span>` : ''}
                      ${b.total <= 0 ? `<span class="v4-bar-seg is-zero"></span>` : ''}
                    </div>
                    <span class="v4-bar-day">${esc(String(b.dayLabel || '').toUpperCase())}</span>
                  </div>`;
                })
                .join('')}
            </div>
          </div>
        </div>
      </section>

      <!-- 3 Priority Objective Cards with + Add Objective -->
      <section class="v4-priority-obj-stack" aria-label="Active objectives by priority">
        ${rings
          .map((r) => {
            const cls = r.id === 'dsa' ? 'is-dsa' : r.id === 'commitments' ? 'is-cmt' : 'is-gym';
            return `<div class="v4-glass-card v4-priority-obj-card ${cls}">
              <div class="v4-priority-obj-copy">
                <span class="v4-priority-obj-eyebrow">${esc(r.label.toUpperCase())}</span>
                <p class="v4-priority-obj-text">${esc(r.topObjective || 'No active objective yet')}</p>
              </div>
              <button type="button" class="v4-add-obj-pill ${cls}" data-action="open-add-pillar-objective" data-pillar="${esc(r.pillar)}">+ Add Objective</button>
            </div>`;
          })
          .join('')}
      </section>

      <!-- Compact Single-Line Vestaboard SUNSETS Strip -->
      <section class="v4-glass-card v4-sunset-strip" aria-label="Hard Sunsets countdown">
        <span class="v4-eyebrow-muted">SUNSETS</span>
        <div class="v4-sunset-flaps">
          <span class="v4-flap-chip">${esc(primarySunset.title)}</span>
          <span class="v4-flap-chip is-amber tabular">${esc(primarySunset.dateLabel)}</span>
          <span class="v4-flap-chip is-crimson tabular">${Math.max(0, Number(primarySunset.daysLeft) || 0)}D</span>
        </div>
      </section>

      <!-- Quiet Collapsed Drawer: Milestones, Guardrails, Heatmap & .ics Import -->
      <div class="calm-drawer-card v4-glass-card-flush">
        <button type="button" class="calm-drawer-head" data-action="toggle-drawer" data-drawer="arcs:more" aria-expanded="${openDrawers.more ? 'true' : 'false'}">
          <span>Milestones, Guardrails &amp; .ics Import</span>
          <span class="calm-drawer-meta">
            <span class="tabular">M${momentum.score}</span>
            <span class="calm-chevron-inline${openDrawers.more ? ' is-open' : ''}">${icon('chevron-down', 13)}</span>
          </span>
        </button>
        ${
          openDrawers.more
            ? `<div class="calm-drawer-body">
                <section class="vestaboard" aria-label="All sunsets">
                  <div class="vestaboard-head">
                    <span class="eyebrow">HARD SUNSETS</span>
                    <span class="mono-label">${sunsets.length} ACTIVE</span>
                  </div>
                  <div class="flap-list">${sunsets.map(renderVestaboardRow).join('')}</div>
                </section>

                <div class="oled-heatmap">
                  <div class="calm-momentum-top" style="margin-bottom:8px;">
                    <span class="eyebrow">90-DAY MOMENTUM · ${momentum.score}</span>
                    <span class="mono-label tabular">${heatmap.activeDays}/90D</span>
                  </div>
                  <div class="heatmap-scroll">
                    <div class="heatmap-grid" role="img" aria-label="90-day consistency heatmap">
                      ${(heatmap.cells || [])
                        .map(
                          (c) =>
                            `<span class="heatmap-cell" data-level="${clamp(Number(c.intensity) || 0, 0, 4)}" title="${esc(c.label)}: ${c.completedCount}/${c.totalCount} quests"></span>`
                        )
                        .join('')}
                    </div>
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

                <div class="pillar-matrix">
                  ${(balance.scores || [])
                    .map(
                      (p) => `<div class="pillar-row" data-pillar="${esc(p.id)}">
                        <div class="pillar-row-head">
                          <span class="pillar-row-name"><span class="pillar-swatch"></span><span>${esc(p.name)}</span></span>
                          <span class="mono-label tabular">LV.${p.level} · ${p.pct}% · ${p.xp} XP</span>
                        </div>
                        ${renderLinearMeter(p.pct, { pillar: p.id, size: 'thin', label: p.name })}
                      </div>`
                    )
                    .join('')}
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

                <div class="col-stack" style="gap:6px;">
                  ${GUARDRAIL_PORTFOLIO.map(
                    (g) => `<div style="font-size:var(--text-xs);color:var(--ink-secondary);border-left:2px solid ${esc(g.color)};padding-left:10px;">
                      <strong style="color:var(--ink);">${esc(g.group)}:</strong> ${esc(g.items.join(' · '))}
                    </div>`
                  ).join('')}
                </div>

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
 * TAB 5: SYSTEM (Quiet 4-Row Translucent Accordion Menu)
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
  const vacation = getVacationFreeBlocks(state, refDate);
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
      ? 'Synced'
      : cloudStatus === 'syncing'
        ? 'Syncing'
        : cloudStatus === 'offline'
          ? 'Offline'
          : cloudStatus === 'error'
            ? 'Error'
            : 'Local Only';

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

  return `<div class="v4-system-stack">
    <header class="v4-page-header">
      <div>
        <div class="v4-arcs-title-row">
          <h1 class="v4-page-title">System</h1>
          <span class="v4-hero-serif">Quiet</span>
        </div>
        <p class="v4-eyebrow-amber">ALL SYSTEMS NOMINAL</p>
      </div>
      <span class="v4-eyebrow-muted tabular">v4.0</span>
    </header>

    <div class="v4-system-menu" role="list">
      <!-- Row 1: Cloud Sync & Pairing -->
      <section class="v4-system-card${openSec === 'sync' ? ' is-open' : ''}" id="cloud-sync-section" role="listitem">
        <button type="button" class="v4-system-row" data-action="toggle-system-section" data-section="sync" aria-expanded="${openSec === 'sync' ? 'true' : 'false'}">
          <span class="v4-system-row-left">
            <span class="v4-system-icon is-amber">${icon('cloud', 18)}</span>
            <span class="v4-system-copy">
              <span class="v4-system-title">Cloud Sync &amp; Pairing</span>
              <span class="v4-system-sub"><span class="sync-status-dot ${dotCls}"></span><span>${statusText}</span></span>
            </span>
          </span>
          <span class="calm-chevron-inline${openSec === 'sync' ? ' is-open' : ''}">${icon('chevron-right', 15)}</span>
        </button>
        ${
          openSec === 'sync'
            ? `<div class="v4-system-body">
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
                  Repo-scoped Fine-Grained Token (Contents: Read &amp; Write on <code>quest-os-data</code>):
                  <a class="pat-help-link" href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">Create token</a>.
                  Stored locally in <code>quest_os_sync_cfg_v1</code> only.
                </p>
                ${
                  cloud?.lastSyncAt || cloud?.message
                    ? `<div class="mono-label">${esc(cloud.message || `LAST SYNCED ${cloud.lastSyncAt.slice(0, 19).replace('T', ' ')} UTC`)}</div>`
                    : ''
                }
                <div class="sync-actions-row">
                  <button type="button" class="btn-primary btn-sm" data-action="cloud-save-sync">${icon('cloud', 14)} Save &amp; Sync</button>
                  <button type="button" class="btn-secondary btn-sm" data-action="cloud-toggle-qr">${icon('smartphone', 14)} ${ui.showPairQR ? 'Hide QR' : 'Pair QR'}</button>
                  ${cloudConfigured ? `<button type="button" class="btn-danger btn-sm" data-action="cloud-disconnect">Disconnect</button>` : ''}
                </div>
                ${qrCardHtml}
              </div>`
            : ''
        }
      </section>

      <!-- Row 2: Schedule & Free Blocks -->
      <section class="v4-system-card${openSec === 'timetable' ? ' is-open' : ''}" role="listitem">
        <button type="button" class="v4-system-row" data-action="toggle-system-section" data-section="timetable" aria-expanded="${openSec === 'timetable' ? 'true' : 'false'}">
          <span class="v4-system-row-left">
            <span class="v4-system-icon is-ivory">${icon('calendar', 18)}</span>
            <span class="v4-system-copy">
              <span class="v4-system-title">Schedule &amp; Free Blocks</span>
              <span class="v4-system-sub">${vacation.isVacation ? `Vacation · ${formatShortMonthDay(vacation.vacationUntil)}` : `Week ${parity} · Shift ${shiftLabel}`}</span>
            </span>
          </span>
          <span class="calm-chevron-inline${openSec === 'timetable' ? ' is-open' : ''}">${icon('chevron-right', 15)}</span>
        </button>
        ${
          openSec === 'timetable'
            ? `<div class="v4-system-body">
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
      <section class="v4-system-card${openSec === 'bridge' ? ' is-open' : ''}" role="listitem">
        <button type="button" class="v4-system-row" data-action="toggle-system-section" data-section="bridge" aria-expanded="${openSec === 'bridge' ? 'true' : 'false'}">
          <span class="v4-system-row-left">
            <span class="v4-system-icon is-amber">${icon('zap', 18)}</span>
            <span class="v4-system-copy">
              <span class="v4-system-title">Antigravity &amp; MCP Bridge</span>
              <span class="v4-system-sub"><span class="status-dot ${bridge.online ? 'is-live' : 'is-offline'}"></span><span>${bridge.online ? 'Live' : 'Ready'}</span></span>
            </span>
          </span>
          <span class="calm-chevron-inline${openSec === 'bridge' ? ' is-open' : ''}">${icon('chevron-right', 15)}</span>
        </button>
        ${
          openSec === 'bridge'
            ? `<div class="v4-system-body">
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
      <section class="v4-system-card${openSec === 'kit' ? ' is-open' : ''}" role="listitem">
        <button type="button" class="v4-system-row" data-action="toggle-system-section" data-section="kit" aria-expanded="${openSec === 'kit' ? 'true' : 'false'}">
          <span class="v4-system-row-left">
            <span class="v4-system-icon is-ivory">${icon('smartphone', 18)}</span>
            <span class="v4-system-copy">
              <span class="v4-system-title">iOS Kit, Preferences &amp; Vault</span>
              <span class="v4-system-sub"><span class="v4-sub-dot is-ivory"></span><span>PWA · Connected</span></span>
            </span>
          </span>
          <span class="calm-chevron-inline${openSec === 'kit' ? ' is-open' : ''}">${icon('chevron-right', 15)}</span>
        </button>
        ${
          openSec === 'kit'
            ? `<div class="v4-system-body">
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
 * BOTTOM SHEET RENDERERS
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
          <span class="v4-mode-dot" data-mode="${esc(mode.id)}"></span>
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

export function renderCircuitBreakerSheet(breakerState) {
  const secLeft = clamp(Number(breakerState.secondsLeft) ?? 60, 0, 60);
  const elapsed = 60 - secLeft;
  const cyclePos = elapsed % 12;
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
    title: 'SOS · STOIC CIRCUIT BREAKER',
    body: `<div class="breaker-shell">
      <div class="v4-bezel-primary">
        <button type="button" class="v4-primary-pill-btn" data-action="start-antigravity-session">
          ${icon('zap', 14)}
          <span>Start Antigravity Session</span>
        </button>
      </div>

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
      <button type="button" class="btn-primary btn-sm" data-action="breaker-complete">${icon('check', 14)} Log Reset &amp; Return</button>`,
  };
}

export function renderFreeBlockSlotSheet({ startTime, endTime, durationMin }, openQuests) {
  return {
    title: `SLOT FREE BLOCK · ${startTime}–${endTime}`,
    body: `<div class="col-stack" style="gap:12px;">
      <p class="calm-helper-copy">Assign an open quest into this ${formatDuration(durationMin)} window, or anchor a brand-new event.</p>
      <div class="slip-options">
        ${
          openQuests.length
            ? openQuests
                .slice(0, 5)
                .map((q) => {
                  const p = normalizePriority(q);
                  return `<button type="button" class="slip-option-btn" data-action="assign-gap-quest" data-quest-id="${esc(q.id)}" data-start="${esc(startTime)}" data-title="${esc(q.title)}" data-close-sheet="true">
                    <div style="min-width:0;">
                      <div style="font-weight:500;">${esc(q.title)}</div>
                      <div class="mono-label">${p.toUpperCase()} · ${formatDuration(q.durationMin)}</div>
                    </div>
                    ${icon('arrow-right', 15)}
                  </button>`;
                })
                .join('')
            : `<div class="calm-empty-line">No open quests to assign right now.</div>`
        }
      </div>
    </div>`,
    footer: `<button type="button" class="btn-ghost btn-sm" data-action="close-sheet">Cancel</button>
      <button type="button" class="btn-primary btn-sm" data-action="open-add-event">${icon('calendar', 13)} New Event</button>`,
  };
}

export function renderAddPillarObjectiveSheet(pillarId) {
  const pillar = PILLAR_MAP[pillarId] || PILLAR_MAP.academics;
  return {
    title: `ADD OBJECTIVE · ${pillar.shortName.toUpperCase()}`,
    body: `<form id="add-pillar-objective-form" class="col-stack" style="gap:12px;" data-pillar="${esc(pillar.id)}">
      <div class="field-group">
        <label class="eyebrow" for="po-title">CONCRETE OBJECTIVE</label>
        <input type="text" id="po-title" class="field-input" placeholder="e.g. Finish Trees & Heaps problem set" required />
      </div>
      <div class="field-group">
        <label class="eyebrow" for="po-deadline">TARGET DATE (OPTIONAL)</label>
        <input type="date" id="po-deadline" class="field-input" />
      </div>
    </form>`,
    footer: `<button type="button" class="btn-ghost btn-sm" data-action="close-sheet">Cancel</button>
      <button type="submit" form="add-pillar-objective-form" class="btn-primary btn-sm">${icon('plus', 14)} Add Objective</button>`,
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
            <div style="font-weight:500;">Log Slip &amp; Keep Flexible</div>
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
    title: 'SPEED NIGHTLY SHUTDOWN',
    body: `<div class="col-stack" style="gap:14px;">
      <div class="v4-bezel-primary">
        <button type="button" class="v4-primary-pill-btn" data-action="start-antigravity-session">
          ${icon('zap', 14)}
          <span>Start Antigravity Session</span>
        </button>
      </div>

      <div class="shutdown-steps">
        <div class="shutdown-item">
          <span>1. Review Today's Quests (${doneCount}/${totalCount} cleared)</span>
          <span class="badge badge--neutral">${doneCount === totalCount && totalCount > 0 ? 'CLEARED' : 'LOGGED'}</span>
        </div>
        <div class="shutdown-item">
          <span>2. Bear Reflection &amp; 1–2 Minor Changes</span>
          <button type="button" class="btn-ghost btn-sm" data-action="shutdown-go-journal">${hasTodayJournal ? 'Edit' : 'Write'}</button>
        </div>
        <div class="shutdown-item">
          <span>3. Hand Off to Antigravity / AI Agent</span>
          <button type="button" class="btn-secondary btn-sm" data-action="copy-nightly-prompt">${icon('copy', 13)} Copy Prompt</button>
        </div>
      </div>

      <div class="field-group">
        <span class="eyebrow">AGENT HANDOFF PROMPT PREVIEW</span>
        <pre class="code-block" style="max-height:130px;">${esc(promptText.slice(0, 1400))}${promptText.length > 1400 ? '\n...' : ''}</pre>
      </div>

      <div class="field-group">
        <label class="eyebrow" for="shutdown-patch-input">PASTE TOMORROW'S QUESTOS_PATCH_V2 JSON (OPTIONAL)</label>
        <textarea id="shutdown-patch-input" class="field-textarea" rows="3" placeholder='{"schema":"questos_patch_v2", ...}'></textarea>
      </div>
    </div>`,
    footer: `<button type="button" class="btn-ghost btn-sm" data-action="close-sheet">Close</button>
      <button type="button" class="btn-secondary btn-sm" data-action="apply-shutdown-patch">Apply Patch</button>
      <button type="button" class="btn-primary btn-sm" data-action="finish-shutdown">${icon('check', 14)} Complete</button>`,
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
          <label class="eyebrow" for="aq-priority">PRIORITY</label>
          <select id="aq-priority" class="field-select">
            <option value="p1" selected>P1 · Top Focus</option>
            <option value="p2">P2 · Commitment</option>
            <option value="p3">P3 · Vitality</option>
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

/* --------------------------------------------------------------------------
 * v5 Interactive 3D Farmhouse World HUD (Top Resource/Zone Bar + Inspector)
 * -------------------------------------------------------------------------- */

function zoneIconName(zoneId) {
  switch (zoneId) {
    case 'house': return 'home';
    case 'shed': return 'barn';
    case 'garden': return 'droplet';
    case 'tree': return 'tree';
    case 'mindset': return 'book';
    default: return 'compass';
  }
}

export function renderWorldHudHTML({ state, refDate, focus, ui, isDesktop }) {
  const farm = computeFarmhouseStatus(state, refDate);
  const ringData = computePriorityRings(state, refDate);
  const log = ensureDayLog(state, refDate);
  const quests = (log.quests || []).filter((q) => !q.pausedByMode && !q.pausedByWellbeing && !q.pausedByShield);
  const openQuests = sortQuestsByPriority(quests.filter((q) => !q.completed));
  const openVitality = openQuests.find((q) => q.pillar === 'vitality') || null;
  const zone = ui.activeWorldZone || 'overview';
  const activeGita = GITA_WISDOM_BUBBLES.find((b) => b.id === ui.activeGitaId) || GITA_WISDOM_BUBBLES[0];

  const openObjectives = [];
  for (const q of openQuests) {
    for (const o of (q.objectives || [])) {
      if (!o.done) {
        openObjectives.push({ questId: q.id, questTitle: q.title, objId: o.id, title: o.title, priority: normalizePriority(q) });
      }
      if (openObjectives.length >= 2) break;
    }
    if (openObjectives.length >= 2) break;
  }

  const topBarHtml = `<div class="world-top-bar">
    <div class="world-res-strip" aria-label="Farmhouse care resources">
      <button type="button" class="world-res-chip is-water tabular" data-action="world-focus-zone" data-zone="garden" title="Water Drops for Farmland">
        ${icon('droplet', 12)}<span>${farm.waterAvailable}</span>
      </button>
      <button type="button" class="world-res-chip is-feed tabular" data-action="world-focus-zone" data-zone="shed" title="Feed Bundles for Barn Animals">
        ${icon('wheat', 12)}<span>${farm.feedAvailable}</span>
      </button>
      <button type="button" class="world-res-chip is-love tabular" data-action="world-focus-zone" data-zone="house" title="Family Love Level">
        ${icon('heart', 12)}<span>Lv.${farm.familyLevel}</span>
      </button>
    </div>

    <div class="world-zone-pills" role="tablist" aria-label="Island zones">
      ${SANCTUARY_ZONES.map((z) => {
        const active = z.id === zone;
        return `<button type="button" role="tab" class="world-zone-pill${active ? ' is-active' : ''}" data-action="world-focus-zone" data-zone="${esc(z.id)}" aria-selected="${active ? 'true' : 'false'}">
          ${icon(zoneIconName(z.id), 12)}<span>${esc(z.shortLabel)}</span>
        </button>`;
      }).join('')}
    </div>

    <div class="world-mode-actions">
      ${
        isDesktop
          ? `<button type="button" class="world-action-pill" data-action="toggle-side-panel" aria-pressed="${ui.sidePanelCollapsed ? 'false' : 'true'}">
              ${icon('panel-right', 13)}<span>${ui.sidePanelCollapsed ? 'Panel' : 'Hide'}</span>
            </button>`
          : `<button type="button" class="world-action-pill is-amber" data-action="close-mobile-world">
              ${icon('chevron-left', 13)}<span>Cards</span>
            </button>`
      }
    </div>
  </div>`;

  let inspectorHtml = '';
  if (zone === 'house') {
    inspectorHtml = `<article class="world-inspector-card" aria-label="Farmhouse interior and Family Love">
      <div class="wi-head">
        <div>
          <span class="wi-eyebrow is-love">FARMHOUSE INTERIOR · LV.${farm.familyLevel}</span>
          <h3 class="wi-title">Family Hearth &amp; Love</h3>
        </div>
        <button type="button" class="wi-close" data-action="world-focus-zone" data-zone="overview" aria-label="Step outside">${icon('x', 14)}</button>
      </div>
      <div class="wi-meter-row">
        <span class="wi-meter-label">${esc(farm.familyActivityLabel)}</span>
        <span class="wi-meter-val tabular">${farm.familyLovePct}%</span>
      </div>
      <div class="wi-meter"><div class="wi-meter-fill is-love" style="width:${farm.familyLovePct}%"></div></div>
      <div class="wi-actions">
        <button type="button" class="wi-primary-btn is-love" data-action="world-nurture-hearth">
          ${icon('heart', 14)}<span>Nurture Family Hearth · +20 XP (${farm.heartsAvailable})</span>
        </button>
        <div class="wi-sub-row">
          ${
            openVitality
              ? `<button type="button" class="wi-ghost-btn" data-action="toggle-quest" data-quest-id="${esc(openVitality.id)}">${icon('check', 12)}<span>${esc(openVitality.title)}</span></button>`
              : `<button type="button" class="wi-ghost-btn" data-action="open-shutdown">${icon('moon', 12)}<span>Nightly Shutdown</span></button>`
          }
          <button type="button" class="wi-ghost-btn" data-action="world-focus-zone" data-zone="overview"><span>Step Outside</span></button>
        </div>
      </div>
    </article>`;
  } else if (zone === 'shed') {
    const objHtml = openObjectives.length
      ? `<div class="wi-obj-box">
          <span class="wi-eyebrow">CLEAR OBJECTIVE (+1 FEED)</span>
          ${openObjectives.map((o) => `<button type="button" class="wi-obj-row" data-action="toggle-objective" data-quest-id="${esc(o.questId)}" data-objective-id="${esc(o.objId)}">
            <span class="v4-obj-box"></span><span class="wi-obj-text">${esc(o.title)}</span>
          </button>`).join('')}
        </div>`
      : '';
    inspectorHtml = `<article class="world-inspector-card" aria-label="Animal Barn Shed">
      <div class="wi-head">
        <div>
          <span class="wi-eyebrow is-feed">ANIMAL BARN &amp; PASTURE</span>
          <h3 class="wi-title">Horses, Dogs, Cats &amp; Herd</h3>
        </div>
        <button type="button" class="wi-close" data-action="world-focus-zone" data-zone="overview" aria-label="Close barn view">${icon('x', 14)}</button>
      </div>
      <div class="wi-meter-row">
        <span class="wi-meter-label">Herd Happiness &amp; Care</span>
        <span class="wi-meter-val tabular">${farm.animalHappinessPct}%</span>
      </div>
      <div class="wi-meter"><div class="wi-meter-fill is-feed" style="width:${farm.animalHappinessPct}%"></div></div>
      <div class="wi-roster">
        ${farm.animals.map((a) => `<span class="wi-animal-chip${a.unlocked ? ' is-unlocked' : ' is-locked'}" title="${esc(a.unlockRule)}">
          ${icon(a.unlocked ? 'check' : 'lock', 10)}<span>${esc(a.name)}${a.count > 1 ? ` x${a.count}` : ''}</span>
        </span>`).join('')}
      </div>
      <button type="button" class="wi-primary-btn is-feed" data-action="world-feed-animals">
        ${icon('wheat', 14)}<span>Feed Horses &amp; Chickens · +15 XP (${farm.feedAvailable})</span>
      </button>
      ${objHtml}
    </article>`;
  } else if (zone === 'garden') {
    const displaySec = focus.mode === 'flow' ? focus.elapsedSec : focus.remainingSec;
    const studyRow = focus.running
      ? `<div class="wi-study-live">
          <span class="wi-study-clock tabular" id="world-focus-clock">${icon('target', 12)} Studying · ${formatClockSeconds(displaySec)}</span>
          <button type="button" class="wi-mini-btn is-amber" data-action="focus-complete">Finish (+2 Water)</button>
        </div>`
      : `<div class="wi-sub-row">
          <button type="button" class="wi-ghost-btn is-water" data-action="world-start-study" data-minutes="25">${icon('play', 12)}<span>25m Study (+2 Water)</span></button>
          <button type="button" class="wi-ghost-btn is-water" data-action="world-start-study" data-minutes="50">${icon('play', 12)}<span>50m Study</span></button>
        </div>`;
    inspectorHtml = `<article class="world-inspector-card" aria-label="Terraced Farmland">
      <div class="wi-head">
        <div>
          <span class="wi-eyebrow is-water">TERRACED FARMLAND · ${esc(farm.cropStageLabel.toUpperCase())}</span>
          <h3 class="wi-title">Study &amp; Water Crops</h3>
        </div>
        <button type="button" class="wi-close" data-action="world-focus-zone" data-zone="overview" aria-label="Close crops view">${icon('x', 14)}</button>
      </div>
      <div class="wi-meter-row">
        <span class="wi-meter-label">Soil Hydration &amp; Growth</span>
        <span class="wi-meter-val tabular">${farm.cropHydrationPct}%</span>
      </div>
      <div class="wi-meter"><div class="wi-meter-fill is-water" style="width:${farm.cropHydrationPct}%"></div></div>
      <div class="wi-actions">
        <button type="button" class="wi-primary-btn is-water" data-action="world-water-plants">
          ${icon('droplet', 14)}<span>Water Plants · +15 XP (${farm.waterAvailable})</span>
        </button>
        ${studyRow}
      </div>
    </article>`;
  } else if (zone === 'tree') {
    const p1Obj = openObjectives[0] || null;
    const tg = farm.treeGrowth || {
      stage: 1,
      stageName: 'Seedling',
      points: 0,
      nextStageName: 'Sapling',
      nextStagePoints: 40,
      pointsToNext: 40,
      stageProgressPct: 0,
      stages: [1, 2, 3, 4, 5].map((n) => ({ stage: n, name: `Stage ${n}` })),
      growthRules: [
        { id: 'focus', label: '+15 Study' },
        { id: 'quest', label: '+10 Quest' },
        { id: 'water', label: '+12 Water' },
        { id: 'read', label: '+10 Read' },
      ],
    };
    const previewStage = Number(ui.treePreviewStage) || null;
    const shownStage = previewStage || tg.stage;
    const shownMeta = (tg.stages || []).find((s) => s.stage === shownStage) || { name: tg.stageName };
    const eyebrowText = previewStage
      ? `PREVIEWING STAGE ${previewStage} OF 5`
      : `SANCTUARY TREE · STAGE ${tg.stage} OF 5`;
    const meterRight = tg.nextStagePoints
      ? `${tg.points} / ${tg.nextStagePoints} pts to ${tg.nextStageName}`
      : `${tg.points} pts · Max Stage`;
    inspectorHtml = `<article class="world-inspector-card" aria-label="Great Sanctuary Tree">
      <div class="wi-head">
        <div>
          <span class="wi-eyebrow is-feed">${esc(eyebrowText)}</span>
          <h3 class="wi-title">${esc(shownMeta.name)} (${ringData.totalHours}h)</h3>
        </div>
        <button type="button" class="wi-close" data-action="world-focus-zone" data-zone="overview" aria-label="Close tree view">${icon('x', 14)}</button>
      </div>
      <div class="wi-meter-row">
        <span class="wi-meter-label">${previewStage ? `Live: ${esc(tg.stageName)} (Stage ${tg.stage})` : 'Growth Progress'}</span>
        <span class="wi-meter-val tabular">${esc(meterRight)}</span>
      </div>
      <div class="wi-meter"><div class="wi-meter-fill is-feed" style="width:${tg.stageProgressPct}%"></div></div>
      <div class="wi-growth-rules" aria-label="How the tree grows">
        ${(tg.growthRules || []).map((gr) => `<span class="wi-growth-rule">${esc(gr.label)}</span>`).join('')}
      </div>
      <div class="wi-stage-strip" role="group" aria-label="Preview tree growth stages">
        <button type="button" class="wi-stage-btn${!previewStage ? ' is-active' : ''}" data-action="world-preview-tree-stage" data-stage="live">Live</button>
        ${[1, 2, 3, 4, 5].map((st) => `<button type="button" class="wi-stage-btn${previewStage === st ? ' is-active' : ''}" data-action="world-preview-tree-stage" data-stage="${st}" title="Preview Stage ${st}">${st}</button>`).join('')}
      </div>
      <div class="wi-ring-pills">
        ${(ringData.rings || []).map((r) => `<span class="wi-ring-pill is-${esc(r.id)} tabular">${esc(r.shortLabel)} ${r.pct}%</span>`).join('')}
      </div>
      ${
        p1Obj
          ? `<button type="button" class="wi-obj-row" data-action="toggle-objective" data-quest-id="${esc(p1Obj.questId)}" data-objective-id="${esc(p1Obj.objId)}">
              <span class="v4-obj-box"></span><span class="wi-obj-text">${esc(p1Obj.title)}</span>
            </button>`
          : ''
      }
      <button type="button" class="wi-primary-btn is-feed" data-action="open-add-pillar-objective" data-pillar="academics">
        ${icon('plus', 14)}<span>Add Priority Objective</span>
      </button>
    </article>`;
  } else if (zone === 'mindset') {
    inspectorHtml = `<article class="world-inspector-card" aria-label="Cliffside Study Pavilion">
      <div class="wi-head">
        <div>
          <span class="wi-eyebrow is-feed">GITA ${esc(activeGita.ref)} · ${esc(activeGita.label.toUpperCase())}</span>
          <h3 class="wi-title">Cliffside Study Pavilion</h3>
        </div>
        <button type="button" class="wi-close" data-action="world-focus-zone" data-zone="overview" aria-label="Close pavilion view">${icon('x', 14)}</button>
      </div>
      <p class="wi-quote">“${esc(activeGita.highlight)}”</p>
      <div class="wi-sub-row">
        <button type="button" class="wi-ghost-btn" data-action="reading-add-min">${icon('book', 12)}<span>+15m Reading</span></button>
        <button type="button" class="wi-primary-btn is-feed wi-btn-flex" data-action="start-antigravity-session">${icon('zap', 13)}<span>Antigravity</span></button>
      </div>
    </article>`;
  }

  return { topBarHtml, inspectorHtml };
}
