import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  CONTEXT_MODES,
  DEFAULT_REF_DATE,
  GITA_WISDOM_BUBBLES,
  PHILOSOPHY_LENSES,
  PILLARS,
  SANCTUARY_WORLDS,
  SCHEMA_VERSION,
  SHIELDS,
  STOIC_CIRCUIT_BREAKER,
  STOIC_DECK_CARDS,
  VACATION_UNTIL_ISO,
  activateShield,
  addCalendarEvent,
  addDaysISO,
  addInboxMediaItem,
  addJournalEntry,
  addPillarObjective,
  addQuest,
  addQuestObjective,
  applyNaturalCapture,
  applyQuestOSPatch,
  applySpontaneousDetour,
  buildAntigravitySessionBrief,
  buildShortcutUrl,
  compileAntigravityContextMarkdown,
  computeArcReview,
  computeCircadianCurve,
  computeFarmhouseStatus,
  computeFrictionLeaks,
  computeHeatmapData,
  computeMomentumScore,
  computePillarBalance,
  computePriorityRings,
  computeReadiness,
  computeRollingConsistency,
  computeSanctuaryProgress,
  computeSleepDebtAdvisory,
  computeSunsetCountdowns,
  computeTimeOfDayEfficiency,
  computeTreeGrowth,
  createSeedState,
  deleteJournalEntry,
  dismissReminder,
  feedSanctuaryAnimals,
  getActiveReminders,
  getDailyPhilosophyPrompt,
  getPhilosophyLensStats,
  getTimelineForDate,
  getVacationFreeBlocks,
  importICSEvents,
  logCircuitBreakerRun,
  logFocusSession,
  logFrictionIntercept,
  logStoicDeckResponse,
  markJournalSynced,
  markQuestSlipped,
  matchCampusGaps,
  mergeStates,
  nurtureFamilyHearth,
  parseICS,
  parseNaturalCapture,
  resolveInboxMediaItem,
  rollbackLastPatch,
  setContextMode,
  setQuestPriority,
  setSanctuaryWorld,
  shiftScheduleClock,
  toggleQuest,
  toggleQuestObjective,
  updateJournalEntry,
  updatePulse,
  updateReadingSession,
  validateAndNormalizeState,
  validateQuestOSPatch,
  waterSanctuaryPlants,
} from '../src/model.js';

import { buildNightlyAgentPrompt, extractPatchJSON } from '../src/agent_bridge.js';
import {
  LEGACY_STORAGE_KEY,
  STORAGE_KEY,
  exportStateJSON,
  migrateLocalStorageIfNeeded,
  parseImportedJSON,
} from '../src/storage.js';
import {
  DEFAULT_SYNC_FILE,
  DEFAULT_SYNC_REPO,
  SYNC_CFG_KEY,
  buildDevicePairURL,
  clearSyncConfig,
  decodeBase64UTF8,
  encodeBase64UTF8,
  getSyncConfig,
  isSyncConfigured,
  parseDevicePairParams,
  saveSyncConfig,
  syncNow,
} from '../src/cloud_sync.js';
import { generateQRMatrix, renderQRSVG } from '../src/qr.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test('v2 seed state contains Schema Version 2, 6 pillars (with philosophy), 90d history, 3 journals, and real 2027 sunsets', () => {
  const s = createSeedState(DEFAULT_REF_DATE);
  assert.equal(s.schemaVersion, SCHEMA_VERSION);
  assert.equal(SCHEMA_VERSION, 2);
  assert.equal(PILLARS.length, 6);
  assert.ok(s.pillars.philosophy, 'philosophy pillar must exist');
  assert.equal(s.pillars.philosophy.name, 'Philosophy & Dharma');
  assert.equal(SHIELDS.length, 4);
  assert.equal(CONTEXT_MODES.length, 4);
  assert.equal(PHILOSOPHY_LENSES.length, 6);
  assert.equal(s.profile.theme, 'dark');
  assert.equal(s.profile.contextMode, 'normal');

  // 90 days of trailing history
  assert.ok(Object.keys(s.dailyLogs).length >= 90, 'seed must have >= 90 dailyLogs for heatmap');
  assert.equal(s.journalEntries.length, 3);
  assert.ok(s.calendarEvents.length >= 3);

  const sunsetDates = Object.fromEntries(s.sunsets.map((x) => [x.title, x.date]));
  assert.equal(sunsetDates['PL Capital'], '2027-01-31');
  assert.equal(sunsetDates['Prof Research'], '2027-01-31');
  assert.equal(sunsetDates['BSP'], '2027-03-31');

  const todayQuests = s.dailyLogs[DEFAULT_REF_DATE].quests;
  assert.ok(todayQuests.some((q) => q.title.includes('BSW') && q.title.includes('Social Only')));
  assert.ok(todayQuests.some((q) => q.pillar === 'ai_fluency' && q.nonEssential));
});

test('validateAndNormalizeState cleanly migrates legacy v1 state to Schema Version 2', () => {
  const legacyV1 = {
    schemaVersion: 1,
    profile: { name: 'Mohnish', totalXP: 1200, level: 4, rankTitle: 'Focus Architect', theme: 'light', activeWeekParity: 'B' },
    sunsets: [{ id: 'sun_bsp', title: 'BSP', date: '2027-03-31', pillar: 'commitments', progressPct: 30, note: '' }],
    pillars: {
      vitality: { xp: 400 },
      academics: { xp: 350 },
      commitments: { xp: 250 },
      ai_fluency: { xp: 100 },
      joy_social: { xp: 100 },
    },
    monthlyArcs: [],
    weeklyMilestones: [],
    dailyLogs: {
      '2026-12-24': {
        date: '2026-12-24',
        pulse: { sleep: '8h+', mind: 'calm', energy: 'high', stressTag: 'none' },
        quests: [{ id: 'q1', title: 'Legacy DSA', tier: 'main', pillar: 'academics', xp: 75 }],
      },
    },
    scheduleTemplate: createSeedState(DEFAULT_REF_DATE).scheduleTemplate,
    agentSync: { adapterMode: 'local_bridge', serverUrl: '', history: [] },
  };

  const migrated = validateAndNormalizeState(legacyV1);
  assert.equal(migrated.schemaVersion, 2);
  assert.equal(migrated.profile.theme, 'light');
  assert.equal(migrated.profile.contextMode, 'normal');
  assert.ok(migrated.pillars.philosophy, 'missing philosophy pillar backfilled');
  assert.equal(migrated.dailyLogs['2026-12-24'].pulse.energyLevel, 'high');
  assert.equal(migrated.dailyLogs['2026-12-24'].pulse.stateWord, 'Composed');
  assert.ok(Array.isArray(migrated.calendarEvents));
  assert.ok(Array.isArray(migrated.journalEntries));
});

test('parseNaturalCapture parses quests, anchored tutorials with remindDaysBefore, flex blocks, and philosophy notes', () => {
  const p1 = parseNaturalCapture('DSA 90m tomorrow 10am #academics', '2026-12-24');
  assert.equal(p1.kind, 'quest');
  assert.equal(p1.targetDate, '2026-12-25');
  assert.equal(p1.quest.durationMin, 90);
  assert.equal(p1.quest.scheduledStart, '10:00');
  assert.equal(p1.quest.pillar, 'academics');

  const p2 = parseNaturalCapture('Extra COL1101 tutorial 2027-01-12 15:00 remind 2d', '2026-12-24');
  assert.equal(p2.kind, 'event');
  assert.equal(p2.anchored, true);
  assert.equal(p2.event.date, '2027-01-12');
  assert.equal(p2.event.startTime, '15:00');
  assert.equal(p2.event.remindDaysBefore, 2);
  assert.equal(p2.event.pillar, 'academics');
  assert.ok(p2.event.title.includes('COL1101'));

  const p3 = parseNaturalCapture('Coffee with friends 45m flex', '2026-12-24');
  assert.equal(p3.kind, 'quest');
  assert.equal(p3.anchored, false);
  assert.equal(p3.quest.durationMin, 45);
  assert.equal(p3.quest.pillar, 'joy_social');
  assert.equal(p3.quest.tier, 'side');

  const p4 = parseNaturalCapture('Read Seneca Letter 12 30m #philosophy', '2026-12-24');
  assert.equal(p4.kind, 'quest');
  assert.equal(p4.quest.durationMin, 30);
  assert.equal(p4.quest.pillar, 'philosophy');
  assert.equal(p4.quest.title, 'Read Seneca Letter 12');
});

