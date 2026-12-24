/**
 * QuestOS v2 — Universal AI-Agent Bridge, Antigravity Sync & Extensible AgentAdapter
 *
 * PRIVACY GUARANTEE:
 * `pulse.stressTag` is stored strictly locally on device and MUST NEVER be
 * included in `buildNightlyAgentPrompt()` or external context payloads.
 */

import {
  CONTEXT_MODE_MAP,
  addDaysISO,
  compileAntigravityContextMarkdown,
  computeFrictionLeaks,
  computeMomentumScore,
  computeReadiness,
  computeRollingConsistency,
  computeSunsetCountdowns,
  computeTimeOfDayEfficiency,
  getActiveReminders,
  getPhilosophyLensStats,
  getTimelineForDate,
  todayISO,
} from './model.js';

/**
 * Extract a JSON object from raw pasted text or ```json fenced code blocks.
 */
export function extractPatchJSON(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    throw new Error('Paste a JSON patch first.');
  }
  const trimmed = rawText.trim();

  try {
    return JSON.parse(trimmed);
  } catch {
    // Fall through to fenced block or brace extraction
  }

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    try {
      return JSON.parse(fenceMatch[1].trim());
    } catch {
      throw new Error('Found a code block, but its contents are not valid JSON.');
    }
  }

  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    try {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
    } catch {
      throw new Error('Could not parse JSON object from the pasted text.');
    }
  }

  throw new Error('No valid JSON object found.');
}

/**
 * Build the 1-tap Nightly AI Agent Prompt (works with Antigravity, ChatGPT, Claude, Gemini).
 * Grounded Stoic & Existentialist lens + Bear journal + philosophy reflection.
 * Explicitly excludes local-only `pulse.stressTag`.
 */