test('applyNaturalCapture commits advance reminder event and getActiveReminders surfaces it immediately', () => {
  let s = createSeedState('2026-12-24');
  const cap = applyNaturalCapture(s, 'Extra COL1101 tutorial 2026-12-26 15:00 remind 2d', '2026-12-24');
  s = cap.state;
  assert.equal(cap.parsed.kind, 'event');

  const reminders = getActiveReminders(s, '2026-12-24');
  const match = reminders.find((r) => r.eventId === cap.created.id);
  assert.ok(match, 'reminder 2d away with remindDaysBefore=2 must surface');
  assert.equal(match.daysUntil, 2);

  // Farther event (5d away with remind 2d) should NOT surface yet
  const far = addCalendarEvent(s, {
    title: 'Far Seminar',
    date: '2026-12-29',
    startTime: '14:00',
    remindDaysBefore: 2,
    anchored: true,
  });
  s = far.state;
  const reminders2 = getActiveReminders(s, '2026-12-24');
  assert.equal(reminders2.some((r) => r.eventId === far.event.id), false);

  // Dismissing hides the reminder cleanly
  s = dismissReminder(s, cap.created.id);
  const reminders3 = getActiveReminders(s, '2026-12-24');
  assert.equal(reminders3.some((r) => r.eventId === cap.created.id), false);
});

test('applySpontaneousDetour ripples ONLY unanchored flex blocks and leaves anchored classes untouched with zero XP penalty', () => {
  const s = createSeedState('2026-12-24');
  const beforeXP = s.profile.totalXP;
  const beforeTimeline = getTimelineForDate(s, '2026-12-24');
  const anchoredBefore = beforeTimeline.filter((b) => b.anchored).map((b) => ({ id: b.id, start: b.startTime, end: b.endTime }));

  // Detour overlaps the 14:30-16:00 flex study block
  const res = applySpontaneousDetour(s, '2026-12-24', {
    title: 'Chai & Walk with Friends',
    startTime: '14:30',
    durationMin: 60,
  });

  assert.equal(res.state.profile.totalXP, beforeXP, 'zero guilt / zero XP penalty');
  assert.ok(res.shiftedBlocks.length >= 1, 'overlapping flex block should shift');
  assert.ok(res.untouchedAnchoredCount >= 3);

  const afterTimeline = getTimelineForDate(res.state, '2026-12-24');
  const anchoredAfter = afterTimeline.filter((b) => b.anchored).map((b) => ({ id: b.id, start: b.startTime, end: b.endTime }));
  assert.deepEqual(anchoredAfter, anchoredBefore, 'anchored classes/sleep must remain immutable');
  assert.ok(afterTimeline.some((b) => b.kind === 'detour' && b.title.includes('Chai')));
});

test('matchCampusGaps finds 40-100m open windows and includes quests + 20m friend debrief option', () => {
  const s = createSeedState('2026-12-24');
  const result = matchCampusGaps(s, '2026-12-24');
  assert.ok(result.gaps.length >= 2, 'weekday template should have campus gaps (11:00-12:00, 13:30-14:30, 16:00-17:00)');
  const sweetGap = result.gaps.find((g) => g.isSweetCampusGap);
  assert.ok(sweetGap, 'must identify 40-100m campus gap');
  assert.ok(sweetGap.durationMin >= 40 && sweetGap.durationMin <= 100);
  assert.ok(sweetGap.suggestedQuests.length >= 1, 'should recommend fitting quests');
  assert.equal(sweetGap.socialOption.title, '20m short debrief with a friend');
  assert.equal(sweetGap.socialOption.durationMin, 20);
});

test('computeCircadianCurve returns 24 hourly energy points with RISE phases', () => {
  const s = createSeedState('2026-12-24');
  const curve = computeCircadianCurve(s, '2026-12-24');
  assert.equal(curve.points.length, 24);
  const phases = new Set(curve.points.map((p) => p.phase));
  assert.ok(phases.has('morning_peak'));
  assert.ok(phases.has('midday_dip'));
  assert.ok(phases.has('second_wind'));
  assert.ok(phases.has('wind_down'));
  assert.ok(curve.points[10].energyPct > curve.points[15].energyPct, 'morning peak exceeds midday dip');
});

test('pragmatic sleep-debt advisory stays non-preachy on 1 short night and recommends trim on 2+ short nights', () => {
  let s = createSeedState(DEFAULT_REF_DATE);
  s = updatePulse(s, DEFAULT_REF_DATE, { sleep: '<6.5h', energyLevel: 'steady', stateWord: 'Composed' }).state;
  const oneNight = computeSleepDebtAdvisory(s, DEFAULT_REF_DATE);
  assert.equal(oneNight.status, 'advisory');
  assert.equal(oneNight.suggestTrim, false);

  const yesterday = addDaysISO(DEFAULT_REF_DATE, -1);
  s = updatePulse(s, yesterday, { sleep: '<6.5h', energyLevel: 'steady', stateWord: 'Composed' }).state;
  const twoNights = computeSleepDebtAdvisory(s, DEFAULT_REF_DATE);
  assert.equal(twoNights.status, 'trim_recommended');
  assert.equal(twoNights.suggestTrim, true);
  assert.equal(computeReadiness(s, DEFAULT_REF_DATE).tier, 'red');
});

test('2-tap Emotion & Bandwidth matrix computes capacity (100/80/60/40) and grounded Stoic guidance', () => {
  let s = createSeedState(DEFAULT_REF_DATE);
  let r1 = updatePulse(s, DEFAULT_REF_DATE, { energyLevel: 'high', stateWord: 'Sharp' });
  assert.equal(r1.readiness.capacityPct, 100);
  assert.ok(r1.readiness.stoicGuidance.length > 20);

  let r2 = updatePulse(r1.state, DEFAULT_REF_DATE, { energyLevel: 'steady', stateWord: 'Composed' });
  assert.equal(r2.readiness.capacityPct, 80);

  let r3 = updatePulse(r2.state, DEFAULT_REF_DATE, { energyLevel: 'low', stateWord: 'Restless' });
  assert.equal(r3.readiness.capacityPct, 60);

  let r4 = updatePulse(r3.state, DEFAULT_REF_DATE, { energyLevel: 'depleted', stateWord: 'Burned Out' });
  assert.equal(r4.readiness.capacityPct, 40);
  assert.equal(r4.readiness.tier, 'red');
});

test('Stoic Monochrome Swipe Deck and 60-Second Stoic Circuit Breaker log cleanly and award Philosophy XP', () => {
  assert.equal(STOIC_DECK_CARDS.length, 4);
  assert.equal(STOIC_CIRCUIT_BREAKER.totalSeconds, 60);
  assert.equal(STOIC_CIRCUIT_BREAKER.phases.length, 3);

  let s = createSeedState(DEFAULT_REF_DATE);
  const deckRes = logStoicDeckResponse(s, DEFAULT_REF_DATE, 'dichotomy_of_control', {
    inMyControl: 'Finishing 2 DSA problems cleanly',
    outsideMyControl: 'Grading curve',
  });
  s = deckRes.state;
  assert.equal(s.dailyLogs[DEFAULT_REF_DATE].stoicDeck.dichotomy_of_control.inMyControl, 'Finishing 2 DSA problems cleanly');

  const beforePhXP = s.pillars.philosophy.xp;
  const cbRes = logCircuitBreakerRun(s, DEFAULT_REF_DATE, {
    trigger: 'Back-to-back lab deadlines',
    inControl: 'Next 25m block',
    outsideControl: 'Professor timetable',
    nextAction: 'Drink water and outline problem 1',
  });
  assert.equal(cbRes.xpAwarded, 15);
  assert.equal(cbRes.state.pillars.philosophy.xp, beforePhXP + 15);
  assert.equal(cbRes.state.circuitBreakerLogs.length, 1);
});

test('Bear-style Journal CRUD, GDocs sync metadata, and Philosophy Lens breakdown work cleanly', () => {
  let s = createSeedState(DEFAULT_REF_DATE);
  const beforeCount = s.journalEntries.length;
  const beforePhXP = s.pillars.philosophy.xp;

  const added = addJournalEntry(s, {
    date: DEFAULT_REF_DATE,
    title: 'Evening Inquiry',
    body: 'Held steady through a crowded afternoon by cutting one non-essential meeting.',
    minorChanges: ['Prepare clothes for gym the night before'],
    whatBotheredMe: 'Brief impatience in mess queue',
    inMyControl: 'Using the 5 minutes to breathe instead of scrolling',
    outsideMyControl: 'Queue length',
    philosophyLenses: ['stoicism', 'buddhism'],
  });
  s = added.state;
  assert.equal(s.journalEntries.length, beforeCount + 1);
  assert.equal(s.pillars.philosophy.xp, beforePhXP + 25);

  s = updateJournalEntry(s, added.entry.id, { title: 'Evening Inquiry (Edited)' });
  assert.equal(s.journalEntries.find((e) => e.id === added.entry.id).title, 'Evening Inquiry (Edited)');

  s = markJournalSynced(s, { entryIds: [added.entry.id], gdocUrl: 'https://docs.google.com/document/d/demo' });
  assert.ok(s.journalEntries.find((e) => e.id === added.entry.id).syncedToGDocsAt);

  const stats = getPhilosophyLensStats(s);
  assert.equal(stats.totalEntries, beforeCount + 1);
  assert.ok(stats.topLens && stats.topLens.count >= 2);
  assert.ok(getDailyPhilosophyPrompt(DEFAULT_REF_DATE).quote.length > 10);

  s = deleteJournalEntry(s, added.entry.id);
  assert.equal(s.journalEntries.length, beforeCount);
});

test('Opal Focus Sanctuary logs Pomodoro/Flow sessions, distraction intercepts, and builds Shortcuts URLs', () => {
  let s = createSeedState(DEFAULT_REF_DATE);
  const beforeMin = s.profile.focusMinutesTotal;
  const res = logFocusSession(s, {
    date: DEFAULT_REF_DATE,
    mode: 'pomodoro_50',
    plannedMin: 50,
    actualMin: 50,
    questTitle: 'COL1101 Dynamic Programming',
    pillar: 'academics',
    interceptsResisted: 2,
  });
  s = res.state;
  assert.equal(s.profile.focusMinutesTotal, beforeMin + 50);
  assert.ok(res.xpAwarded >= 25);

  const intRes = logFrictionIntercept(s, DEFAULT_REF_DATE, { trigger: 'instagram_reflex', resisted: true });
  assert.equal(intRes.totalIntercepts, s.focusStats.totalIntercepts + 1);

  const url = buildShortcutUrl('QuestOS-Focus-Start', '50m DSA');
  assert.ok(url.startsWith('shortcuts://run-shortcut?name=QuestOS-Focus-Start'));
});

test('setContextMode switches Normal / Exam Crunch / Travel / Recovery and pauses only non-vitality noise', () => {
  let s = createSeedState(DEFAULT_REF_DATE);
  const exam = setContextMode(s, 'exam_crunch', DEFAULT_REF_DATE);
  assert.equal(exam.state.profile.contextMode, 'exam_crunch');
  assert.equal(exam.readiness.mainCap, 3);
  const bsw = exam.state.dailyLogs[DEFAULT_REF_DATE].quests.find((q) => q.tags.includes('bsw'));
  assert.equal(bsw.pausedByMode, 'exam_crunch');

  const rec = setContextMode(exam.state, 'recovery', DEFAULT_REF_DATE);
  assert.equal(rec.readiness.tier, 'red');
  assert.equal(rec.readiness.vitalityXpMultiplier, 1.5);
  const gym = rec.state.dailyLogs[DEFAULT_REF_DATE].quests.find((q) => q.tags.includes('gym'));
  assert.equal(gym.pausedByWellbeing, false, 'Vitality quests are never paused');
});

test('HabitKit 90-Day OLED Heatmap and Resilient Momentum Score (never snaps to 0 on 1 missed day)', () => {
  let s = createSeedState(DEFAULT_REF_DATE);
  const heatmap = computeHeatmapData(s, DEFAULT_REF_DATE, 90);
  assert.equal(heatmap.cells.length, 90);
  assert.ok(heatmap.activeDays >= 60, 'seeded 90d heatmap should look realistically active');
  assert.ok(heatmap.cells.every((c) => c.intensity >= 0 && c.intensity <= 4));

  const m1 = computeMomentumScore(s, DEFAULT_REF_DATE, 14);
  assert.ok(m1.score >= 45 && m1.score <= 100);

  // Simulate a single completely missed day tomorrow -> momentum dips gently, NEVER snaps to 0!
  const tomorrow = addDaysISO(DEFAULT_REF_DATE, 1);
  s.dailyLogs[tomorrow] = {
    date: tomorrow,
    pulse: { sleep: '7h', mind: 'okay', energy: 'medium', energyLevel: 'steady', stateWord: 'Restless', stressTag: 'none' },
    activeShield: null,
    shieldRewarded: false,
    shutdownDone: false,
    note: '',
    quests: [{ id: 'missed_q', title: 'Skipped', tier: 'main', pillar: 'academics', xp: 60, completed: false }],
  };
  const mAfterMiss = computeMomentumScore(s, tomorrow, 14);
  assert.ok(mAfterMiss.score >= 35, `resilient momentum must not snap to 0 after 1 missed day (got ${mAfterMiss.score})`);
});

test('Smart .ics importer parses RFC 5545 VEVENTs, deduplicates, and flags high-stakes reminders', () => {
  const sampleICS = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'BEGIN:VEVENT',
    'SUMMARY:COL1101 Minor Exam',
    'DTSTART:20270215T093000',
    'DTEND:20270215T110000',
    'LOCATION:LHC 101',
    'DESCRIPTION:Closed book exam',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'SUMMARY:MTL106 Lecture',
    'DTSTART;TZID=Asia/Kolkata:20270108T100000',
    'DTEND;TZID=Asia/Kolkata:20270108T110000',
    'LOCATION:LHC 325',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const parsed = parseICS(sampleICS);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].title, 'COL1101 Minor Exam');
  assert.equal(parsed[0].durationMin, 90);
  assert.equal(parsed[0].remindDaysBefore, 2);
  assert.equal(parsed[0].anchored, true);

  let s = createSeedState(DEFAULT_REF_DATE);
  const imp1 = importICSEvents(s, sampleICS);
  assert.equal(imp1.addedCount, 2);
  const imp2 = importICSEvents(imp1.state, sampleICS);
  assert.equal(imp2.addedCount, 0, 'duplicate import must deduplicate');
});

test('Camera/Image Inbox and Weekly/Daily Arc Review with scope-creep detection', () => {
  let s = createSeedState(DEFAULT_REF_DATE);
  const added = addInboxMediaItem(s, {
    filename: 'whiteboard_col1101.jpg',
    url: '/media/whiteboard_col1101.jpg',
    caption: 'Tree DP recurrence from lecture',
    date: DEFAULT_REF_DATE,
  });
  s = added.state;
  assert.equal(s.inboxMedia.length, 1);
  assert.equal(s.inboxMedia[0].status, 'pending');

  s = resolveInboxMediaItem(s, added.item.id, { status: 'discussed', agentNotes: 'Converted into DSA quest.' });
  assert.equal(s.inboxMedia[0].status, 'discussed');

  // Trigger a scope-creep flag
  s = addQuest(s, DEFAULT_REF_DATE, { title: 'Cold Outreach for Agency Client', tier: 'main', pillar: 'commitments' }).state;
  const review = computeArcReview(s, DEFAULT_REF_DATE, 'weekly');
  assert.equal(review.scopeCreepAlert, true);
  assert.ok(review.scopeCreepFlags.some((f) => f.includes('Paused/Out')));
  assert.equal(review.pillarBalance.scores.length, 6);
});

test('compileAntigravityContextMarkdown and buildNightlyAgentPrompt strictly exclude local-only stressTag', () => {
  let s = createSeedState(DEFAULT_REF_DATE);
  s = updatePulse(s, DEFAULT_REF_DATE, { stressTag: 'personal_family', mind: 'anxious' }).state;

  const ctxMd = compileAntigravityContextMarkdown(s, DEFAULT_REF_DATE);
  assert.equal(ctxMd.includes('personal_family'), false);
  assert.equal(ctxMd.includes('Personal/Family weight'), false);
  assert.ok(ctxMd.includes('Active Advance Reminders'));
  assert.ok(ctxMd.includes('Recent Bear Journal Dumps'));
  assert.ok(ctxMd.includes('Philosophy & Dharma Affinity'));

  const prompt = buildNightlyAgentPrompt(s, DEFAULT_REF_DATE);
  assert.equal(prompt.includes('personal_family'), false);
  assert.equal(prompt.includes('Personal/Family weight'), false);
  assert.equal(prompt.includes('RECOVERY-FIRST DIRECTIVE'), true);
  assert.equal(prompt.includes('questos_patch_v2'), true);
  assert.equal(prompt.includes('Stoic'), true);
});