export function buildNightlyAgentPrompt(state, dateISO = todayISO()) {
  const tomorrowISO = addDaysISO(dateISO, 1);
  const log = state.dailyLogs?.[dateISO];
  const readiness = computeReadiness(state, dateISO);
  const consistency = computeRollingConsistency(state, dateISO, 7);
  const momentum = computeMomentumScore(state, dateISO, 14);
  const frictionLeaks = computeFrictionLeaks(state, dateISO, 14);
  const timeEff = computeTimeOfDayEfficiency(state, dateISO, 14);
  const sunsets = computeSunsetCountdowns(state, dateISO);
  const reminders = getActiveReminders(state, dateISO);
  const tomorrowTimeline = getTimelineForDate(state, tomorrowISO);
  const phStats = getPhilosophyLensStats(state);
  const recentJournals = (state.journalEntries || []).slice(0, 2);

  const safePulseSummary = `Sleep: ${readiness.sleep} (${readiness.sleepDebtAdvisory.label}) | Bandwidth: ${readiness.energyLevel}/${readiness.stateWord} (~${readiness.capacityPct}%)`;

  const todayQuests = (log?.quests || []).map((q) => {
    const status = q.completed
      ? 'DONE'
      : q.pausedByWellbeing
        ? 'PAUSED(recovery)'
        : q.pausedByShield
          ? `PAUSED(${q.pausedByShield})`
          : q.pausedByMode
            ? `PAUSED(${q.pausedByMode})`
            : q.slipped
              ? `SLIPPED(${q.frictionTag || 'unknown'})`
              : 'OPEN';
    return `- [${q.id}] (${q.tier}/${q.pillar}/${q.timeSlot}/${q.durationMin}m) ${q.title} -> ${status}`;
  });

  const activeArc = (state.monthlyArcs || []).find((a) => a.status === 'active') || state.monthlyArcs?.[0];
  const milestones = (state.weeklyMilestones || []).map(
    (m) => `- [${m.id}] ${m.title}: ${m.current}/${m.target} ${m.unit}`
  );
  const sunsetLines = sunsets.map(
    (s) => `- ${s.title}: ${s.date} (${s.daysLeft} days left, ${s.progressPct}% done)`
  );
  const reminderLines = reminders.length
    ? reminders.map((r) => `- ${r.urgencyLabel}: ${r.title} (${r.date} ${r.startTime})`)
    : ['- None active today.'];

  const tomorrowLines = tomorrowTimeline.length
    ? tomorrowTimeline.map((b) => `- ${b.startTime}-${b.endTime} [${b.anchored ? 'ANCHORED' : 'FLEX'}] ${b.title}`)
    : ['- Open day'];

  const journalLines = recentJournals.length
    ? recentJournals.flatMap((j) => [
        `- [${j.date}] ${j.title}: ${j.body.slice(0, 220)}${j.body.length > 220 ? '...' : ''}`,
        j.minorChanges.length ? `  Minor changes: ${j.minorChanges.join(' | ')}` : '',
        j.whatBotheredMe ? `  Friction/Bothered: ${j.whatBotheredMe}` : '',
        j.inMyControl ? `  In control: ${j.inMyControl}` : '',
        j.philosophyLenses.length ? `  Lenses: ${j.philosophyLenses.join(', ')}` : '',
      ].filter(Boolean))
    : ['- No recent journal entries.'];

  const leakLines = frictionLeaks.length
    ? frictionLeaks.map((l) => `- ${l.label}: ${l.count}x`).join('\n')
    : '- None logged in the last 14 days.';

  const slotLines = timeEff.slots
    .filter((s) => s.total > 0)
    .map((s) => `- ${s.label}: ${s.pct}% (${s.completed}/${s.total}, ${s.slipped} slips)`)
    .join('\n') || '- Insufficient data yet.';

  const topLensLine = phStats.topLens
    ? `${phStats.topLens.name} (${phStats.topLens.count} entries, ${phStats.topLens.sharePct}%)`
    : 'Exploring Stoicism, Existentialism & Bhagavad Gita / Vedanta';

  return [
    `You are my grounded, Stoic & Existentialist QuestOS planning partner (IITD Sem 4).`,
    `Speak directly and clearly — zero coddling therapy-speak, zero guilt, sharp structural thinking.`,
    `Help me run my 5-minute nightly shutdown for ${dateISO} and shape a realistic, flexible plan for ${tomorrowISO}.`,
    ``,
    `## Operating Guardrails (Non-Negotiable)`,
    `- 8h sleep floor (pragmatic: 1 short night = steady caution, 2+ = trim), Gym 4x/wk, Protected Wed after 5 PM, alt-weekend Debating.`,
    `- BSW is social-only (0h admin/politics). BnC <=1h/wk. Agency & campus politics are PAUSED/OUT.`,
    `- Context Mode: ${CONTEXT_MODE_MAP[readiness.contextMode]?.label || 'Normal'}`,
    `- Readiness Tier: ${readiness.label} (${readiness.reasons.join('; ') || 'balanced'})`,
    `- Directive: ${readiness.agentDirective}`,
    `- Main Quest Cap for ${tomorrowISO}: max ${readiness.mainCap} Main Quests.`,
    ``,
    `## Telemetry & Momentum (local stress tag strictly excluded)`,
    `- Pulse (${dateISO}): ${safePulseSummary}`,
    `- Active Shield: ${log?.activeShield || 'none'}`,
    `- Resilient 14d Momentum: ${momentum.score}/100 (${momentum.trend}, ${momentum.activeDays14d}/14 active days)`,
    `- Rolling 7d Consistency: ${consistency.score}% (${consistency.shieldedDays} shielded days)`,
    `- Top Philosophy Lens: ${topLensLine}`,
    `- Level: Lv.${state.profile?.level || 1} (${state.profile?.rankTitle || 'Initiate'})`,
    ``,
    `## Active Advance Reminders`,
    ...reminderLines,
    ``,
    `## Today's Quests (${dateISO})`,
    todayQuests.length ? todayQuests.join('\n') : '- None logged.',
    ``,
    `## Recent Bear Journal & Philosophy Notes`,
    ...journalLines,
    ``,
    `## Top Friction Leaks (14d)`,
    leakLines,
    ``,
    `## Time-of-Day Efficiency (14d)`,
    slotLines,
    ``,
    `## Active Season Arc & Hard Sunsets`,
    `- Arc: ${activeArc ? `${activeArc.title} (${activeArc.range})` : 'None'}`,
    ...sunsetLines,
    ``,
    `## Weekly Milestones`,
    ...milestones,
    ``,
    `## Tomorrow's Hybrid Timeline (${tomorrowISO} · Week ${state.profile?.activeWeekParity || 'A'})`,
    ...tomorrowLines,
    ``,
    `## Required Output`,
    `1. Give me a crisp 3-sentence Stoic/Existentialist reflection on today (what was in my control, 1-2 minor compounding adjustments for tomorrow).`,
    `2. Output a single valid JSON block matching questos_patch_v2 (backward-compatible with questos_patch_v1):`,
    '```json',
    `{`,
    `  "schema": "questos_patch_v2",`,
    `  "targetDate": "${tomorrowISO}",`,
    `  "coachNote": "Crisp Stoic focus note for tomorrow",`,
    `  "setContextMode": null,`,
    `  "setShield": null,`,
    `  "addQuests": [`,
    `    {`,
    `      "title": "Concise quest title",`,
    `      "tier": "vitality | main | side",`,
    `      "pillar": "vitality | academics | commitments | philosophy | ai_fluency | joy_social",`,
    `      "xp": 75,`,
    `      "timeSlot": "morning_lhc | post_gym | evening | night | weekend",`,
    `      "durationMin": 60,`,
    `      "tags": ["dsa"],`,
    `      "nonEssential": false`,
    `    }`,
    `  ],`,
    `  "addCalendarEvents": [],`,
    `  "logDetours": [],`,
    `  "addJournalEntries": [],`,
    `  "updateQuests": [],`,
    `  "deferQuests": [],`,
    `  "removeQuestIds": [],`,
    `  "updateMilestones": [],`,
    `  "updateSunsets": []`,
    `}`,
    '```',
  ].join('\n');
}