test('readiness engine switches Green -> Amber -> Red and auto-pauses non-essential quests (v1 parity)', () => {
  let s = createSeedState(DEFAULT_REF_DATE);

  let r = computeReadiness(s, DEFAULT_REF_DATE);
  assert.equal(r.tier, 'green');
  assert.equal(r.mainCap, 4);

  let res = updatePulse(s, DEFAULT_REF_DATE, { mind: 'stretched' });
  s = res.state;
  assert.equal(res.readiness.tier, 'amber');
  assert.equal(res.readiness.mainCap, 3);
  assert.equal(res.readiness.isOverloaded, true);

  res = updatePulse(s, DEFAULT_REF_DATE, { mind: 'anxious' });
  s = res.state;
  assert.equal(res.readiness.tier, 'red');
  assert.equal(res.readiness.mainCap, 2);
  assert.equal(res.readiness.vitalityXpMultiplier, 1.5);

  const bsp = s.dailyLogs[DEFAULT_REF_DATE].quests.find((q) => q.tags.includes('bsp'));
  const ai = s.dailyLogs[DEFAULT_REF_DATE].quests.find((q) => q.pillar === 'ai_fluency');
  assert.equal(bsp.pausedByWellbeing, true);
  assert.equal(ai.pausedByWellbeing, true);

  res = updatePulse(s, DEFAULT_REF_DATE, { mind: 'calm', sleep: '8h+' });
  s = res.state;
  assert.equal(res.readiness.tier, 'green');
  const bspAfter = s.dailyLogs[DEFAULT_REF_DATE].quests.find((q) => q.tags.includes('bsp'));
  assert.equal(bspAfter.pausedByWellbeing, false);
});

test('Vitality XP earns 1.5x bonus (+60 -> +90 XP) in Red / Recovery Mode', () => {
  let s = createSeedState(DEFAULT_REF_DATE);
  s = updatePulse(s, DEFAULT_REF_DATE, { mind: 'anxious' }).state;
  const beforeXP = s.profile.totalXP;
  const gymQuest = s.dailyLogs[DEFAULT_REF_DATE].quests.find((q) => q.title.includes('Gym'));
  assert.equal(gymQuest.xp, 60);
  const toggled = toggleQuest(s, DEFAULT_REF_DATE, gymQuest.id);
  assert.equal(toggled.xpDelta, 90);
  assert.equal(toggled.state.profile.totalXP, beforeXP + 90);
});

test('toggleQuest awards and reverses cumulative XP safely without going negative', () => {
  let s = createSeedState(DEFAULT_REF_DATE);
  const beforeXP = s.profile.totalXP;
  const dsa = s.dailyLogs[DEFAULT_REF_DATE].quests.find((q) => q.title.includes('DSA'));
  const done = toggleQuest(s, DEFAULT_REF_DATE, dsa.id);
  assert.equal(done.state.profile.totalXP, beforeXP + dsa.xp);
  const undone = toggleQuest(done.state, DEFAULT_REF_DATE, dsa.id);
  assert.equal(undone.state.profile.totalXP, beforeXP);
});

test('Main Quest overload guardrail flags > cap cleanly', () => {
  let s = createSeedState(DEFAULT_REF_DATE);
  s = addQuest(s, DEFAULT_REF_DATE, {
    title: 'Extra Unplanned Task',
    tier: 'main',
    pillar: 'commitments',
    xp: 60,
  }).state;
  const r = computeReadiness(s, DEFAULT_REF_DATE);
  assert.equal(r.isOverloaded, true);
  assert.equal(r.overloadCount, 1);
});

test('Anti-Burnout Shields award +50 Discipline XP idempotently and Party Recovery adds 11 AM sleep quest', () => {
  let s = createSeedState(DEFAULT_REF_DATE);
  const beforeXP = s.profile.totalXP;
  const first = activateShield(s, DEFAULT_REF_DATE, 'party_recovery');
  assert.equal(first.xpAwarded, 50);
  assert.equal(first.state.profile.totalXP, beforeXP + 50);
  assert.ok(first.state.dailyLogs[DEFAULT_REF_DATE].quests.some((q) => q.tags.includes('party_recovery')));

  const off = activateShield(first.state, DEFAULT_REF_DATE, 'party_recovery');
  assert.equal(off.toggledOff, true);
  const second = activateShield(off.state, DEFAULT_REF_DATE, 'exam_mode');
  assert.equal(second.xpAwarded, 0);
  assert.equal(second.state.profile.totalXP, beforeXP + 50);
});

test('Slipped friction tags feed Radar diagnostics (6 pillars, consistency, time slots, leaks)', () => {
  let s = createSeedState(DEFAULT_REF_DATE);
  const q = s.dailyLogs[DEFAULT_REF_DATE].quests.find((x) => !x.completed);
  s = markQuestSlipped(s, DEFAULT_REF_DATE, q.id, 'over_scoped', 'Too big for 1 slot');

  const consistency = computeRollingConsistency(s, DEFAULT_REF_DATE, 7);
  assert.ok(consistency.score >= 0 && consistency.score <= 100);
  assert.equal(consistency.daysLogged, 7);

  const balance = computePillarBalance(s, DEFAULT_REF_DATE, 7);
  assert.equal(balance.scores.length, 6);

  const timeEff = computeTimeOfDayEfficiency(s, DEFAULT_REF_DATE, 14);
  assert.equal(timeEff.slots.length, 5);

  const leaks = computeFrictionLeaks(s, DEFAULT_REF_DATE, 14);
  assert.ok(leaks.some((l) => l.id === 'over_scoped' && l.count >= 2));
});

test('Sunset countdowns compute exact days left from 2026-12-24', () => {
  const s = createSeedState('2026-12-24');
  const countdowns = Object.fromEntries(computeSunsetCountdowns(s, '2026-12-24').map((x) => [x.title, x.daysLeft]));
  assert.equal(countdowns['PL Capital'], 38);
  assert.equal(countdowns['Prof Research'], 38);
  assert.equal(countdowns['BSP'], 97);
});

test('questos_patch_v1 backward compatibility + questos_patch_v2 full apply & rollback work end-to-end', () => {
  const s = createSeedState(DEFAULT_REF_DATE);

  // 1. Test legacy questos_patch_v1
  const v1Text = `\`\`\`json\n{\n  "schema": "questos_patch_v1",\n  "targetDate": "2026-12-25",\n  "coachNote": "Keep tomorrow crisp.",\n  "setShield": "protected_night",\n  "addQuests": [{ "title": "DSA Sliding Window", "tier": "main", "pillar": "academics", "xp": 75, "timeSlot": "morning_lhc", "durationMin": 60, "tags": ["dsa"] }],\n  "updateMilestones": [{ "id": "ms_dsa", "delta": 1 }]\n}\n\`\`\``;
  const parsedV1 = extractPatchJSON(v1Text);
  assert.equal(validateQuestOSPatch(parsedV1, s).valid, true);
  const appV1 = applyQuestOSPatch(s, parsedV1);
  assert.ok(appV1.state.dailyLogs['2026-12-25'].quests.some((q) => q.title === 'DSA Sliding Window'));
  const rolledV1 = rollbackLastPatch(appV1.state);
  assert.equal(rolledV1.dailyLogs['2026-12-25'], undefined);

  // 2. Test questos_patch_v2 with calendar event, detour, journal, context mode, sunset, UI prefs
  const v2Patch = {
    schema: 'questos_patch_v2',
    targetDate: '2026-12-24',
    coachNote: 'Exam prep mode.',
    setContextMode: 'exam_crunch',
    addCalendarEvents: [
      { title: 'Extra Quiz Prep Tutorial', date: '2026-12-26', startTime: '16:00', durationMin: 60, anchored: true, remindDaysBefore: 2, pillar: 'academics' },
    ],
    logDetours: [{ title: 'Quick Canteen Chai', startTime: '14:30', durationMin: 30 }],
    addJournalEntries: [
      { title: 'Agent-Synced Note', body: 'Stayed calm during schedule change.', minorChanges: ['Mute chat until noon'], philosophyLenses: ['stoicism'] },
    ],
    updateSunsets: [{ id: 'sun_bsp', progressPct: 35 }],
    updateUiPreferences: { theme: 'light' },
  };
  assert.equal(validateQuestOSPatch(v2Patch, s).valid, true);
  const appV2 = applyQuestOSPatch(s, v2Patch);
  assert.equal(appV2.state.profile.contextMode, 'exam_crunch');
  assert.equal(appV2.state.profile.theme, 'light');
  assert.equal(appV2.state.sunsets.find((x) => x.id === 'sun_bsp').progressPct, 35);
  assert.ok(appV2.state.calendarEvents.some((e) => e.title === 'Extra Quiz Prep Tutorial'));
  assert.ok(appV2.state.journalEntries.some((j) => j.title === 'Agent-Synced Note'));

  // Full rollback restores EVERY mutated v2 slice
  const rolledV2 = rollbackLastPatch(appV2.state);
  assert.equal(rolledV2.profile.contextMode, 'normal');
  assert.equal(rolledV2.profile.theme, 'dark');
  assert.equal(rolledV2.sunsets.find((x) => x.id === 'sun_bsp').progressPct, 20);
  assert.equal(rolledV2.calendarEvents.some((e) => e.title === 'Extra Quiz Prep Tutorial'), false);
  assert.equal(rolledV2.journalEntries.some((j) => j.title === 'Agent-Synced Note'), false);
});

test('validateQuestOSPatch rejects malformed schema, invalid dates, and unknown context modes', () => {
  const s = createSeedState(DEFAULT_REF_DATE);
  const bad = validateQuestOSPatch({
    schema: 'wrong_v9',
    targetDate: 'not-a-date',
    setContextMode: 'hyper_burnout',
    addQuests: [{}],
  }, s);
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.length >= 4);
});

test('schedule clock shift preserves 8h sleep floor and clamps at +-120m', () => {
  let s = createSeedState(DEFAULT_REF_DATE);
  const origSleep = s.scheduleTemplate.weekA.mon.find((x) => x.kind === 'sleep');
  assert.equal(origSleep.start, '23:45');
  assert.equal(origSleep.end, '07:45');

  s = shiftScheduleClock(s, 60);
  const shiftedSleep = s.scheduleTemplate.weekA.mon.find((x) => x.kind === 'sleep');
  assert.equal(shiftedSleep.start, '00:45');
  assert.equal(shiftedSleep.end, '08:45');
  assert.equal(s.profile.clockShiftMinutes, 60);

  s = shiftScheduleClock(s, 180);
  assert.equal(s.profile.clockShiftMinutes, 120);
});

test('storage.js migrates v1 localStorage record to v2 and JSON export/import round-trips cleanly', () => {
  const mem = new Map();
  globalThis.localStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
  };

  const legacy = createSeedState(DEFAULT_REF_DATE);
  legacy.schemaVersion = 1;
  legacy.profile.totalXP = 3333;
  mem.set(LEGACY_STORAGE_KEY, JSON.stringify(legacy));

  const mig = migrateLocalStorageIfNeeded();
  assert.equal(mig.migrated, true);
  assert.equal(mig.state.schemaVersion, 2);
  assert.equal(mig.state.profile.totalXP, 3333);
  assert.ok(mem.has(STORAGE_KEY));

  delete globalThis.localStorage;

  const s = createSeedState(DEFAULT_REF_DATE);
  const json = exportStateJSON(s);
  const imported = parseImportedJSON(json);
  assert.deepEqual(validateAndNormalizeState(imported).sunsets, s.sunsets);
  assert.equal(imported.profile.totalXP, s.profile.totalXP);
});

test('mergeStates preserves concurrent Mac + iPhone edits without losing quests, detours, journals, events, or progress', () => {
  const base = createSeedState(DEFAULT_REF_DATE);

  // Mac edits: completes DSA quest, adds a journal entry, advances BSP sunset, adds a Mac calendar event
  let mac = toggleQuest(base, DEFAULT_REF_DATE, 't_m3').state;
  mac = addJournalEntry(mac, {
    id: 'jr_mac_only',
    date: DEFAULT_REF_DATE,
    title: 'Mac Morning Dump',
    body: 'Cleaned COL1101 trees before noon.',
    philosophyLenses: ['stoicism'],
  }).state;
  mac = addCalendarEvent(mac, {
    id: 'ev_mac_only',
    title: 'Mac Added Lab',
    date: '2026-12-27',
    startTime: '11:00',
    remindDaysBefore: 1,
  }).state;
  mac.sunsets.find((x) => x.id === 'sun_bsp').progressPct = 42;
  mac.weeklyMilestones.find((m) => m.id === 'ms_dsa').current = 6.5;
  mac.profile.updatedAt = '2026-12-24T18:00:00.000Z';

  // iPhone edits concurrently: completes Gym quest, adds a quest, logs a spontaneous detour, adds a journal entry, switches mode
  let iphone = toggleQuest(base, DEFAULT_REF_DATE, 't_v2').state;
  iphone = addQuest(iphone, DEFAULT_REF_DATE, {
    id: 'q_iphone_only',
    title: 'Quick Walk After Mess',
    tier: 'side',
    pillar: 'vitality',
    xp: 25,
  }).state;
  iphone = applySpontaneousDetour(iphone, DEFAULT_REF_DATE, {
    title: 'iPhone Chai Detour',
    startTime: '15:00',
    durationMin: 30,
  }).state;
  iphone = addJournalEntry(iphone, {
    id: 'jr_iphone_only',
    date: DEFAULT_REF_DATE,
    title: 'iPhone Evening Note',
    body: 'Kept composure during unplanned detour.',
    philosophyLenses: ['vedanta_gita'],
  }).state;
  iphone = addInboxMediaItem(iphone, {
    id: 'img_iphone_1',
    filename: 'notice.jpg',
    url: '/media/notice.jpg',
    caption: 'Exam room allocation',
  }).state;
  iphone.profile.contextMode = 'exam_crunch';
  iphone.profile.updatedAt = '2026-12-24T19:00:00.000Z';

  const merged = mergeStates(mac, iphone);

  // Newer profile wins contextMode
  assert.equal(merged.profile.contextMode, 'exam_crunch');
  // Both devices' quest completions and additions survive
  const todayQuests = merged.dailyLogs[DEFAULT_REF_DATE].quests;
  assert.equal(todayQuests.find((q) => q.id === 't_m3').completed, true, 'Mac quest completion preserved');
  assert.equal(todayQuests.find((q) => q.id === 't_v2').completed, true, 'iPhone quest completion preserved');
  assert.ok(todayQuests.some((q) => q.id === 'q_iphone_only'), 'iPhone added quest preserved');
  // Both journals survive
  assert.ok(merged.journalEntries.some((j) => j.id === 'jr_mac_only'));
  assert.ok(merged.journalEntries.some((j) => j.id === 'jr_iphone_only'));
  // Both Mac event and iPhone detour + media survive
  assert.ok(merged.calendarEvents.some((e) => e.id === 'ev_mac_only'));
  assert.ok(merged.dailyLogs[DEFAULT_REF_DATE].detours.some((d) => d.title === 'iPhone Chai Detour'));
  assert.ok(merged.inboxMedia.some((m) => m.id === 'img_iphone_1'));
  // Higher sunset & milestone progress preserved
  assert.equal(merged.sunsets.find((x) => x.id === 'sun_bsp').progressPct, 42);
  assert.equal(merged.weeklyMilestones.find((m) => m.id === 'ms_dsa').current, 6.5);
});