/* --------------------------------------------------------------------------
 * Extensible AgentAdapter Registry & Local Bridge API
 * -------------------------------------------------------------------------- */

const adapterRegistry = new Map();

export class ManualPromptAdapter {
  constructor(config = {}) {
    this.id = 'manual_prompt';
    this.label = 'Universal Prompt Copy (Any AI)';
    this.config = config;
  }

  buildPrompt(state, dateISO) {
    return buildNightlyAgentPrompt(state, dateISO);
  }

  buildContextMarkdown(state, dateISO) {
    return compileAntigravityContextMarkdown(state, dateISO);
  }

  parseResponse(rawText) {
    return extractPatchJSON(rawText);
  }
}

export class LocalBridgeAdapter {
  constructor(config = {}) {
    this.id = 'local_bridge';
    this.label = 'Local Workspace Bridge (server.py + MCP)';
    this.baseUrl = String(config.serverUrl || '').replace(/\/+$/, '');
  }

  endpoint(path) {
    return this.baseUrl ? `${this.baseUrl}${path}` : path;
  }

  async health() {
    const res = await fetch(this.endpoint('/api/health'), { cache: 'no-store' });
    if (!res.ok) throw new Error(`Bridge health check failed (${res.status})`);
    return res.json();
  }

  async pullState() {
    const res = await fetch(this.endpoint('/api/state'), { cache: 'no-store' });
    if (!res.ok) throw new Error(`Failed to fetch state (${res.status})`);
    return res.json();
  }

  async pushState(state) {
    const res = await fetch(this.endpoint('/api/state'), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state),
    });
    if (!res.ok) throw new Error(`Failed to save state (${res.status})`);
    return res.json();
  }

  async applyPatch(patch) {
    const res = await fetch(this.endpoint('/api/patch'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (!res.ok) {
      const msg = await res.text().catch(() => '');
      throw new Error(msg || `Patch rejected (${res.status})`);
    }
    return res.json();
  }

  async rollback() {
    const res = await fetch(this.endpoint('/api/rollback'), { method: 'POST' });
    if (!res.ok) throw new Error(`Rollback failed (${res.status})`);
    return res.json();
  }

  async uploadInboxImage({ filename, mimeType = 'image/jpeg', dataBase64, caption = '', date = todayISO() }) {
    if (!filename || !dataBase64) {
      throw new Error('Image filename and base64 payload are required.');
    }
    const res = await fetch(this.endpoint('/api/upload-image'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename, mimeType, dataBase64, caption, date }),
    });
    if (!res.ok) {
      const msg = await res.text().catch(() => '');
      throw new Error(msg || `Image upload failed (${res.status})`);
    }
    return res.json();
  }

  async syncJournalToGDocs() {
    const res = await fetch(this.endpoint('/api/journal/sync-gdocs'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    if (!res.ok) {
      const msg = await res.text().catch(() => '');
      throw new Error(msg || `Journal Google Docs sync failed (${res.status})`);
    }
    return res.json();
  }

  async fetchWidgetSnapshot() {
    const res = await fetch(this.endpoint('/api/widget'), { cache: 'no-store' });
    if (!res.ok) throw new Error(`Failed to fetch widget snapshot (${res.status})`);
    return res.json();
  }

  async fetchAntigravityContext() {
    const res = await fetch(this.endpoint('/api/context'), { cache: 'no-store' });
    if (!res.ok) throw new Error(`Failed to fetch Antigravity context (${res.status})`);
    return res.json();
  }
}

export async function uploadInboxImage(payload, serverUrl = '') {
  const adapter = new LocalBridgeAdapter({ serverUrl });
  return adapter.uploadInboxImage(payload);
}

export async function syncJournalToGDocs(serverUrl = '') {
  const adapter = new LocalBridgeAdapter({ serverUrl });
  return adapter.syncJournalToGDocs();
}

export async function fetchWidgetSnapshot(serverUrl = '') {
  const adapter = new LocalBridgeAdapter({ serverUrl });
  return adapter.fetchWidgetSnapshot();
}

export async function fetchAntigravityContext(serverUrl = '') {
  const adapter = new LocalBridgeAdapter({ serverUrl });
  return adapter.fetchAntigravityContext();
}

export function registerAdapter(id, factory) {
  adapterRegistry.set(id, factory);
}

export function createAgentAdapter(mode = 'local_bridge', config = {}) {
  if (adapterRegistry.has(mode)) {
    return adapterRegistry.get(mode)(config);
  }
  if (mode === 'manual_prompt') return new ManualPromptAdapter(config);
  return new LocalBridgeAdapter(config);
}

export function listAdapterModes() {
  return [
    { id: 'local_bridge', label: 'Live Local Bridge (server.py + MCP)' },
    { id: 'manual_prompt', label: 'Universal Prompt Handoff (Antigravity / ChatGPT / Claude / Gemini)' },
    ...Array.from(adapterRegistry.keys()).map((id) => ({ id, label: id })),
  ];
}