test('cloud_sync.js UTF-8 base64, pair URL (?pair= and #pair=), config isolation, and mocked pull/push/409 retry', async () => {
  assert.equal(SYNC_CFG_KEY, 'quest_os_sync_cfg_v1');
  assert.equal(DEFAULT_SYNC_REPO, 'mohnishbansaliitd-projects/quest-os-data');
  assert.equal(DEFAULT_SYNC_FILE, 'quest-os-state.json');

  // UTF-8 Base64 round-trip with Unicode
  const sampleUnicode = 'QuestOS — ₹0 sync · धर्म & Stoicism';
  assert.equal(decodeBase64UTF8(encodeBase64UTF8(sampleUnicode)), sampleUnicode);

  // Device pair URL round-trip (?pair= and #pair=)
  const cfg = { repo: DEFAULT_SYNC_REPO, file: DEFAULT_SYNC_FILE, token: 'github_pat_test_1234567890', deviceName: 'Mac' };
  const pairUrl = buildDevicePairURL('https://mohnishbansaliitd-projects.github.io/quest-os/', cfg);
  assert.ok(pairUrl.startsWith('https://mohnishbansaliitd-projects.github.io/quest-os/?pair='));
  const parsedFromFull = parseDevicePairParams(pairUrl);
  assert.equal(parsedFromFull.repo, DEFAULT_SYNC_REPO);
  assert.equal(parsedFromFull.token, cfg.token);
  assert.equal(parsedFromFull.file, DEFAULT_SYNC_FILE);

  const hashUrl = pairUrl.replace('?pair=', '#pair=');
  const parsedFromHash = parseDevicePairParams(hashUrl);
  assert.equal(parsedFromHash.token, cfg.token);

  // Config lives strictly in SYNC_CFG_KEY and never leaks into state JSON
  const mem = new Map();
  globalThis.localStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
  };
  saveSyncConfig(cfg);
  assert.equal(isSyncConfigured(getSyncConfig()), true);

  const localState = createSeedState(DEFAULT_REF_DATE);
  assert.equal(exportStateJSON(localState).includes(cfg.token), false, 'PAT must never appear in state backup');

  // Mock fetch: first PUT returns HTTP 409 conflict, retry pulls updated remote & succeeds with 200
  const remoteStateV1 = addQuest(createSeedState(DEFAULT_REF_DATE), DEFAULT_REF_DATE, {
    id: 'q_remote_v1',
    title: 'Remote Quest 1',
    tier: 'side',
    pillar: 'philosophy',
  }).state;
  const remoteStateV2 = addQuest(remoteStateV1, DEFAULT_REF_DATE, {
    id: 'q_remote_v2',
    title: 'Remote Quest 2 (post-409)',
    tier: 'side',
    pillar: 'academics',
  }).state;

  const origFetch = globalThis.fetch;
  let getCalls = 0;
  let putCalls = 0;
  let pushedPayload = null;
  globalThis.fetch = async (_url, opts = {}) => {
    if (opts.method === 'GET') {
      getCalls += 1;
      const bodyState = getCalls === 1 ? remoteStateV1 : remoteStateV2;
      return {
        ok: true,
        status: 200,
        json: async () => ({
          sha: getCalls === 1 ? 'sha_1' : 'sha_2',
          content: encodeBase64UTF8(JSON.stringify(bodyState)),
        }),
      };
    }
    if (opts.method === 'PUT') {
      putCalls += 1;
      if (putCalls === 1) {
        return { ok: false, status: 409, json: async () => ({ message: 'SHA mismatch' }) };
      }
      const parsedBody = JSON.parse(opts.body);
      pushedPayload = JSON.parse(decodeBase64UTF8(parsedBody.content));
      return { ok: true, status: 200, json: async () => ({ content: { sha: 'sha_3' } }) };
    }
    throw new Error('Unexpected fetch');
  };

  try {
    const res = await syncNow(localState, cfg);
    assert.equal(res.status, 'synced');
    assert.equal(getCalls, 2, 'should re-pull after 409 conflict');
    assert.equal(putCalls, 2, 'should retry push once after 409');
    assert.ok(pushedPayload.dailyLogs[DEFAULT_REF_DATE].quests.some((q) => q.id === 'q_remote_v2'));
    assert.ok(getSyncConfig().lastSyncAt, 'lastSyncAt updated after sync');
  } finally {
    globalThis.fetch = origFetch;
    clearSyncConfig();
    delete globalThis.localStorage;
  }
});

test('qr.js generates valid ISO/IEC 18004 matrix and crisp white-backed SVG for pair URLs', () => {
  const pairUrl = buildDevicePairURL('https://mohnishbansaliitd-projects.github.io/quest-os/', {
    repo: DEFAULT_SYNC_REPO,
    token: 'github_pat_demo_token_xyz',
  });
  const matrix = generateQRMatrix(pairUrl);
  assert.ok(matrix.length >= 21 && (matrix.length - 17) % 4 === 0, 'valid QR matrix dimension');
  assert.equal(matrix[0][0], 1, 'top-left finder corner dark');
  assert.equal(matrix[0][matrix.length - 1], 1, 'top-right finder corner dark');
  assert.equal(matrix[matrix.length - 1][0], 1, 'bottom-left finder corner dark');

  const svg = renderQRSVG(pairUrl, 240);
  assert.ok(svg.startsWith('<svg '));
  assert.ok(svg.includes('fill="#FFFFFF"'), 'must include white quiet zone background for dark mode scanning');
  assert.ok(svg.includes('<path d="M'));
  assert.ok(svg.endsWith('</svg>'));
});

test('v4 quest priorities, concrete objectives, immutable helpers, and CRDT merge', () => {
  const s = createSeedState(DEFAULT_REF_DATE);
  const quests = s.dailyLogs[DEFAULT_REF_DATE].quests;
  const dsa = quests.find((q) => q.title.includes('COL1101 / DSA'));
  const pl = quests.find((q) => q.title.includes('PL Capital Deliverable'));
  const prof = quests.find((q) => q.title.includes('Prof Research Block'));
  const bsp = quests.find((q) => q.title.includes('BSP Head-Start'));
  const gym = quests.find((q) => q.title.includes('Gym / Mobility 60m'));
  const sleep = quests.find((q) => q.title.includes('8h Sleep Floor'));
  const bsw = quests.find((q) => q.title.includes('BSW Friends Hangout'));
  const ai = quests.find((q) => q.title.includes('Practical AI Micro-Read'));
  const bear = quests.find((q) => q.title.includes('Evening Bear Dump'));

  assert.equal(dsa.priority, 'p1');
  assert.equal(pl.priority, 'p2');
  assert.equal(prof.priority, 'p2');
  assert.equal(bsp.priority, 'p2');
  assert.equal(gym.priority, 'p3');
  assert.equal(bear.priority, 'p3');
  assert.equal(bsw.priority, 'p3');
  assert.equal(ai.priority, 'p3');
  assert.equal(sleep.priority, 'p3');

  assert.equal(dsa.objectives.length, 3);
  assert.equal(dsa.objectives[0].done, true);
  assert.equal(dsa.objectives[1].deadline, DEFAULT_REF_DATE);
  assert.equal(pl.objectives.length, 2);
  assert.equal(gym.objectives.length, 2);

  // Immutable toggle
  const tog = toggleQuestObjective(s, DEFAULT_REF_DATE, dsa.id, dsa.objectives[1].id);
  assert.equal(tog.objective.done, true);
  assert.equal(dsa.objectives[1].done, false, 'original state must remain unmutated');

  // Add objective to quest
  const added = addQuestObjective(tog.state, DEFAULT_REF_DATE, pl.id, {
    title: 'Double-check DCF sensitivity table',
    deadline: '2026-12-26',
  });
  assert.equal(added.quest.objectives.length, 3);
  assert.equal(added.objective.deadline, '2026-12-26');

  // Add objective to pillar (existing quest)
  const pAdded = addPillarObjective(added.state, DEFAULT_REF_DATE, 'academics', { title: 'Revise Dijkstra' });
  assert.equal(pAdded.quest.id, dsa.id);
  assert.equal(pAdded.quest.objectives.length, 4);

  // Add objective to pillar when no quest exists for it -> creates one
  const emptyDay = addDaysISO(DEFAULT_REF_DATE, 10);
  const pCreated = addPillarObjective(pAdded.state, emptyDay, 'commitments', { title: 'Draft BSP outline' });
  assert.equal(pCreated.quest.pillar, 'commitments');
  assert.equal(pCreated.quest.objectives[0].title, 'Draft BSP outline');

  // Set priority
  const prio = setQuestPriority(pCreated.state, DEFAULT_REF_DATE, gym.id, 'p1');
  assert.equal(prio.quest.priority, 'p1');

  // Merge: union objectives by id, OR-merge done, preserve newer priority
  let mac = toggleQuestObjective(s, DEFAULT_REF_DATE, dsa.id, dsa.objectives[2].id).state;
  mac = addQuestObjective(mac, DEFAULT_REF_DATE, dsa.id, { title: 'Mac-only objective' }).state;
  mac.profile.updatedAt = '2026-12-24T17:00:00.000Z';

  let iphone = setQuestPriority(s, DEFAULT_REF_DATE, dsa.id, 'p2').state;
  iphone = addQuestObjective(iphone, DEFAULT_REF_DATE, dsa.id, { title: 'iPhone-only objective' }).state;
  iphone.profile.updatedAt = '2026-12-24T19:00:00.000Z';

  const merged = mergeStates(mac, iphone);
  const mergedDsa = merged.dailyLogs[DEFAULT_REF_DATE].quests.find((q) => q.id === dsa.id);
  assert.equal(mergedDsa.priority, 'p2', 'newer priority wins');
  assert.equal(mergedDsa.objectives.find((o) => o.id === dsa.objectives[2].id).done, true, 'done OR-merged');
  assert.ok(mergedDsa.objectives.some((o) => o.title === 'Mac-only objective'));
  assert.ok(mergedDsa.objectives.some((o) => o.title === 'iPhone-only objective'));
});

test('v4 vacation mode free blocks filter template classes through 2027-01-04 and keep manual events/detours', () => {
  assert.equal(VACATION_UNTIL_ISO, '2027-01-04');
  let s = createSeedState(DEFAULT_REF_DATE);
  // Add a manual anchored event and detour on 2026-12-24
  s = addCalendarEvent(s, {
    title: 'Manual Mentor Call',
    date: DEFAULT_REF_DATE,
    startTime: '10:00',
    durationMin: 60,
    anchored: true,
    kind: 'meeting',
    source: 'manual',
  }).state;
  s = applySpontaneousDetour(s, DEFAULT_REF_DATE, {
    title: 'Chai Break',
    startTime: '12:00',
    durationMin: 45,
  }).state;

  const vac = getVacationFreeBlocks(s, DEFAULT_REF_DATE);
  assert.equal(vac.isVacation, true);
  assert.equal(vac.vacationUntil, '2027-01-04');
  assert.equal(vac.daysUntilClasses, 11);
  assert.equal(vac.anchors.some((b) => b.source === 'template' && b.kind === 'class'), false);
  assert.ok(vac.anchors.some((b) => b.kind === 'sleep'));
  assert.ok(vac.anchors.some((b) => b.kind === 'vitality'));
  assert.ok(vac.anchors.some((b) => b.title === 'Manual Mentor Call'));
  assert.ok(vac.anchors.some((b) => b.kind === 'detour' && b.title === 'Chai Break'));
  assert.ok(vac.freeBlocks.length >= 1);
  assert.ok(vac.freeBlocks.every((g) => g.durationMin >= 45 && g.startMin >= 480 && g.endMin <= 1350));

  // After vacation ends, rigid template classes stay in anchors
  const postVac = getVacationFreeBlocks(s, '2027-01-05');
  assert.equal(postVac.isVacation, false);
  assert.equal(postVac.daysUntilClasses, 0);
  assert.ok(postVac.anchors.some((b) => b.source === 'template' && b.kind === 'class'));
});

test('v4 priority rings compute 7d hours excluding sleep quests and 4-day weeklyBars', () => {
  const s = createSeedState(DEFAULT_REF_DATE);
  const res = computePriorityRings(s, DEFAULT_REF_DATE);
  assert.equal(res.rings.length, 3);
  assert.deepEqual(res.rings.map((r) => r.id), ['dsa', 'commitments', 'vitality']);
  assert.deepEqual(res.rings.map((r) => r.shortLabel), ['DSA', 'CMT', 'GYM']);
  assert.deepEqual(res.rings.map((r) => r.hoursTarget), [9, 10, 6]);
  assert.ok(res.rings.every((r) => r.hoursDone > 0 && r.pct >= 0 && r.pct <= 100));
  assert.ok(res.totalHours > 0);
  assert.equal(res.rings[0].topObjective, 'Solve 2 Tree DP problems');
  assert.equal(res.rings[1].topObjective, 'Polish valuation summary slides');
  assert.equal(res.rings[2].topObjective, 'Upper strength compound lifts');

  assert.equal(res.weeklyBars.length, 4);
  assert.equal(res.weeklyBars[3].date, DEFAULT_REF_DATE);
  assert.equal(res.weeklyBars[3].isToday, true);
  assert.ok(res.weeklyBars.every((b) => b.total >= 0 && b.total <= 8));

  // Completing an 8h sleep quest must NOT inflate Vitality ring hours
  const beforeVit = res.rings[2].hoursDone;
  const fresh = addQuest(s, DEFAULT_REF_DATE, {
    title: 'Extra 8h Sleep Nap',
    tier: 'vitality',
    pillar: 'vitality',
    durationMin: 480,
    completed: true,
    tags: ['sleep'],
  }).state;
  const afterRes = computePriorityRings(fresh, DEFAULT_REF_DATE);
  assert.equal(afterRes.rings[2].hoursDone, beforeVit);
});

test('v4 sanctuary worlds, gita bubbles, reading session, and Antigravity session brief', () => {
  assert.equal(SANCTUARY_WORLDS.length, 4);
  assert.deepEqual(
    SANCTUARY_WORLDS.map((w) => w.id),
    ['seeded_clearing', 'sunlit_grove', 'terrace_homestead', 'sacred_valley']
  );
  assert.equal(GITA_WISDOM_BUBBLES.length, 6);
  assert.deepEqual(
    GITA_WISDOM_BUBBLES.map((b) => b.id),
    ['karma_2_47', 'steadfast_2_56', 'warrior_3_30', 'mastery_6_5', 'fearless_16_1', 'equanimity_2_48']
  );
  const emojiRegex = /\p{Extended_Pictographic}/u;
  for (const b of GITA_WISDOM_BUBBLES) {
    assert.ok(b.label && b.ref && b.chapterTag && b.verse && b.highlight && b.understanding && b.strengthAction);
    assert.equal(emojiRegex.test(JSON.stringify(b)), false);
  }

  let s = createSeedState(DEFAULT_REF_DATE);
  assert.equal(s.profile.sanctuaryWorld, null);
  const prog = computeSanctuaryProgress(s, DEFAULT_REF_DATE);
  assert.equal(prog.worlds.length, 4);
  assert.ok(prog.tendedToday >= 1);
  assert.ok(prog.totalTended >= prog.tendedToday);
  assert.equal(prog.activeWorldId, prog.unlockedWorldId);

  const sw = setSanctuaryWorld(s, 'terrace_homestead');
  assert.equal(sw.world.shortName, 'Homestead');
  assert.equal(computeSanctuaryProgress(sw.state, DEFAULT_REF_DATE).activeWorldId, 'terrace_homestead');
  assert.throws(() => setSanctuaryWorld(s, 'nonexistent_realm'));

  // Normalize preserves valid sanctuaryWorld and strips invalid
  const normValid = validateAndNormalizeState(sw.state);
  assert.equal(normValid.profile.sanctuaryWorld, 'terrace_homestead');
  const badClone = JSON.parse(JSON.stringify(sw.state));
  badClone.profile.sanctuaryWorld = 'invalid_id';
  assert.equal(validateAndNormalizeState(badClone).profile.sanctuaryWorld, null);

  // Reading session CRUD + merge
  assert.equal(s.readingSession.title, 'Meditations · Marcus Aurelius');
  const rUpd = updateReadingSession(s, {
    addMinutes: 20,
    addPages: 12,
    addArticle: 'Seneca On Shortness of Life Notes',
  });
  assert.equal(rUpd.readingSession.minutesToday, 45);
  assert.equal(rUpd.readingSession.pageCurrent, 76);
  assert.ok(rUpd.readingSession.articles.includes('Seneca On Shortness of Life Notes'));

  const merged = mergeStates(sw.state, rUpd.state);
  assert.ok(merged.readingSession.articles.includes('Seneca On Shortness of Life Notes'));
  assert.equal(merged.readingSession.minutesToday, 45);

  // Session brief strictly excludes stressTag
  let briefState = updatePulse(rUpd.state, DEFAULT_REF_DATE, { stressTag: 'personal_family' }).state;
  briefState = setSanctuaryWorld(briefState, 'sunlit_grove').state;
  const brief = buildAntigravitySessionBrief(briefState, DEFAULT_REF_DATE);
  assert.equal(brief.includes('personal_family'), false);
  assert.equal(brief.includes('Personal/Family weight'), false);
  assert.ok(brief.includes('Context Mode'));
  assert.ok(brief.includes('Vacation Status'));
  assert.ok(brief.includes('### P1'));
  assert.ok(brief.includes('### P2'));
  assert.ok(brief.includes('### P3'));
  assert.ok(brief.includes('Solve 2 Tree DP problems'));
  assert.ok(brief.includes('Priority Rings'));
  assert.ok(brief.includes('Reading Session'));
  assert.ok(brief.includes('Sunlit Grove'));
});

test('hygiene: zero raw emojis across core engine JS files', () => {
  const emojiRegex = /\p{Extended_Pictographic}/u;
  for (const rel of [
    '../src/model.js',
    '../src/agent_bridge.js',
    '../src/storage.js',
    '../src/audio.js',
    '../src/cloud_sync.js',
    '../src/qr.js',
    '../src/sanctuary_3d.js',
  ]) {
    const content = fs.readFileSync(path.resolve(__dirname, rel), 'utf8');
    assert.equal(emojiRegex.test(content), false, `Raw emoji found in ${rel}`);
  }
});

test('v5 farmhouse sanctuary care loop: water crops, feed barn, nurture family hearth & CRDT merge', () => {
  let s = createSeedState(DEFAULT_REF_DATE);
  const startXP = s.profile.totalXP;
  const f0 = computeFarmhouseStatus(s, DEFAULT_REF_DATE);
  assert.ok(f0.waterAvailable >= 2);
  assert.ok(f0.feedAvailable >= 2);
  assert.ok(f0.heartsAvailable >= 2);
  assert.equal(f0.animals.length, 5);
  assert.ok(f0.animals.some((a) => a.id === 'chickens' && a.unlocked));
  assert.ok(f0.animals.some((a) => a.id === 'chestnut_horse' && a.unlocked));

  // Water crops (+15 XP)
  const wRes = waterSanctuaryPlants(s, DEFAULT_REF_DATE);
  assert.equal(wRes.ok, true);
  assert.equal(wRes.xpAwarded, 15);
  assert.equal(wRes.state.sanctuaryCare.cropsWatered, 1);
  assert.equal(wRes.status.waterAvailable, f0.waterAvailable - 1);
  assert.equal(wRes.state.profile.totalXP, startXP + 15);
  s = wRes.state;

  // Feed barn horses & chickens (+15 XP)
  const fRes = feedSanctuaryAnimals(s, DEFAULT_REF_DATE);
  assert.equal(fRes.ok, true);
  assert.equal(fRes.xpAwarded, 15);
  assert.equal(fRes.state.sanctuaryCare.animalsFed, 1);
  assert.equal(fRes.status.unlockedHorses, 2, 'feeding barn unlocks Dappled Stallion');
  s = fRes.state;

  // Nurture family hearth (+20 XP)
  const hRes = nurtureFamilyHearth(s, DEFAULT_REF_DATE);
  assert.equal(hRes.ok, true);
  assert.equal(hRes.xpAwarded, 20);
  assert.equal(hRes.state.sanctuaryCare.hearthTended, 1);
  assert.equal(hRes.state.profile.totalXP, startXP + 50);

  // Depleting water returns ok: false with helpful hint
  let drained = hRes.state;
  for (let i = 0; i < 20; i++) {
    const r = waterSanctuaryPlants(drained, DEFAULT_REF_DATE);
    if (!r.ok) {
      assert.ok(r.reason.includes('Study Session'));
      break;
    }
    drained = r.state;
  }

  // CRDT merge takes max care counts across devices
  const mac = waterSanctuaryPlants(createSeedState(DEFAULT_REF_DATE), DEFAULT_REF_DATE).state;
  const iphone = feedSanctuaryAnimals(createSeedState(DEFAULT_REF_DATE), DEFAULT_REF_DATE).state;
  const merged = mergeStates(mac, iphone);
  assert.equal(merged.sanctuaryCare.cropsWatered, 1);
  assert.equal(merged.sanctuaryCare.animalsFed, 1);
});

test('v6 tree growth starts at Stage 1 Seedling and advances through Stages 2..5 with farmhouse companions', () => {
  let s = createSeedState(DEFAULT_REF_DATE);

  // Stage 1: Seedling (0..39 pts on seed state)
  const g1 = computeTreeGrowth(s, DEFAULT_REF_DATE);
  assert.equal(g1.stage, 1);
  assert.equal(g1.stageName, 'Seedling');
  assert.ok(g1.points >= 0 && g1.points < 40, `Expected seed tree points < 40, got ${g1.points}`);
  assert.equal(g1.nextStageName, 'Sapling');
  assert.equal(g1.stages.length, 5);

  const f0 = computeFarmhouseStatus(s, DEFAULT_REF_DATE);
  assert.equal(f0.animals.length, 5);
  assert.ok(Array.isArray(f0.companions), 'companions array must exist');
  assert.ok(f0.companions.some((c) => /dog/i.test(c.name) && c.count >= 2), 'companions must include Farm Dogs');
  assert.ok(f0.companions.some((c) => /cat/i.test(c.name) && c.count >= 2), 'companions must include Homestead Cats');
  assert.ok(f0.companions.some((c) => /horse/i.test(c.name) && c.count >= 3), 'companions must include Pasture Horses');

  // Stage 2: Sapling (40..89 pts) via focus sessions (+15 each)
  while (computeTreeGrowth(s, DEFAULT_REF_DATE).points < 40) {
    s = logFocusSession(s, {
      date: DEFAULT_REF_DATE,
      mode: 'pomodoro_25',
      plannedMin: 25,
      actualMin: 25,
      questTitle: 'Tree growth focus block',
      pillar: 'academics',
    }).state;
  }
  const g2 = computeTreeGrowth(s, DEFAULT_REF_DATE);
  assert.equal(g2.stage, 2);
  assert.equal(g2.stageName, 'Sapling');
  assert.equal(g2.nextStageName, 'Young Tree');

  // Stage 3: Young Tree (90..149 pts) via completing quests (+10 each) and care
  const openQuests = s.dailyLogs[DEFAULT_REF_DATE].quests.filter((q) => !q.completed);
  for (const q of openQuests) {
    if (computeTreeGrowth(s, DEFAULT_REF_DATE).points >= 90) break;
    s = toggleQuest(s, DEFAULT_REF_DATE, q.id).state;
  }
  while (computeTreeGrowth(s, DEFAULT_REF_DATE).points < 90) {
    const w = waterSanctuaryPlants(s, DEFAULT_REF_DATE);
    assert.equal(w.ok, true);
    s = w.state;
  }
  const g3 = computeTreeGrowth(s, DEFAULT_REF_DATE);
  assert.equal(g3.stage, 3);
  assert.equal(g3.stageName, 'Young Tree');
  assert.equal(g3.nextStageName, 'Blossom Tree');

  // Stage 4: Blossom Tree (150..219 pts) via watering, feeding, and hearth care
  while (computeTreeGrowth(s, DEFAULT_REF_DATE).points < 150) {
    const w = waterSanctuaryPlants(s, DEFAULT_REF_DATE);
    if (w.ok) {
      s = w.state;
      continue;
    }
    const f = feedSanctuaryAnimals(s, DEFAULT_REF_DATE);
    if (f.ok) {
      s = f.state;
      continue;
    }
    const h = nurtureFamilyHearth(s, DEFAULT_REF_DATE);
    if (h.ok) {
      s = h.state;
      continue;
    }
    s = logFocusSession(s, {
      date: DEFAULT_REF_DATE,
      mode: 'pomodoro_25',
      plannedMin: 25,
      actualMin: 25,
      questTitle: 'Blossom focus block',
      pillar: 'academics',
    }).state;
  }
  const g4 = computeTreeGrowth(s, DEFAULT_REF_DATE);
  assert.equal(g4.stage, 4);
  assert.equal(g4.stageName, 'Blossom Tree');
  assert.equal(g4.nextStageName, 'Ancient Great Tree');

  // Stage 5: Ancient Great Tree (220+ pts) via continued focus & care
  while (computeTreeGrowth(s, DEFAULT_REF_DATE).points < 220) {
    const w = waterSanctuaryPlants(s, DEFAULT_REF_DATE);
    if (w.ok) {
      s = w.state;
      continue;
    }
    const f = feedSanctuaryAnimals(s, DEFAULT_REF_DATE);
    if (f.ok) {
      s = f.state;
      continue;
    }
    const h = nurtureFamilyHearth(s, DEFAULT_REF_DATE);
    if (h.ok) {
      s = h.state;
      continue;
    }
    s = logFocusSession(s, {
      date: DEFAULT_REF_DATE,
      mode: 'pomodoro_50',
      plannedMin: 50,
      actualMin: 50,
      questTitle: 'Ancient tree focus block',
      pillar: 'academics',
    }).state;
  }
  const g5 = computeTreeGrowth(s, DEFAULT_REF_DATE);
  assert.equal(g5.stage, 5);
  assert.equal(g5.stageName, 'Ancient Great Tree');
  assert.equal(g5.nextStageName, null);
  assert.equal(g5.pointsToNext, 0);
  assert.equal(g5.stageProgressPct, 100);
  assert.equal(g5.overallPct, 100);
});
