/**
 * QuestOS v4 — Application Controller, Event Wiring & Living Sanctuary Engine
 * Golden-Hour Amber × Oxblood × Liquid Glass × Alto's Odyssey Dusk
 */

import { icon } from './icons.js';
import {
  CONTEXT_MODE_MAP,
  DAY_KEYS,
  GITA_WISDOM_BUBBLES,
  QUEST_PRIORITIES,
  SANCTUARY_WORLDS,
  STOIC_DECK_CARDS,
  STOIC_PROMPTS,
  addCalendarEvent,
  addDaysISO,
  addInboxMediaItem,
  addJournalEntry,
  addPillarObjective,
  addQuest,
  addQuestObjective,
  addScheduleSlot,
  applyNaturalCapture,
  applyQuestOSPatch,
  applySpontaneousDetour,
  buildAntigravitySessionBrief,
  compileAntigravityContextMarkdown,
  computeFarmhouseStatus,
  computePriorityRings,
  computeSanctuaryProgress,
  createSeedState,
  deleteCalendarEvent,
  deleteJournalEntry,
  deleteQuest,
  deleteScheduleSlot,
  dismissReminder,
  ensureDayLog,
  feedSanctuaryAnimals,
  formatWeekdayDate,
  getDailyPhilosophyPrompt,
  getDayKeyFromISO,
  getVacationFreeBlocks,
  importICSEvents,
  incrementMilestone,
  isDayCleared,
  logCircuitBreakerRun,
  logFocusSession,
  logFrictionIntercept,
  logStoicDeckResponse,
  markJournalSynced,
  markNightlyShutdownDone,
  markQuestSlipped,
  minutesToTime,
  nurtureFamilyHearth,
  resolveInboxMediaItem,
  rollbackLastPatch,
  setContextMode,
  setQuestPriority,
  setSanctuaryWorld,
  setWeekParity,
  shiftScheduleClock,
  summarizePatch,
  timeToMinutes,
  todayISO,
  toggleQuest,
  toggleQuestObjective,
  updateJournalEntry,
  updatePulse,
  updateQuest,
  updateReadingSession,
  updateScheduleSlot,
  updateSunsetProgress,
  validateQuestOSPatch,
  waterSanctuaryPlants,
} from './model.js';
import {
  LocalBridgeAdapter,
  buildNightlyAgentPrompt,
  extractPatchJSON,
  syncJournalToGDocs,
  uploadInboxImage,
} from './agent_bridge.js';
import {
  DEFAULT_SYNC_FILE,
  DEFAULT_SYNC_REPO,
  buildDevicePairURL,
  clearSyncConfig,
  getSyncConfig,
  isSyncConfigured,
  parseDevicePairParams,
  saveSyncConfig,
  syncNow,
} from './cloud_sync.js';
import {
  downloadBackup,
  loadBridgeConfig,
  loadLocalState,
  parseImportedJSON,
  saveBridgeConfig,
  saveLocalState,
  syncWithLocalBridge,
} from './storage.js';
import {
  playBreathCue,
  playDayCleared,
  playFocusBell,
  playQuestComplete,
  playRankUp,
  playSoftTap,
} from './audio.js';
import { createSanctuaryDepthEngine } from './sanctuary_depth.js';
import {
  renderAddEventSheet,
  renderAddPillarObjectiveSheet,
  renderAddQuestSheet,
  renderAddSlotSheet,
  renderArcsView,
  renderCapturePreviewHTML,
  renderCircuitBreakerSheet,
  renderContextModeSheet,
  renderDetourSheet,
  renderFocusView,
  renderFreeBlockSlotSheet,
  renderImageUploadSheet,
  renderMindsetView,
  renderShutdownSheet,
  renderSlipSheet,
  renderSystemView,
  renderTodayView,
  renderWorldHudHTML,
} from './components.js';

const VALID_TABS = new Set(['today', 'focus', 'mindset', 'arcs', 'system']);

const refDate = todayISO();
let state = loadLocalState(refDate);
if (state.profile?.contextMode && state.profile.contextMode !== 'normal' && CONTEXT_MODE_MAP[state.profile.contextMode]) {
  state = setContextMode(state, state.profile.contextMode, refDate).state;
}
const bridgeCfg = loadBridgeConfig();

const bridge = {
  online: false,
  serverUrl: bridgeCfg.serverUrl || '',
};

const initialCloudCfg = getSyncConfig();
const cloud = {
  config: initialCloudCfg,
  status: isSyncConfigured(initialCloudCfg) ? 'synced' : 'local',
  lastSyncAt: initialCloudCfg?.lastSyncAt || null,
  message: '',
  debounceId: null,
  inFlight: false,
};

const ui = {
  activeTab: 'today',
  todaySlide: 0,
  activeObjectiveQuestId: null,
  activeGitaId: GITA_WISDOM_BUBBLES[0]?.id || 'karma_2_47',
  openFocusPicker: false,
  arcsWorldRevealed: false,
  worldViewMode: '3d', // 'depth' | '3d'
  activeWorldZone: 'overview',
  treePreviewStage: null,
  sidePanelCollapsed: false,
  mobileWorldOpen: false,
  captureDraft: '',
  stoicDeckIndex: 0,
  stoicDeckDraft: {},
  promptIndex: Math.max(
    0,
    STOIC_PROMPTS.findIndex((p) => p.id === getDailyPhilosophyPrompt(refDate).id)
  ),
  journalDraft: createBlankJournalDraft(),
  gdocsSyncNote: '',
  reviewPeriod: 'weekly',
  selectedDay: getDayKeyFromISO(refDate),
  patchDraft: '',
  cloudDraft: null,
  showPairQR: false,
  pendingImage: null,
  activeSheet: null,
  // Progressive-disclosure drawers (all collapsed by default)
  openTodayCheckin: false,
  openTodayDeck: false,
  openTodayFullTimeline: false,
  openTodayPaused: false,
  openFocusIos: false,
  openFocusHistory: false,
  openMindsetReading: false,
  openMindsetReflections: false,
  openJournalPrompt: false,
  openJournalStructure: false,
  openJournalArchive: false,
  openJournalAffinity: false,
  openJournalMedia: false,
  openArcsDrawers: { more: false },
  systemSection: null,
};

const focus = {
  mode: 'pomodoro_50',
  plannedMin: 50,
  remainingSec: 50 * 60,
  elapsedSec: 0,
  running: false,
  questId: '',
  questTitle: '',
  pillar: 'academics',
  interceptsThisSession: 0,
  timerId: null,
};

const breaker = {
  secondsLeft: 60,
  running: false,
  inMyControl: '',
  outsideMyControl: '',
  nextAction: '',
  timerId: null,
};

let activeBgLayer = 'a';
let activeBgWorldId = 'seeded_clearing';
let swipeStartX = null;
let carouselAnimating = false;
let depthEngine = null;
let sanctuary3D = null;
let sanctuary3DLoading = false;

function createBlankJournalDraft() {
  return {
    id: null,
    date: refDate,
    title: '',
    body: '',
    changeOne: '',
    changeTwo: '',
    whatBotheredMe: '',
    inMyControl: '',
    outsideMyControl: '',
    philosophyLenses: ['stoicism'],
  };
}

function isMuted() {
  return Boolean(state.profile?.soundMuted);
}

function commitState(result) {
  if (result && result.state && result.state.profile) {
    state = result.state;
  } else if (result && result.profile && result.dailyLogs) {
    state = result;
  }
  return result;
}

function getShareableBaseUrl() {
  if (typeof window !== 'undefined' && window.location && window.location.href) {
    return window.location.href.split('?')[0].split('#')[0];
  }
  return 'https://mohnishbansaliitd-projects.github.io/quest-os/';
}

function resolveTabBackdropWorld() {
  if (state.profile?.sanctuaryWorld) return state.profile.sanctuaryWorld;
  if (ui.activeTab === 'focus') return 'sunlit_grove';
  if (ui.activeTab === 'arcs') return 'terrace_homestead';
  return 'seeded_clearing';
}

function getSanctuaryMetrics() {
  const ringData = computePriorityRings(state, refDate);
  const progress = computeSanctuaryProgress(state, refDate);
  const farm = computeFarmhouseStatus(state, refDate);
  const byId = Object.fromEntries((ringData.rings || []).map((r) => [r.id, r]));
  return {
    dsaPct: byId.dsa?.pct ?? 60,
    commitmentsPct: byId.commitments?.pct ?? 55,
    vitalityPct: byId.vitality?.pct ?? 80,
    tendedToday: progress.tendedToday || 1,
    chapterIndex: progress.chapterIndex ?? 2,
    cropHydrationPct: farm.cropHydrationPct,
    cropStage: farm.cropStage,
    unlockedHorses: farm.unlockedHorses,
    unlockedSheep: farm.unlockedSheep,
    chickenCount: farm.chickenCount,
    familyLevel: farm.familyLevel,
    hearthWarmth: farm.familyLovePct,
    treeStage: farm.treeGrowth?.stage ?? 1,
    treePoints: farm.treeGrowth?.points ?? 0,
    treeStageProgress: farm.treeGrowth?.stageProgressPct ?? 0,
    treePreviewStage: ui.treePreviewStage,
  };
}

function isDesktopSideBySide() {
  return typeof window !== 'undefined' && window.innerWidth >= 768;
}

function getDesktopPanelOffsetPx() {
  if (!isDesktopSideBySide() || ui.sidePanelCollapsed) return 0;
  return window.innerWidth >= 1100 ? 440 : 386;
}

function isInteractiveWorldVisible() {
  if (isDesktopSideBySide()) return true;
  return Boolean(ui.mobileWorldOpen || (ui.activeTab === 'arcs' && ui.arcsWorldRevealed && ui.worldViewMode === '3d'));
}

function renderWorldHud() {
  const stage = document.getElementById('world-stage-hud');
  const topEl = document.getElementById('world-top-hud');
  const inspEl = document.getElementById('world-inspector-slot');
  if (!stage || !topEl || !inspEl) return;

  const show = isInteractiveWorldVisible();
  stage.hidden = !show;
  if (!show) return;

  const { topBarHtml, inspectorHtml } = renderWorldHudHTML({
    state,
    refDate,
    focus,
    ui,
    isDesktop: isDesktopSideBySide(),
  });
  topEl.innerHTML = topBarHtml;
  inspEl.innerHTML = inspectorHtml;
}

function initDepthEngine() {
  if (depthEngine) return depthEngine;
  const canvas = document.getElementById('sanctuary-depth-canvas');
  const backdrop = document.getElementById('sanctuary-backdrop');
  if (!canvas) return null;
  try {
    const engine = createSanctuaryDepthEngine(canvas);
    if (engine && engine.ok) {
      depthEngine = engine;
      if (backdrop) backdrop.classList.add('has-depth-webgl');
    } else {
      depthEngine = { ok: false };
    }
  } catch {
    depthEngine = { ok: false };
  }
  return depthEngine;
}

function disposeSanctuary3D() {
  sanctuary3DLoading = false;
  if (sanctuary3D) {
    try {
      sanctuary3D.dispose();
    } catch {}
    sanctuary3D = null;
  }
  const overlay = document.getElementById('sanctuary-3d-overlay');
  if (overlay) {
    overlay.hidden = true;
    overlay.innerHTML = '';
  }
  const statusEl = document.getElementById('sanctuary-3d-status');
  if (statusEl) statusEl.hidden = true;
  if (depthEngine && depthEngine.ok && !isInteractiveWorldVisible()) {
    depthEngine.resume();
  }
}

async function enterSanctuary3D() {
  const overlay = document.getElementById('sanctuary-3d-overlay');
  const statusEl = document.getElementById('sanctuary-3d-status');
  if (!overlay) return;
  if (sanctuary3D) {
    overlay.hidden = false;
    sanctuary3D.setSidePanelOffset(getDesktopPanelOffsetPx());
    sanctuary3D.updateMetrics(getSanctuaryMetrics());
    return;
  }
  if (sanctuary3DLoading) return;
  sanctuary3DLoading = true;
  overlay.hidden = false;
  if (statusEl) {
    statusEl.textContent = 'Loading 3D Farmhouse...';
    statusEl.hidden = false;
  }
  if (depthEngine && depthEngine.ok) depthEngine.pause();

  try {
    const { mountSanctuary3D } = await import('./sanctuary_3d.js');
    if (!isInteractiveWorldVisible()) {
      sanctuary3DLoading = false;
      overlay.hidden = true;
      if (statusEl) statusEl.hidden = true;
      if (depthEngine && depthEngine.ok) depthEngine.resume();
      return;
    }
    const ctrl = await mountSanctuary3D(overlay, {
      glbUrl: './assets/models/sanctuary_island.glb',
      stateMetrics: getSanctuaryMetrics(),
      theme: state.profile?.theme === 'light' ? 'light' : 'dark',
      onSelectZone: (zoneId) => {
        ui.activeWorldZone = zoneId || 'overview';
        playSoftTap(isMuted());
        renderWorldHud();
      },
    });
    if (!isInteractiveWorldVisible()) {
      ctrl.dispose();
      sanctuary3DLoading = false;
      overlay.hidden = true;
      if (statusEl) statusEl.hidden = true;
      if (depthEngine && depthEngine.ok) depthEngine.resume();
      return;
    }
    sanctuary3D = ctrl;
    sanctuary3D.setSidePanelOffset(getDesktopPanelOffsetPx());
    if (ui.activeWorldZone && ui.activeWorldZone !== 'overview') {
      sanctuary3D.focusZone(ui.activeWorldZone);
    }
    sanctuary3DLoading = false;
    if (statusEl) statusEl.hidden = true;
  } catch (err) {
    sanctuary3DLoading = false;
    if (statusEl) statusEl.hidden = true;
    overlay.hidden = true;
    if (!isDesktopSideBySide()) {
      ui.mobileWorldOpen = false;
      ui.worldViewMode = 'depth';
    }
    if (depthEngine && depthEngine.ok) depthEngine.resume();
    renderWorldHud();
    showToast('3D Farmhouse unavailable — switched to Depth Cinema.');
  }
}

function syncWorldViewControls() {
  renderWorldHud();
}

function syncSanctuaryBackdrop() {
  const backdrop = document.getElementById('sanctuary-backdrop');
  const layerWrap = document.getElementById('sanctuary-layer-wrap');
  const imgA = document.getElementById('sanctuary-img-a');
  const imgB = document.getElementById('sanctuary-img-b');
  if (!backdrop || !imgA || !imgB) return;

  const targetWorldId = resolveTabBackdropWorld();
  const world = SANCTUARY_WORLDS.find((w) => w.id === targetWorldId) || SANCTUARY_WORLDS[0];
  const depthUrl = world.image.replace(/\.jpg$/, '_depth.jpg');
  const desktopWorld = isDesktopSideBySide();
  const mobileWorld = !desktopWorld && Boolean(ui.mobileWorldOpen || (ui.activeTab === 'arcs' && ui.arcsWorldRevealed));
  const worldActive = desktopWorld || mobileWorld;
  const theme = state.profile?.theme === 'light' ? 'light' : 'dark';

  backdrop.dataset.tab = ui.activeTab;
  backdrop.dataset.world = world.id;

  const parallaxX = ui.activeTab === 'today' ? -(ui.todaySlide * 14) : 0;
  const scaleVal = mobileWorld ? 1 : 1.06;
  if (layerWrap) {
    layerWrap.style.transform = `translateX(${parallaxX}px) scale(${scaleVal})`;
  }

  document.body.classList.toggle('is-desktop-world', desktopWorld);
  document.body.classList.toggle('is-panel-collapsed', desktopWorld && Boolean(ui.sidePanelCollapsed));
  document.body.classList.toggle('is-mobile-world', mobileWorld);
  document.body.classList.toggle('is-world-revealed', mobileWorld);
  syncWorldViewControls();

  // Drive Path B WebGL1 Depth Parallax ONLY when 3D Farmhouse World is NOT active
  if (!worldActive) {
    const engine = initDepthEngine();
    if (engine && engine.ok) {
      const progress = computeSanctuaryProgress(state, refDate);
      engine.setWorld(world.id, world.image, depthUrl);
      engine.setTheme(theme);
      engine.setRevealed(false);
      engine.setSwipeOffset(ui.activeTab === 'today' ? (ui.todaySlide - 1) * 0.55 : 0);
      engine.setIntensity(Math.min(1, Math.max(0.22, (progress.tendedToday || 1) / 5)));
      engine.resume();
    }
  } else if (depthEngine && depthEngine.ok) {
    depthEngine.pause();
  }

  // Keep fallback <img> layers in sync
  if (world.id !== activeBgWorldId) {
    const incoming = activeBgLayer === 'a' ? imgB : imgA;
    const outgoing = activeBgLayer === 'a' ? imgA : imgB;
    incoming.src = world.image;
    incoming.classList.add('is-active');
    outgoing.classList.remove('is-active');
    activeBgLayer = activeBgLayer === 'a' ? 'b' : 'a';
    activeBgWorldId = world.id;
  }

  // Mount or update interactive 3D Minecraft Farmhouse World
  if (worldActive) {
    if (sanctuary3D) {
      sanctuary3D.setTheme(theme);
      sanctuary3D.updateMetrics(getSanctuaryMetrics());
      sanctuary3D.setSidePanelOffset(getDesktopPanelOffsetPx());
    } else {
      enterSanctuary3D();
    }
  } else if (sanctuary3D || sanctuary3DLoading) {
    disposeSanctuary3D();
  }
}

async function runCloudSync({ silent = false } = {}) {
  const cfg = getSyncConfig() || cloud.config;
  if (!isSyncConfigured(cfg) || cloud.inFlight) return;
  cloud.config = cfg;
  cloud.inFlight = true;
  cloud.status = 'syncing';
  cloud.message = 'Syncing with private GitHub repo...';
  updateTopChrome();
  if (ui.activeTab === 'system') renderView();

  try {
    const res = await syncNow(state, cfg);
    if (res.status === 'synced') {
      if (res.mergedState) {
        state = res.mergedState;
        saveLocalState(state);
      }
      cloud.config = getSyncConfig() || cfg;
      cloud.status = 'synced';
      cloud.lastSyncAt = res.syncedAt || new Date().toISOString();
      cloud.message = '';
      if (!silent) showToast('Synced with private GitHub repo.');
    } else if (res.status === 'offline') {
      cloud.status = 'offline';
      cloud.message = 'Offline — edits saved locally and will sync when back online.';
      if (!silent) showToast('Offline — saved locally.');
    } else {
      cloud.status = 'error';
      cloud.message = res.message || 'Cloud sync failed.';
      if (!silent) showToast(cloud.message);
    }
  } catch (err) {
    cloud.status = 'offline';
    cloud.message = err?.message || 'Cloud sync unavailable — saved locally.';
    if (!silent) showToast(cloud.message);
  } finally {
    cloud.inFlight = false;
    renderView();
  }
}

function scheduleCloudAutoPush() {
  if (!isSyncConfigured(cloud.config)) return;
  if (cloud.debounceId) clearTimeout(cloud.debounceId);
  cloud.debounceId = setTimeout(() => {
    cloud.debounceId = null;
    runCloudSync({ silent: true });
  }, 2500);
}

function persist({ syncRemote = false } = {}) {
  state.profile.updatedAt = new Date().toISOString();
  saveLocalState(state);
  if (syncRemote && bridge.online) {
    const adapter = new LocalBridgeAdapter({ serverUrl: bridge.serverUrl });
    adapter.pushState(state).catch(() => {});
  }
  if (syncRemote && isSyncConfigured(cloud.config)) {
    scheduleCloudAutoPush();
  }
}

/* --------------------------------------------------------------------------
 * Toast & Subtle Micro-FX
 * -------------------------------------------------------------------------- */

function showToast(message) {
  const wrap = document.getElementById('toast-wrap');
  if (!wrap) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  wrap.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(6px)';
    el.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
    setTimeout(() => el.remove(), 220);
  }, 2800);
}

function spawnXpFloat(label, x, y) {
  const layer = document.getElementById('fx-layer');
  if (!layer) return;
  const el = document.createElement('span');
  el.className = 'fx-float';
  el.textContent = label;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 950);
}

async function copyToClipboard(text, successMsg = 'Copied to clipboard.') {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    showToast(successMsg);
    return true;
  } catch {
    showToast('Copy unavailable in this browser context.');
    return false;
  }
}

/* --------------------------------------------------------------------------
 * Chrome, Theme & Full Render
 * -------------------------------------------------------------------------- */

function applyTheme() {
  const theme = state.profile?.theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', theme);
  const themeBtn = document.getElementById('theme-btn');
  if (themeBtn) {
    themeBtn.innerHTML = icon(theme === 'dark' ? 'sun' : 'moon', 14);
    themeBtn.title = theme === 'dark' ? 'Switch to Are.na Warm Paper Light' : 'Switch to Living Sanctuary Dark';
  }
}

function updateTopChrome() {
  const dateEl = document.getElementById('top-date');
  if (dateEl) {
    dateEl.textContent = formatWeekdayDate(refDate).toUpperCase();
  }

  const activeMode = CONTEXT_MODE_MAP[state.profile?.contextMode] ? state.profile.contextMode : 'normal';
  const modeMeta = CONTEXT_MODE_MAP[activeMode] || CONTEXT_MODE_MAP.normal;
  const vac = getVacationFreeBlocks(state, refDate);
  const modeBtn = document.getElementById('context-mode-trigger');
  const modeDot = document.getElementById('top-mode-dot');
  const modeLbl = document.getElementById('top-mode-label');
  const modeChev = document.getElementById('top-mode-chevron');
  if (modeBtn) modeBtn.dataset.mode = activeMode;
  if (modeDot) modeDot.dataset.mode = activeMode;
  if (modeLbl) modeLbl.textContent = activeMode === 'normal' && vac.isVacation ? 'Vacation' : modeMeta.shortLabel;
  if (modeChev) modeChev.innerHTML = icon('chevron-down', 11);

  const syncIcon = document.getElementById('top-sync-icon');
  const syncDot = document.getElementById('top-sync-dot');
  const syncBtn = document.getElementById('top-sync-btn');
  if (syncIcon) syncIcon.innerHTML = icon('cloud', 14);
  if (syncDot) {
    const st = isSyncConfigured(cloud.config) ? cloud.status : 'local';
    syncDot.className = `sync-status-dot ${
      st === 'synced' ? 'is-synced' : st === 'syncing' ? 'is-syncing' : st === 'offline' || st === 'error' ? 'is-offline' : 'is-local'
    }`;
    if (syncBtn) {
      const lbl =
        st === 'synced' ? 'Cloud synced' : st === 'syncing' ? 'Syncing...' : st === 'offline' || st === 'error' ? 'Offline (saved locally)' : 'Local only — tap to configure cloud sync';
      syncBtn.title = lbl;
      syncBtn.setAttribute('aria-label', lbl);
    }
  }

  applyTheme();

  // Only show the Today topbar pill on Today so Focus/Mindset/Arcs/System breathe
  const topbar = document.getElementById('v4-topbar');
  if (topbar) {
    topbar.hidden = ui.activeTab !== 'today';
  }

  document.querySelectorAll('#tab-dock .tab-btn').forEach((btn) => {
    const isActive = btn.dataset.tab === ui.activeTab;
    btn.classList.toggle('active', isActive);
    if (isActive) {
      btn.setAttribute('aria-current', 'page');
    } else {
      btn.removeAttribute('aria-current');
    }
  });
}

function renderView() {
  updateTopChrome();
  syncSanctuaryBackdrop();
  const root = document.getElementById('view-root');
  if (!root) return;

  if (ui.activeTab === 'today') {
    root.innerHTML = renderTodayView({ state, refDate, ui });
    applyCarouselTransform(false);
  } else if (ui.activeTab === 'focus') {
    root.innerHTML = renderFocusView({ state, refDate, focus, ui });
  } else if (ui.activeTab === 'mindset') {
    const dailyPrompt = STOIC_PROMPTS[ui.promptIndex % STOIC_PROMPTS.length] || getDailyPhilosophyPrompt(refDate);
    root.innerHTML = renderMindsetView({ state, refDate, ui, dailyPrompt });
  } else if (ui.activeTab === 'arcs') {
    root.innerHTML = renderArcsView({ state, refDate, ui });
    if (ui.openArcsDrawers?.more) bindIcsDragAndDrop();
  } else if (ui.activeTab === 'system') {
    root.innerHTML = renderSystemView({ state, refDate, ui, bridge, cloud });
  }
}

/* --------------------------------------------------------------------------
 * Today 3-Card Swipeable Carousel (Lift -> Slide -> Settle + Parallax)
 * -------------------------------------------------------------------------- */

function getCarouselStepWidth() {
  const viewport = document.getElementById('today-deck-viewport');
  const card = document.querySelector('#today-deck-track .v4-carousel-card');
  if (card && viewport) {
    const cardW = card.getBoundingClientRect().width;
    const gap = 12;
    return cardW + gap;
  }
  return 354;
}

function applyCarouselTransform(withLift = false) {
  const track = document.getElementById('today-deck-track');
  if (!track) return;
  const cards = track.querySelectorAll('.v4-carousel-card');
  const tabs = document.querySelectorAll('.v4-deck-tab[data-slide]');
  const slideIdx = Math.max(0, Math.min(2, ui.todaySlide));

  const move = () => {
    const step = getCarouselStepWidth();
    track.style.transform = `translateX(${-(slideIdx * step)}px)`;
    track.dataset.slide = String(slideIdx);
    cards.forEach((c, i) => {
      c.classList.remove('is-lifted');
      c.classList.toggle('is-current', i === slideIdx);
      c.classList.toggle('is-peek', i !== slideIdx);
    });
    tabs.forEach((t) => {
      const active = Number(t.dataset.slide) === slideIdx;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
    });
    syncSanctuaryBackdrop();
    carouselAnimating = false;
  };

  if (withLift) {
    carouselAnimating = true;
    const currentCard = track.querySelector('.v4-carousel-card.is-current');
    if (currentCard) currentCard.classList.add('is-lifted');
    setTimeout(move, 95);
  } else {
    move();
  }
}

function goToTodaySlide(nextIdx) {
  const clamped = Math.max(0, Math.min(2, Number(nextIdx) || 0));
  if (clamped === ui.todaySlide || carouselAnimating) return;
  ui.todaySlide = clamped;
  playSoftTap(isMuted());
  applyCarouselTransform(true);
}

/* --------------------------------------------------------------------------
 * Bottom Sheet Management
 * -------------------------------------------------------------------------- */

function openSheet(kind, sheetSpec) {
  ui.activeSheet = kind;
  const backdrop = document.getElementById('sheet-backdrop');
  const titleEl = document.getElementById('sheet-title');
  const bodyEl = document.getElementById('sheet-body');
  const footerEl = document.getElementById('sheet-footer');
  if (!backdrop || !titleEl || !bodyEl || !footerEl) return;

  titleEl.textContent = sheetSpec.title;
  bodyEl.innerHTML = sheetSpec.body;
  footerEl.innerHTML = sheetSpec.footer || '';
  backdrop.hidden = false;
  requestAnimationFrame(() => backdrop.classList.add('is-open'));
}

function closeSheet() {
  stopBreakerTimer();
  ui.activeSheet = null;
  const backdrop = document.getElementById('sheet-backdrop');
  if (!backdrop) return;
  backdrop.classList.remove('is-open');
  setTimeout(() => {
    if (!ui.activeSheet) backdrop.hidden = true;
  }, 180);
}

/* --------------------------------------------------------------------------
 * Focus Sanctuary Live Timer
 * -------------------------------------------------------------------------- */

function ensureDefaultFocusQuest() {
  const log = ensureDayLog(state, refDate);
  const openQuests = (log.quests || []).filter((q) => !q.completed && !q.pausedByMode && !q.pausedByWellbeing);
  if (focus.questId && (log.quests || []).some((q) => q.id === focus.questId)) return;
  const preferred = openQuests.find((q) => q.priority === 'p1') || openQuests[0] || null;
  if (preferred) {
    focus.questId = preferred.id;
    focus.questTitle = preferred.title;
    focus.pillar = preferred.pillar || 'academics';
  }
}

function stopFocusInterval() {
  if (focus.timerId) {
    clearInterval(focus.timerId);
    focus.timerId = null;
  }
  focus.running = false;
}

function formatSec(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function updateFocusLiveDOM() {
  const displaySec = focus.mode === 'flow' ? focus.elapsedSec : focus.remainingSec;
  const worldClockEl = document.getElementById('world-focus-clock');
  if (worldClockEl) {
    worldClockEl.innerHTML = `${icon('target', 12)} Studying · ${formatSec(displaySec)}`;
  }
  if (ui.activeTab !== 'focus') return;
  const clockEl = document.getElementById('focus-clock');
  const barEl = document.getElementById('focus-linear-fill');
  const eyebrowEl = document.getElementById('focus-eyebrow');
  const totalSec = focus.mode === 'flow' ? Math.max(1, focus.elapsedSec) : Math.max(1, focus.plannedMin * 60);
  const pct =
    focus.mode === 'flow'
      ? Math.min(100, Math.round((focus.elapsedSec / 3600) * 100))
      : Math.max(0, Math.min(100, Math.round(((totalSec - focus.remainingSec) / totalSec) * 100)));

  if (clockEl) clockEl.textContent = formatSec(displaySec);
  if (barEl) barEl.style.width = `${pct}%`;
  if (eyebrowEl) {
    eyebrowEl.textContent = focus.running
      ? 'DEEP SANCTUARY · ACTIVE'
      : focus.elapsedSec > 0
        ? 'DEEP SANCTUARY · PAUSED'
        : focus.mode === 'flow'
          ? 'NON-LINEAR FLOW · STANDBY'
          : 'DEEP SANCTUARY · STANDBY';
  }
}

function startFocusTimer() {
  if (focus.running) return;
  focus.running = true;
  playSoftTap(isMuted());
  focus.timerId = setInterval(() => {
    focus.elapsedSec += 1;
    if (focus.mode !== 'flow') {
      focus.remainingSec = Math.max(0, focus.remainingSec - 1);
      if (focus.remainingSec === 0) {
        completeFocusSession(true);
        return;
      }
    }
    updateFocusLiveDOM();
  }, 1000);
  renderView();
}

function setFocusMode(mode) {
  stopFocusInterval();
  focus.mode = mode;
  focus.plannedMin = mode === 'pomodoro_50' ? 50 : mode === 'flow' ? 60 : 25;
  focus.remainingSec = focus.plannedMin * 60;
  focus.elapsedSec = 0;
  focus.interceptsThisSession = 0;
  renderView();
}

function completeFocusSession(autoFinished = false) {
  stopFocusInterval();
  const actualMin = Math.max(1, Math.round(focus.elapsedSec / 60) || focus.plannedMin);
  commitState(
    logFocusSession(state, {
      date: refDate,
      mode: focus.mode,
      plannedMin: focus.plannedMin,
      actualMin,
      questId: focus.questId || null,
      questTitle: focus.questTitle || 'Deep Work Sanctuary Block',
      pillar: focus.pillar || 'academics',
      interceptsResisted: focus.interceptsThisSession,
      completed: true,
      note: autoFinished ? 'Completed full countdown block.' : 'Wrapped and logged cleanly.',
    })
  );
  playFocusBell(isMuted());
  focus.elapsedSec = 0;
  focus.remainingSec = focus.plannedMin * 60;
  focus.interceptsThisSession = 0;
  persist({ syncRemote: true });
  renderView();
  showToast(`Logged ${actualMin}m focus block.`);
}

/* --------------------------------------------------------------------------
 * 60-Sec Stoic Circuit Breaker Timer
 * -------------------------------------------------------------------------- */

function stopBreakerTimer() {
  if (breaker.timerId) {
    clearInterval(breaker.timerId);
    breaker.timerId = null;
  }
  breaker.running = false;
}

function captureBreakerInputs() {
  const inEl = document.getElementById('breaker-in-control');
  const outEl = document.getElementById('breaker-outside-control');
  const actEl = document.getElementById('breaker-next-action');
  if (inEl) breaker.inMyControl = inEl.value;
  if (outEl) breaker.outsideMyControl = outEl.value;
  if (actEl) breaker.nextAction = actEl.value;
}

function updateBreakerLiveDOM() {
  if (ui.activeSheet !== 'breaker') return;
  const elapsed = 60 - breaker.secondsLeft;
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
  const cueEl = document.getElementById('breaker-cue');
  const barEl = document.getElementById('breaker-bar');
  const eyebrowEl = document.querySelector('.breath-box .eyebrow');
  if (cueEl) cueEl.textContent = cue;
  if (barEl) barEl.style.width = `${barPct}%`;
  if (eyebrowEl) eyebrowEl.textContent = `PHYSIOLOGICAL RESET · ${breaker.secondsLeft}S REMAINING`;
}

function toggleBreakerPacer() {
  captureBreakerInputs();
  if (breaker.running) {
    stopBreakerTimer();
    openSheet('breaker', renderCircuitBreakerSheet(breaker));
    return;
  }
  if (breaker.secondsLeft <= 0) breaker.secondsLeft = 60;
  breaker.running = true;
  playBreathCue(isMuted());
  openSheet('breaker', renderCircuitBreakerSheet(breaker));
  breaker.timerId = setInterval(() => {
    breaker.secondsLeft = Math.max(0, breaker.secondsLeft - 1);
    if (breaker.secondsLeft % 12 === 0 && breaker.secondsLeft > 0) {
      playBreathCue(isMuted());
    }
    updateBreakerLiveDOM();
    if (breaker.secondsLeft === 0) {
      stopBreakerTimer();
      playFocusBell(isMuted());
      captureBreakerInputs();
      openSheet('breaker', renderCircuitBreakerSheet(breaker));
    }
  }, 1000);
}

/* --------------------------------------------------------------------------
 * Journal Draft Sync
 * -------------------------------------------------------------------------- */

function syncJournalDraftFromDOM() {
  if (ui.activeTab !== 'mindset' || !ui.openMindsetReflections) return;
  const getVal = (id) => document.getElementById(id)?.value;
  const title = getVal('journal-title');
  if (title !== undefined) ui.journalDraft.title = title;
  const body = getVal('journal-body');
  if (body !== undefined) ui.journalDraft.body = body;
  const c1 = getVal('journal-change-1');
  if (c1 !== undefined) ui.journalDraft.changeOne = c1;
  const c2 = getVal('journal-change-2');
  if (c2 !== undefined) ui.journalDraft.changeTwo = c2;
  const bothered = getVal('journal-bothered');
  if (bothered !== undefined) ui.journalDraft.whatBotheredMe = bothered;
  const inCtrl = getVal('journal-in-control');
  if (inCtrl !== undefined) ui.journalDraft.inMyControl = inCtrl;
  const outCtrl = getVal('journal-outside-control');
  if (outCtrl !== undefined) ui.journalDraft.outsideMyControl = outCtrl;
}

/* --------------------------------------------------------------------------
 * ICS Drag & Drop Binding
 * -------------------------------------------------------------------------- */

function handleIcsText(icsText) {
  const res = commitState(importICSEvents(state, icsText));
  const count = res?.addedCount ?? res?.parsedCount ?? 0;
  persist({ syncRemote: true });
  renderView();
  showToast(`Imported ${count} event${count === 1 ? '' : 's'} with advance reminders.`);
}

function bindIcsDragAndDrop() {
  const dz = document.getElementById('ics-dropzone');
  if (!dz) return;
  dz.addEventListener('dragover', (e) => {
    e.preventDefault();
    dz.classList.add('is-dragover');
  });
  dz.addEventListener('dragleave', () => dz.classList.remove('is-dragover'));
  dz.addEventListener('drop', (e) => {
    e.preventDefault();
    dz.classList.remove('is-dragover');
    const file = e.dataTransfer?.files?.[0];
    if (!file) return;
    file.text().then(handleIcsText).catch(() => showToast('Could not read .ics file.'));
  });
}

/* --------------------------------------------------------------------------
 * Click / Submit / Input Delegation
 * -------------------------------------------------------------------------- */

async function handleAction(action, target) {
  switch (action) {
    case 'switch-tab': {
      const next = target.dataset.tab === 'journal' ? 'mindset' : target.dataset.tab;
      if (VALID_TABS.has(next)) {
        syncJournalDraftFromDOM();
        ui.activeTab = next;
        ui.openFocusPicker = false;
        if (next !== 'arcs' && !isDesktopSideBySide()) {
          ui.arcsWorldRevealed = false;
        }
        playSoftTap(isMuted());
        renderView();
      }
      break;
    }

    /* v5 Interactive 3D Farmhouse World Actions */
    case 'open-mobile-world': {
      ui.mobileWorldOpen = true;
      ui.worldViewMode = '3d';
      ui.activeWorldZone = 'overview';
      playSoftTap(isMuted());
      syncSanctuaryBackdrop();
      break;
    }

    case 'close-mobile-world': {
      ui.mobileWorldOpen = false;
      ui.arcsWorldRevealed = false;
      ui.activeWorldZone = 'overview';
      playSoftTap(isMuted());
      disposeSanctuary3D();
      syncSanctuaryBackdrop();
      renderView();
      break;
    }

    case 'toggle-side-panel': {
      ui.sidePanelCollapsed = !ui.sidePanelCollapsed;
      playSoftTap(isMuted());
      syncSanctuaryBackdrop();
      break;
    }

    case 'world-focus-zone': {
      const nextZone = target.dataset.zone || 'overview';
      ui.activeWorldZone = nextZone;
      if (nextZone !== 'tree') {
        ui.treePreviewStage = null;
        if (sanctuary3D && typeof sanctuary3D.setTreePreviewStage === 'function') {
          sanctuary3D.setTreePreviewStage(null);
        }
      }
      playSoftTap(isMuted());
      if (sanctuary3D) sanctuary3D.focusZone(nextZone);
      renderWorldHud();
      break;
    }

    case 'world-preview-tree-stage': {
      const raw = target.dataset.stage || 'live';
      const nextStage = raw === 'live' ? null : Math.max(1, Math.min(5, Number(raw) || 1));
      ui.treePreviewStage = nextStage;
      playSoftTap(isMuted());
      if (sanctuary3D && typeof sanctuary3D.setTreePreviewStage === 'function') {
        sanctuary3D.setTreePreviewStage(nextStage);
      }
      renderWorldHud();
      break;
    }

    case 'world-water-plants': {
      const res = waterSanctuaryPlants(state, refDate);
      if (res.ok) {
        commitState(res);
        playQuestComplete(isMuted());
        if (sanctuary3D) {
          sanctuary3D.updateMetrics(getSanctuaryMetrics());
          sanctuary3D.triggerActionFX('water');
        }
        persist({ syncRemote: true });
        renderView();
        showToast('+15 XP · Crops watered & thriving!');
      } else {
        showToast(res.reason || 'Complete a study session to earn Water.');
      }
      break;
    }

    case 'world-feed-animals': {
      const res = feedSanctuaryAnimals(state, refDate);
      if (res.ok) {
        commitState(res);
        playQuestComplete(isMuted());
        if (sanctuary3D) {
          sanctuary3D.updateMetrics(getSanctuaryMetrics());
          sanctuary3D.triggerActionFX('feed');
        }
        persist({ syncRemote: true });
        renderView();
        showToast('+15 XP · Horses & chickens fed!');
      } else {
        showToast(res.reason || 'Clear an objective to earn Barn Feed.');
      }
      break;
    }

    case 'world-nurture-hearth': {
      const res = nurtureFamilyHearth(state, refDate);
      if (res.ok) {
        commitState(res);
        playDayCleared(isMuted());
        if (sanctuary3D) {
          sanctuary3D.updateMetrics(getSanctuaryMetrics());
          sanctuary3D.triggerActionFX('love');
        }
        persist({ syncRemote: true });
        renderView();
        showToast(`+20 XP · Family Love Lv.${res.status.familyLevel}!`);
      } else {
        showToast(res.reason || 'Complete a Vitality habit or Shutdown to earn Hearth Sparks.');
      }
      break;
    }

    case 'world-start-study': {
      const mins = Number(target.dataset.minutes) || 25;
      const mode = mins >= 50 ? 'pomodoro_50' : 'pomodoro_25';
      setFocusMode(mode);
      if (isDesktopSideBySide()) {
        ui.activeTab = 'focus';
        ui.sidePanelCollapsed = false;
      }
      startFocusTimer();
      if (sanctuary3D) sanctuary3D.triggerActionFX('water');
      showToast(`Started ${mins}m Study Session — finish for +2 Water!`);
      break;
    }

    /* Today Carousel */
    case 'carousel-go': {
      goToTodaySlide(Number(target.dataset.slide));
      break;
    }
    case 'carousel-prev': {
      goToTodaySlide(ui.todaySlide - 1);
      break;
    }
    case 'carousel-next': {
      goToTodaySlide(ui.todaySlide + 1);
      break;
    }

    case 'open-free-block-slot': {
      const startTime = target.dataset.start || '11:30';
      const endTime = target.dataset.end || '14:00';
      const durationMin = Number(target.dataset.dur) || 60;
      const log = ensureDayLog(state, refDate);
      const openQuests = (log.quests || []).filter((q) => !q.completed && !q.pausedByMode && !q.pausedByWellbeing);
      openSheet('free-block', renderFreeBlockSlotSheet({ startTime, endTime, durationMin }, openQuests));
      break;
    }

    case 'cycle-quest-priority': {
      const qId = target.dataset.questId;
      const log = ensureDayLog(state, refDate);
      const q = (log.quests || []).find((item) => item.id === qId);
      if (!q) break;
      const curIdx = Math.max(0, QUEST_PRIORITIES.indexOf(String(q.priority || 'p2').toLowerCase()));
      const nextPriority = QUEST_PRIORITIES[(curIdx + 1) % QUEST_PRIORITIES.length];
      commitState(setQuestPriority(state, refDate, qId, nextPriority));
      playSoftTap(isMuted());
      persist({ syncRemote: true });
      renderView();
      showToast(`Priority set to ${nextPriority.toUpperCase()}.`);
      break;
    }

    case 'toggle-objective': {
      const qId = target.dataset.questId;
      const objId = target.dataset.objectiveId;
      if (!qId || !objId) break;
      commitState(toggleQuestObjective(state, refDate, qId, objId));
      playSoftTap(isMuted());
      persist({ syncRemote: true });
      renderView();
      break;
    }

    /* Context Mode */
    case 'open-context-mode': {
      playSoftTap(isMuted());
      openSheet('context-mode', renderContextModeSheet(state, refDate));
      break;
    }

    case 'select-context-mode': {
      const modeId = target.dataset.mode;
      if (!modeId || !CONTEXT_MODE_MAP[modeId]) break;
      const res = commitState(setContextMode(state, modeId, refDate));
      const todayQuests = state.dailyLogs?.[refDate]?.quests || [];
      const pausedCount = todayQuests.filter((q) => q.pausedByMode || q.pausedByWellbeing).length;
      playSoftTap(isMuted());
      persist({ syncRemote: true });
      if (ui.activeSheet === 'context-mode') closeSheet();
      renderView();
      showToast(`${res.mode.label} · Cap ${res.readiness.mainCap} main · ${pausedCount} paused.`);
      break;
    }

    case 'toggle-drawer': {
      const key = target.dataset.drawer;
      if (!key) break;
      syncJournalDraftFromDOM();
      playSoftTap(isMuted());
      if (key.startsWith('arcs:')) {
        const arcKey = key.slice(5);
        ui.openArcsDrawers = ui.openArcsDrawers || {};
        ui.openArcsDrawers[arcKey] = !ui.openArcsDrawers[arcKey];
      } else {
        const map = {
          todayCheckin: 'openTodayCheckin',
          todayDeck: 'openTodayDeck',
          todayFullTimeline: 'openTodayFullTimeline',
          todayPaused: 'openTodayPaused',
          focusIos: 'openFocusIos',
          focusHistory: 'openFocusHistory',
          mindsetReading: 'openMindsetReading',
          mindsetReflections: 'openMindsetReflections',
          journalPrompt: 'openJournalPrompt',
          journalStructure: 'openJournalStructure',
          journalArchive: 'openJournalArchive',
          journalAffinity: 'openJournalAffinity',
          journalMedia: 'openJournalMedia',
        };
        const prop = map[key];
        if (prop) ui[prop] = !ui[prop];
      }
      renderView();
      break;
    }

    case 'toggle-system-section': {
      const sec = target.dataset.section;
      if (!sec) break;
      ui.systemSection = ui.systemSection === sec ? null : sec;
      playSoftTap(isMuted());
      renderView();
      break;
    }

    case 'toggle-sound': {
      state.profile.soundMuted = !isMuted();
      persist();
      renderView();
      if (!isMuted()) playSoftTap(false);
      showToast(isMuted() ? 'Sound chimes muted.' : 'Sound chimes enabled.');
      break;
    }

    case 'toggle-theme': {
      state.profile.theme = state.profile.theme === 'light' ? 'dark' : 'light';
      playSoftTap(isMuted());
      persist();
      renderView();
      showToast(state.profile.theme === 'light' ? 'Are.na Warm Paper Light active.' : 'Living Sanctuary Dark active.');
      break;
    }

    case 'dismiss-reminder': {
      const evId = target.dataset.eventId;
      if (evId) {
        commitState(dismissReminder(state, evId));
        persist({ syncRemote: true });
        renderView();
        showToast('Reminder dismissed.');
      }
      break;
    }

    case 'open-camera-capture': {
      const input = document.getElementById('camera-capture-input');
      if (input) {
        input.value = '';
        input.click();
      }
      break;
    }

    case 'open-detour': {
      openSheet('detour', renderDetourSheet(state, refDate));
      break;
    }

    case 'apply-detour-preset': {
      const title = target.dataset.title || 'Spontaneous Detour';
      const startTime = target.dataset.start || '15:00';
      const durationMin = Number(target.dataset.dur) || 45;
      const res = commitState(
        applySpontaneousDetour(state, refDate, { title, startTime, durationMin, pillar: 'joy_social' })
      );
      const shiftedCount = (res?.shiftedBlocks || []).length;
      persist({ syncRemote: true });
      closeSheet();
      renderView();
      showToast(`Detour logged · ${shiftedCount} flex block${shiftedCount === 1 ? '' : 's'} shifted, anchored classes intact.`);
      break;
    }

    case 'assign-gap-quest': {
      const qId = target.dataset.questId;
      const startTime = target.dataset.start;
      const qTitle = target.dataset.title || 'Quest';
      if (qId && startTime) {
        commitState(updateQuest(state, refDate, qId, { scheduledStart: startTime }));
        persist({ syncRemote: true });
        if (target.dataset.closeSheet === 'true') closeSheet();
        renderView();
        showToast(`Placed "${qTitle}" into ${startTime} window.`);
      }
      break;
    }

    case 'log-gap-social': {
      const startTime = target.dataset.start || '13:30';
      const title = target.dataset.title || '20m short debrief with a friend';
      commitState(applySpontaneousDetour(state, refDate, { title, startTime, durationMin: 20, pillar: 'joy_social' }));
      persist({ syncRemote: true });
      renderView();
      showToast(`Scheduled "${title}" at ${startTime}.`);
      break;
    }

    case 'toggle-quest': {
      const qId = target.dataset.questId;
      if (!qId) break;
      const prevLevel = state.profile.level;
      const prevCleared = isDayCleared(state, refDate);
      const res = commitState(toggleQuest(state, refDate, qId));
      if (res && res.quest) {
        const rect = target.getBoundingClientRect();
        if (res.quest.completed) {
          if (state.profile.level > prevLevel) {
            playRankUp(isMuted());
            showToast(`Level ${state.profile.level} · ${state.profile.rankTitle}`);
          } else if (!prevCleared && isDayCleared(state, refDate)) {
            playDayCleared(isMuted());
            showToast('Day cleared cleanly.');
          } else {
            playQuestComplete(isMuted());
          }
          spawnXpFloat(`+${res.xpDelta || res.quest.xp || 0} XP`, rect.left + 12, rect.top);
        } else {
          playSoftTap(isMuted());
        }
        persist({ syncRemote: true });
        renderView();
      }
      break;
    }

    case 'focus-quest': {
      const qId = target.dataset.questId;
      const log = ensureDayLog(state, refDate);
      const q = (log.quests || []).find((item) => item.id === qId);
      if (q) {
        focus.questId = q.id;
        focus.questTitle = q.title;
        focus.pillar = q.pillar || 'academics';
        ui.activeObjectiveQuestId = q.id;
        ui.activeTab = 'focus';
        ui.openFocusPicker = false;
        playSoftTap(isMuted());
        renderView();
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
      break;
    }

    case 'open-slip': {
      const qId = target.dataset.questId;
      const log = ensureDayLog(state, refDate);
      const q = (log.quests || []).find((item) => item.id === qId);
      if (q) openSheet('slip', renderSlipSheet(q));
      break;
    }

    case 'slip-resolve': {
      const qId = target.dataset.questId;
      const mode = target.dataset.mode;
      const friction = document.getElementById('slip-friction-select')?.value || 'time_slot';
      const log = ensureDayLog(state, refDate);
      const q = (log.quests || []).find((item) => item.id === qId);
      if (!q) break;
      if (mode === 'tomorrow') {
        const tomorrow = addDaysISO(refDate, 1);
        commitState(markQuestSlipped(state, refDate, qId, friction, 'Moved cleanly to tomorrow.'));
        commitState(
          addQuest(state, tomorrow, {
            title: q.title,
            tier: q.tier,
            priority: q.priority,
            pillar: q.pillar,
            xp: q.xp,
            timeSlot: q.timeSlot,
            durationMin: q.durationMin,
            tags: q.tags,
            objectives: q.objectives,
          })
        );
        showToast('Deferred cleanly to tomorrow.');
      } else if (mode === 'shrink') {
        commitState(
          updateQuest(state, refDate, qId, {
            durationMin: 15,
            title: q.title.includes('(15m)') ? q.title : `${q.title} (15m)`,
          })
        );
        showToast('Shrunk to a 15-minute clean start.');
      } else if (mode === 'drop') {
        commitState(deleteQuest(state, refDate, qId));
        showToast('Quest dropped deliberately.');
      } else {
        commitState(markQuestSlipped(state, refDate, qId, friction, 'Logged without guilt.'));
        showToast('Slip logged for pattern telemetry.');
      }
      persist({ syncRemote: true });
      closeSheet();
      renderView();
      break;
    }

    case 'open-add-quest': {
      openSheet('add-quest', renderAddQuestSheet());
      break;
    }

    case 'open-add-event': {
      openSheet('add-event', renderAddEventSheet(refDate));
      break;
    }

    case 'open-add-slot': {
      const parity = state.profile?.activeWeekParity === 'B' ? 'B' : 'A';
      openSheet('add-slot', renderAddSlotSheet(parity, ui.selectedDay));
      break;
    }

    case 'set-energy': {
      const energyLevel = target.dataset.energy;
      if (energyLevel) {
        commitState(updatePulse(state, refDate, { energyLevel }));
        playSoftTap(isMuted());
        persist({ syncRemote: true });
        renderView();
      }
      break;
    }

    case 'set-state-word': {
      const stateWord = target.dataset.word;
      if (stateWord) {
        commitState(updatePulse(state, refDate, { stateWord }));
        playSoftTap(isMuted());
        persist({ syncRemote: true });
        renderView();
      }
      break;
    }

    case 'set-sleep': {
      const sleep = target.dataset.sleep;
      if (sleep) {
        commitState(updatePulse(state, refDate, { sleep }));
        playSoftTap(isMuted());
        persist({ syncRemote: true });
        renderView();
      }
      break;
    }

    case 'deck-prev': {
      ui.stoicDeckIndex = (ui.stoicDeckIndex - 1 + STOIC_DECK_CARDS.length) % STOIC_DECK_CARDS.length;
      ui.stoicDeckDraft = {};
      playSoftTap(isMuted());
      renderView();
      break;
    }

    case 'deck-next': {
      ui.stoicDeckIndex = (ui.stoicDeckIndex + 1) % STOIC_DECK_CARDS.length;
      ui.stoicDeckDraft = {};
      playSoftTap(isMuted());
      renderView();
      break;
    }

    case 'deck-chip': {
      const chip = target.dataset.chip || '';
      const card = STOIC_DECK_CARDS[ui.stoicDeckIndex];
      if (!card || !chip) break;
      const targetField =
        card.id === 'dichotomy_of_control' && chip.toLowerCase().includes('outside')
          ? 'outsideMyControl'
          : card.fields[0];
      const existing = ui.stoicDeckDraft[targetField] || '';
      ui.stoicDeckDraft[targetField] = existing ? `${existing}; ${chip}` : chip;
      playSoftTap(isMuted());
      renderView();
      break;
    }

    case 'deck-save': {
      const card = STOIC_DECK_CARDS[ui.stoicDeckIndex];
      if (!card) break;
      const payload = {};
      document.querySelectorAll('[data-deck-field]').forEach((el) => {
        payload[el.dataset.deckField] = el.value.trim();
      });
      commitState(logStoicDeckResponse(state, refDate, card.id, payload));
      ui.stoicDeckDraft = {};
      playQuestComplete(isMuted());
      persist({ syncRemote: true });
      renderView();
      showToast(`Saved ${card.title}.`);
      break;
    }

    /* Focus Actions */
    case 'focus-mode': {
      const m = target.dataset.focusMode;
      if (m) setFocusMode(m);
      break;
    }

    case 'focus-toggle': {
      if (focus.running) {
        stopFocusInterval();
        renderView();
      } else {
        startFocusTimer();
      }
      break;
    }

    case 'focus-reset': {
      stopFocusInterval();
      focus.elapsedSec = 0;
      focus.remainingSec = focus.plannedMin * 60;
      renderView();
      showToast('Focus clock reset.');
      break;
    }

    case 'focus-complete': {
      completeFocusSession(false);
      break;
    }

    case 'focus-intercept': {
      focus.interceptsThisSession += 1;
      commitState(logFrictionIntercept(state, refDate, { trigger: 'focus_sanctuary', note: 'Urge logged and released.' }));
      playSoftTap(isMuted());
      persist({ syncRemote: true });
      renderView();
      showToast('Urge intercepted. Back to the single thread.');
      break;
    }

    case 'toggle-focus-picker': {
      ui.openFocusPicker = !ui.openFocusPicker;
      playSoftTap(isMuted());
      renderView();
      break;
    }

    case 'pick-focus-quest': {
      const qId = target.dataset.questId || '';
      const log = ensureDayLog(state, refDate);
      const q = qId ? (log.quests || []).find((item) => item.id === qId) : null;
      focus.questId = q ? q.id : '';
      focus.questTitle = q ? q.title : '';
      focus.pillar = q ? q.pillar : 'academics';
      if (q) ui.activeObjectiveQuestId = q.id;
      ui.openFocusPicker = false;
      playSoftTap(isMuted());
      renderView();
      break;
    }

    /* Mindset & Living Sanctuary Actions */
    case 'set-sanctuary-world': {
      const worldId = target.dataset.worldId;
      if (!worldId) break;
      commitState(setSanctuaryWorld(state, worldId));
      playSoftTap(isMuted());
      persist({ syncRemote: true });
      renderView();
      const found = SANCTUARY_WORLDS.find((w) => w.id === worldId);
      if (found) showToast(`Sanctuary set to ${found.title}.`);
      break;
    }

    case 'select-gita': {
      const gId = target.dataset.gitaId;
      if (gId) {
        ui.activeGitaId = gId;
        playSoftTap(isMuted());
        renderView();
      }
      break;
    }

    case 'reading-add-min': {
      commitState(updateReadingSession(state, { addMinutes: 15 }));
      playSoftTap(isMuted());
      persist({ syncRemote: true });
      renderView();
      showToast('+15m reading logged.');
      break;
    }

    case 'reading-add-page': {
      commitState(updateReadingSession(state, { addPages: 10 }));
      playSoftTap(isMuted());
      persist({ syncRemote: true });
      renderView();
      showToast('+10 pages logged.');
      break;
    }

    case 'start-antigravity-session': {
      const brief = buildAntigravitySessionBrief(state, refDate);
      playFocusBell(isMuted());
      await copyToClipboard(brief, 'Antigravity session brief copied — paste into chat.');
      break;
    }

    /* Journal Actions (nested inside Mindset Reflections drawer) */
    case 'cycle-prompt': {
      syncJournalDraftFromDOM();
      ui.promptIndex = (ui.promptIndex + 1) % STOIC_PROMPTS.length;
      playSoftTap(isMuted());
      renderView();
      break;
    }

    case 'toggle-journal-lens': {
      syncJournalDraftFromDOM();
      const lensId = target.dataset.lensId;
      if (!lensId) break;
      const set = new Set(ui.journalDraft.philosophyLenses || []);
      if (set.has(lensId)) {
        if (set.size > 1) set.delete(lensId);
      } else {
        set.add(lensId);
      }
      ui.journalDraft.philosophyLenses = Array.from(set);
      playSoftTap(isMuted());
      renderView();
      break;
    }

    case 'journal-new': {
      ui.journalDraft = createBlankJournalDraft();
      renderView();
      break;
    }

    case 'journal-load': {
      const entryId = target.dataset.entryId;
      const entry = (state.journalEntries || []).find((e) => e.id === entryId);
      if (entry) {
        ui.journalDraft = {
          id: entry.id,
          date: entry.date,
          title: entry.title || '',
          body: entry.body || '',
          changeOne: entry.minorChanges?.[0] || '',
          changeTwo: entry.minorChanges?.[1] || '',
          whatBotheredMe: entry.whatBotheredMe || '',
          inMyControl: entry.inMyControl || '',
          outsideMyControl: entry.outsideMyControl || '',
          philosophyLenses: entry.philosophyLenses?.length ? [...entry.philosophyLenses] : ['stoicism'],
        };
        renderView();
        showToast(`Loaded entry from ${entry.date}.`);
      }
      break;
    }

    case 'journal-delete': {
      const entryId = target.dataset.entryId;
      if (entryId) {
        commitState(deleteJournalEntry(state, entryId));
        ui.journalDraft = createBlankJournalDraft();
        persist({ syncRemote: true });
        renderView();
        showToast('Journal entry deleted.');
      }
      break;
    }

    case 'sync-gdocs': {
      try {
        if (bridge.online) {
          const res = await syncJournalToGDocs(bridge.serverUrl);
          commitState(markJournalSynced(state, { gdocUrl: res.gdocUrl || null }));
          ui.gdocsSyncNote = res.gdocUrl
            ? `Synced to Google Doc (${res.syncedCount || state.journalEntries.length} entries)`
            : `Local Markdown exported (${res.mode || 'local_markdown_ready'})`;
          persist();
          renderView();
          showToast(ui.gdocsSyncNote);
        } else {
          commitState(markJournalSynced(state, { gdocUrl: null }));
          ui.gdocsSyncNote = 'Marked synced locally. Start server.py to push to Google Docs.';
          persist();
          renderView();
          showToast(ui.gdocsSyncNote);
        }
      } catch (err) {
        ui.gdocsSyncNote = 'Local journal saved. Connect local server.py for Google Docs sync.';
        renderView();
        showToast(err?.message || 'Google Docs bridge offline; saved locally.');
      }
      break;
    }

    case 'resolve-media': {
      const mediaId = target.dataset.mediaId;
      if (mediaId) {
        commitState(resolveInboxMediaItem(state, mediaId, { status: 'resolved' }));
        persist({ syncRemote: true });
        renderView();
        showToast('Image marked resolved.');
      }
      break;
    }

    /* Arcs Actions */
    case 'toggle-view-world': {
      if (isDesktopSideBySide()) {
        ui.activeWorldZone = 'tree';
        ui.sidePanelCollapsed = false;
        if (sanctuary3D) sanctuary3D.focusZone('tree');
        renderWorldHud();
      } else {
        ui.mobileWorldOpen = true;
        ui.arcsWorldRevealed = true;
        ui.worldViewMode = '3d';
        ui.activeWorldZone = 'overview';
        syncSanctuaryBackdrop();
      }
      playSoftTap(isMuted());
      break;
    }

    case 'set-world-view-mode': {
      const mode = target.dataset.viewMode === '3d' ? '3d' : 'depth';
      if (ui.worldViewMode === mode && (mode === 'depth' || sanctuary3D || sanctuary3DLoading)) break;
      ui.worldViewMode = mode;
      playSoftTap(isMuted());
      syncSanctuaryBackdrop();
      if (mode === '3d') {
        enterSanctuary3D();
      } else {
        disposeSanctuary3D();
      }
      break;
    }

    case 'reset-3d-camera': {
      if (sanctuary3D) {
        playSoftTap(isMuted());
        sanctuary3D.resetCamera();
      }
      break;
    }

    case 'open-add-pillar-objective': {
      const pillarId = target.dataset.pillar || 'academics';
      openSheet('add-pillar-objective', renderAddPillarObjectiveSheet(pillarId));
      break;
    }

    case 'bump-sunset': {
      const sunsetId = target.dataset.sunsetId;
      const sun = (state.sunsets || []).find((s) => s.id === sunsetId);
      if (sun) {
        const nextPct = Math.min(100, (Number(sun.progressPct) || 0) + 10);
        commitState(updateSunsetProgress(state, sunsetId, nextPct));
        playSoftTap(isMuted());
        persist({ syncRemote: true });
        renderView();
        showToast(`${sun.title} wrap at ${nextPct}%.`);
      }
      break;
    }

    case 'set-review-period': {
      const period = target.dataset.period;
      if (period === 'weekly' || period === 'daily') {
        ui.reviewPeriod = period;
        renderView();
      }
      break;
    }

    case 'inc-milestone': {
      const mId = target.dataset.milestoneId;
      const delta = Number(target.dataset.delta) || 1;
      if (mId) {
        commitState(incrementMilestone(state, mId, delta));
        playSoftTap(isMuted());
        persist({ syncRemote: true });
        renderView();
      }
      break;
    }

    case 'trigger-ics-pick': {
      const input = document.getElementById('ics-import-input');
      if (input) {
        input.value = '';
        input.click();
      }
      break;
    }

    /* System Actions */
    case 'set-parity': {
      const p = target.dataset.parity;
      if (p === 'A' || p === 'B') {
        commitState(setWeekParity(state, p));
        persist({ syncRemote: true });
        renderView();
        showToast(`Active timetable set to Week ${p}.`);
      }
      break;
    }

    case 'shift-clock': {
      const delta = Number(target.dataset.delta) || 0;
      if (delta) {
        commitState(shiftScheduleClock(state, delta));
        persist({ syncRemote: true });
        renderView();
        showToast(`Shifted timetable clock by ${delta > 0 ? '+' : ''}${delta / 60}h.`);
      }
      break;
    }

    case 'select-day': {
      const dk = target.dataset.day;
      if (DAY_KEYS.includes(dk)) {
        ui.selectedDay = dk;
        playSoftTap(isMuted());
        renderView();
      }
      break;
    }

    case 'toggle-slot-anchor': {
      const slotId = target.dataset.slotId;
      const parity = state.profile?.activeWeekParity === 'B' ? 'B' : 'A';
      const parityKey = parity === 'B' ? 'weekB' : 'weekA';
      const slots = state.scheduleTemplate?.[parityKey]?.[ui.selectedDay] || [];
      const found = slots.find((s) => s.id === slotId);
      if (found) {
        commitState(updateScheduleSlot(state, parity, ui.selectedDay, slotId, { anchored: !found.anchored }));
        persist({ syncRemote: true });
        renderView();
      }
      break;
    }

    case 'delete-slot': {
      const slotId = target.dataset.slotId;
      const parity = state.profile?.activeWeekParity === 'B' ? 'B' : 'A';
      if (slotId) {
        commitState(deleteScheduleSlot(state, parity, ui.selectedDay, slotId));
        persist({ syncRemote: true });
        renderView();
        showToast('Timetable slot removed.');
      }
      break;
    }

    case 'delete-event': {
      const evId = target.dataset.eventId;
      if (evId) {
        commitState(deleteCalendarEvent(state, evId));
        persist({ syncRemote: true });
        renderView();
        showToast('Calendar event deleted.');
      }
      break;
    }

    case 'cloud-save-sync': {
      const repo = (document.getElementById('cloud-repo-input')?.value || '').trim() || DEFAULT_SYNC_REPO;
      const file = (document.getElementById('cloud-file-input')?.value || '').trim() || DEFAULT_SYNC_FILE;
      const deviceName = (document.getElementById('cloud-device-input')?.value || '').trim() || 'Mac';
      const token = (document.getElementById('cloud-token-input')?.value || '').trim();
      if (!token) {
        showToast('Paste your GitHub Fine-Grained PAT first.');
        break;
      }
      saveSyncConfig({ repo, file, deviceName, token, lastSyncAt: cloud.lastSyncAt });
      cloud.config = getSyncConfig();
      ui.cloudDraft = null;
      await runCloudSync({ silent: false });
      break;
    }

    case 'cloud-toggle-qr': {
      const repo = (document.getElementById('cloud-repo-input')?.value || '').trim() || DEFAULT_SYNC_REPO;
      const file = (document.getElementById('cloud-file-input')?.value || '').trim() || DEFAULT_SYNC_FILE;
      const deviceName = (document.getElementById('cloud-device-input')?.value || '').trim() || 'Mac';
      const token = (document.getElementById('cloud-token-input')?.value || '').trim();
      if (!isSyncConfigured(cloud.config) && token) {
        saveSyncConfig({ repo, file, deviceName, token, lastSyncAt: cloud.lastSyncAt });
        cloud.config = getSyncConfig();
        ui.cloudDraft = null;
      }
      if (!isSyncConfigured(cloud.config)) {
        showToast('Enter your repo and GitHub PAT first to generate a pairing QR.');
        break;
      }
      ui.showPairQR = !ui.showPairQR;
      playSoftTap(isMuted());
      renderView();
      break;
    }

    case 'cloud-copy-pair-url': {
      if (!isSyncConfigured(cloud.config)) {
        showToast('Configure cloud sync first.');
        break;
      }
      const pairUrl = buildDevicePairURL(getShareableBaseUrl(), cloud.config);
      await copyToClipboard(pairUrl, 'Copied device pairing link.');
      break;
    }

    case 'cloud-disconnect': {
      if (cloud.debounceId) {
        clearTimeout(cloud.debounceId);
        cloud.debounceId = null;
      }
      clearSyncConfig();
      cloud.config = null;
      cloud.status = 'local';
      cloud.lastSyncAt = null;
      cloud.message = '';
      ui.showPairQR = false;
      ui.cloudDraft = null;
      renderView();
      showToast('Cloud sync disconnected (local vault kept).');
      break;
    }

    case 'bridge-sync': {
      const urlInput = document.getElementById('bridge-url-input');
      bridge.serverUrl = urlInput ? urlInput.value.trim() : bridge.serverUrl;
      saveBridgeConfig({ enabled: true, serverUrl: bridge.serverUrl });
      try {
        const res = await syncWithLocalBridge(state, bridge.serverUrl);
        state = res.state;
        bridge.online = true;
        renderView();
        showToast(`Bridge synced (${res.direction}).`);
      } catch {
        bridge.online = false;
        renderView();
        showToast('Local bridge offline. Start python3 ai-os/apps/quest_os/server.py.');
      }
      break;
    }

    case 'copy-context': {
      const md = compileAntigravityContextMarkdown(state, refDate);
      await copyToClipboard(md, 'Copied live antigravity_context.md.');
      break;
    }

    case 'copy-nightly-prompt': {
      const prompt = buildNightlyAgentPrompt(state, refDate);
      await copyToClipboard(prompt, 'Copied Stoic Nightly Agent Prompt.');
      break;
    }

    case 'apply-patch': {
      const raw = document.getElementById('patch-input')?.value || '';
      applyPatchFromText(raw, false);
      break;
    }

    case 'rollback-patch': {
      try {
        commitState(rollbackLastPatch(state));
        persist({ syncRemote: true });
        renderView();
        showToast('Rolled back last patch.');
      } catch (err) {
        showToast(err?.message || 'No previous patch to roll back.');
      }
      break;
    }

    case 'copy-scriptable-widget': {
      try {
        const res = await fetch('./ios/questos_widget.js', { cache: 'no-store' });
        if (res.ok) {
          const code = await res.text();
          await copyToClipboard(code, 'Copied Scriptable iPhone 16 Widget code.');
          break;
        }
      } catch {
        // Fallback below
      }
      await copyToClipboard(
        '// Open ai-os/apps/quest_os/ios/questos_widget.js and paste into Scriptable on iPhone 16.',
        'Copied Scriptable widget path.'
      );
      break;
    }

    case 'copy-text': {
      const txt = target.dataset.copy || '';
      if (txt) await copyToClipboard(txt, 'Copied shortcut link.');
      break;
    }

    case 'export-json': {
      downloadBackup(state);
      showToast('Exported QuestOS JSON backup.');
      break;
    }

    case 'trigger-json-import': {
      const input = document.getElementById('json-import-input');
      if (input) {
        input.value = '';
        input.click();
      }
      break;
    }

    case 'reset-demo': {
      state = createSeedState(refDate);
      persist({ syncRemote: true });
      renderView();
      showToast('Reset to QuestOS v4 seed data.');
      break;
    }

    /* Sheet & Breaker Actions */
    case 'close-sheet': {
      closeSheet();
      break;
    }

    case 'open-shutdown': {
      const promptText = buildNightlyAgentPrompt(state, refDate);
      openSheet('shutdown', renderShutdownSheet(state, refDate, promptText));
      break;
    }

    case 'shutdown-go-journal': {
      closeSheet();
      ui.activeTab = 'mindset';
      ui.openMindsetReflections = true;
      renderView();
      break;
    }

    case 'apply-shutdown-patch': {
      const raw = document.getElementById('shutdown-patch-input')?.value || '';
      applyPatchFromText(raw, true);
      break;
    }

    case 'finish-shutdown': {
      commitState(markNightlyShutdownDone(state, refDate, 'Completed nightly 5-minute shutdown.'));
      playDayCleared(isMuted());
      persist({ syncRemote: true });
      closeSheet();
      renderView();
      showToast('Nightly shutdown logged. Sleep floor protected.');
      break;
    }

    case 'breaker-toggle': {
      toggleBreakerPacer();
      break;
    }

    case 'breaker-reset': {
      stopBreakerTimer();
      captureBreakerInputs();
      breaker.secondsLeft = 60;
      openSheet('breaker', renderCircuitBreakerSheet(breaker));
      break;
    }

    case 'breaker-pick-action': {
      captureBreakerInputs();
      breaker.nextAction = target.dataset.val || '';
      const actEl = document.getElementById('breaker-next-action');
      if (actEl) actEl.value = breaker.nextAction;
      playSoftTap(isMuted());
      break;
    }

    case 'breaker-complete': {
      captureBreakerInputs();
      commitState(
        logCircuitBreakerRun(state, refDate, {
          durationSec: 60 - breaker.secondsLeft,
          inMyControl: breaker.inMyControl,
          outsideMyControl: breaker.outsideMyControl,
          nextAction: breaker.nextAction,
        })
      );
      breaker.secondsLeft = 60;
      breaker.inMyControl = '';
      breaker.outsideMyControl = '';
      breaker.nextAction = '';
      playFocusBell(isMuted());
      persist({ syncRemote: true });
      closeSheet();
      renderView();
      showToast('Stoic reset logged. Execute the single next action.');
      break;
    }

    default:
      break;
  }
}

function applyPatchFromText(raw, closeAfter = false) {
  try {
    const parsed = extractPatchJSON(raw);
    const validation = validateQuestOSPatch(parsed, state);
    if (!validation.valid) {
      showToast(validation.errors?.[0] || 'Patch validation failed.');
      return;
    }
    const rawSummary = summarizePatch(parsed);
    const applied = commitState(applyQuestOSPatch(state, parsed));
    const summaryText = Array.isArray(applied?.summary)
      ? applied.summary.join(', ')
      : typeof applied?.summary === 'string'
        ? applied.summary
        : Array.isArray(rawSummary)
          ? rawSummary.join(', ')
          : typeof rawSummary === 'string'
            ? rawSummary
            : 'state updated';
    ui.patchDraft = '';
    persist({ syncRemote: true });
    if (closeAfter) closeSheet();
    renderView();
    showToast(`Patch applied: ${summaryText}.`);
  } catch (err) {
    showToast(err?.message || 'Invalid JSON patch.');
  }
}

/* --------------------------------------------------------------------------
 * Global Event Listeners
 * -------------------------------------------------------------------------- */

function initEventListeners() {
  // Rauno Flashlight pointer-tracking (--mx, --my)
  document.addEventListener('pointermove', (e) => {
    const tab = e.target?.closest?.('.flashlight-tab');
    if (!tab) return;
    const rect = tab.getBoundingClientRect();
    tab.style.setProperty('--mx', `${Math.round(e.clientX - rect.left)}px`);
    tab.style.setProperty('--my', `${Math.round(e.clientY - rect.top)}px`);
  });

  // Pointer swipe on Today carousel
  document.addEventListener('pointerdown', (e) => {
    const vp = e.target?.closest?.('#today-deck-viewport');
    if (!vp) return;
    swipeStartX = e.clientX;
  });

  document.addEventListener('pointerup', (e) => {
    if (swipeStartX === null) return;
    const dx = e.clientX - swipeStartX;
    swipeStartX = null;
    if (ui.activeTab !== 'today') return;
    if (dx < -42) goToTodaySlide(ui.todaySlide + 1);
    else if (dx > 42) goToTodaySlide(ui.todaySlide - 1);
  });

  // Resize keeps carousel centered & syncs responsive side-by-side 3D world
  window.addEventListener('resize', () => {
    if (ui.activeTab === 'today') applyCarouselTransform(false);
    syncSanctuaryBackdrop();
  });

  // Top bar buttons
  document.getElementById('top-sync-btn')?.addEventListener('click', () => {
    playSoftTap(isMuted());
    if (isSyncConfigured(cloud.config)) {
      runCloudSync({ silent: false });
    } else {
      syncJournalDraftFromDOM();
      ui.activeTab = 'system';
      ui.systemSection = 'sync';
      renderView();
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  });

  document.getElementById('sos-btn')?.addEventListener('click', () => {
    playSoftTap(isMuted());
    openSheet('breaker', renderCircuitBreakerSheet(breaker));
  });

  document.getElementById('theme-btn')?.addEventListener('click', () => {
    state.profile.theme = state.profile.theme === 'light' ? 'dark' : 'light';
    playSoftTap(isMuted());
    persist();
    updateTopChrome();
    syncSanctuaryBackdrop();
    if (ui.activeTab === 'system' && ui.systemSection === 'kit') renderView();
    showToast(state.profile.theme === 'light' ? 'Are.na Warm Paper Light active.' : 'Living Sanctuary Dark active.');
  });

  // 5-Tab Liquid Glass Dock
  document.getElementById('tab-dock')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.tab-btn');
    if (!btn || !btn.dataset.tab) return;
    if (ui.activeTab === btn.dataset.tab) return;
    syncJournalDraftFromDOM();
    ui.activeTab = btn.dataset.tab;
    ui.openFocusPicker = false;
    if (ui.activeTab !== 'arcs' && !isDesktopSideBySide()) {
      ui.arcsWorldRevealed = false;
    }
    playSoftTap(isMuted());
    renderView();
    window.scrollTo({ top: 0, behavior: 'instant' });
  });

  // Sheet close & escape
  document.getElementById('sheet-close')?.addEventListener('click', closeSheet);
  document.getElementById('sheet-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'sheet-backdrop') closeSheet();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (ui.activeSheet) closeSheet();
      else if (ui.openFocusPicker) {
        ui.openFocusPicker = false;
        renderView();
      } else if (ui.arcsWorldRevealed) {
        ui.arcsWorldRevealed = false;
        ui.worldViewMode = 'depth';
        disposeSanctuary3D();
        renderView();
      }
    }
  });

  // Delegated data-action clicks
  document.addEventListener('click', (e) => {
    // Close Focus picker if clicking outside
    if (ui.openFocusPicker && !e.target.closest('.v4-picker-wrap')) {
      ui.openFocusPicker = false;
      renderView();
    }
    const el = e.target.closest('[data-action]');
    if (!el) return;
    handleAction(el.dataset.action, el);
  });

  // Live input handlers
  document.addEventListener('input', (e) => {
    const target = e.target;
    if (target.id === 'capture-input') {
      ui.captureDraft = target.value;
      const preview = document.getElementById('capture-preview');
      if (preview) preview.innerHTML = renderCapturePreviewHTML(target.value, refDate);
    } else if (target.dataset?.deckField) {
      ui.stoicDeckDraft[target.dataset.deckField] = target.value;
    } else if (target.id === 'patch-input') {
      ui.patchDraft = target.value;
    }
  });

  // Delegated form submissions
  document.addEventListener('submit', async (e) => {
    const form = e.target;
    if (!form || !form.id) return;
    e.preventDefault();

    if (form.id === 'today-add-objective-form' || form.id === 'focus-add-objective-form') {
      const qId = form.dataset.questId;
      const input = form.querySelector('input');
      const title = (input?.value || '').trim();
      if (!qId || !title) return;
      commitState(addQuestObjective(state, refDate, qId, { title }));
      playSoftTap(isMuted());
      persist({ syncRemote: true });
      renderView();
      showToast(`Added objective: ${title}.`);
      return;
    }

    if (form.id === 'add-pillar-objective-form') {
      const pillarId = form.dataset.pillar || 'academics';
      const title = document.getElementById('po-title')?.value?.trim();
      const deadline = document.getElementById('po-deadline')?.value || null;
      if (!title) return;
      commitState(addPillarObjective(state, refDate, pillarId, { title, deadline }));
      playQuestComplete(isMuted());
      persist({ syncRemote: true });
      closeSheet();
      renderView();
      showToast(`Objective added to ${pillarId}.`);
      return;
    }

    if (form.id === 'reading-edit-form') {
      const title = document.getElementById('reading-title-input')?.value?.trim();
      const pageTotal = Number(document.getElementById('reading-page-total')?.value) || 192;
      if (title) {
        commitState(updateReadingSession(state, { title, pageTotal }));
        persist({ syncRemote: true });
        renderView();
        showToast('Reading session updated.');
      }
      return;
    }

    if (form.id === 'reading-article-form') {
      const input = document.getElementById('reading-article-input');
      const article = (input?.value || '').trim();
      if (!article) return;
      const existing = Array.isArray(state.readingSession?.articles) ? state.readingSession.articles : [];
      commitState(updateReadingSession(state, { articles: [...existing, article] }));
      playSoftTap(isMuted());
      persist({ syncRemote: true });
      renderView();
      showToast('Article added.');
      return;
    }

    if (form.id === 'quick-capture-form') {
      const input = document.getElementById('capture-input');
      const raw = (input?.value || '').trim();
      if (!raw) return;
      const res = commitState(applyNaturalCapture(state, raw, refDate));
      ui.captureDraft = '';
      playQuestComplete(isMuted());
      persist({ syncRemote: true });
      renderView();
      if (res?.parsed?.kind === 'event' && res.created) {
        showToast(`Event scheduled: ${res.created.title}.`);
      } else if (res?.created) {
        showToast(`Captured quest: ${res.created.title}.`);
      }
      return;
    }

    if (form.id === 'journal-form') {
      syncJournalDraftFromDOM();
      const d = ui.journalDraft;
      if (!d.body.trim() && !d.title.trim()) {
        showToast('Write a line in your reflection or title first.');
        return;
      }
      const minorChanges = [d.changeOne, d.changeTwo].map((s) => String(s || '').trim()).filter(Boolean);
      const payload = {
        date: d.date || refDate,
        title: d.title.trim() || `Reflection · ${d.date || refDate}`,
        body: d.body.trim(),
        minorChanges,
        whatBotheredMe: d.whatBotheredMe.trim(),
        inMyControl: d.inMyControl.trim(),
        outsideMyControl: d.outsideMyControl.trim(),
        philosophyLenses: d.philosophyLenses?.length ? d.philosophyLenses : ['stoicism'],
      };
      if (d.id) {
        commitState(updateJournalEntry(state, d.id, payload));
        showToast('Reflection updated.');
      } else {
        commitState(addJournalEntry(state, payload));
        ui.journalDraft = createBlankJournalDraft();
        showToast('Reflection saved locally.');
      }
      playQuestComplete(isMuted());
      persist({ syncRemote: true });
      renderView();
      return;
    }

    if (form.id === 'custom-detour-form') {
      const title = document.getElementById('detour-title')?.value?.trim();
      const startTime = document.getElementById('detour-start')?.value || '15:00';
      const durationMin = Number(document.getElementById('detour-dur')?.value) || 45;
      if (!title) return;
      const res = commitState(
        applySpontaneousDetour(state, refDate, { title, startTime, durationMin, pillar: 'joy_social' })
      );
      const shiftedCount = (res?.shiftedBlocks || []).length;
      persist({ syncRemote: true });
      closeSheet();
      renderView();
      showToast(`Detour applied · ${shiftedCount} flex block${shiftedCount === 1 ? '' : 's'} shifted.`);
      return;
    }

    if (form.id === 'add-quest-form') {
      const title = document.getElementById('aq-title')?.value?.trim();
      if (!title) return;
      const priority = document.getElementById('aq-priority')?.value || 'p1';
      const tier = priority === 'p3' ? 'vitality' : priority === 'p2' ? 'side' : 'main';
      commitState(
        addQuest(state, refDate, {
          title,
          pillar: document.getElementById('aq-pillar')?.value || 'academics',
          priority,
          tier,
          durationMin: Number(document.getElementById('aq-dur')?.value) || 45,
          timeSlot: document.getElementById('aq-slot')?.value || 'morning_lhc',
        })
      );
      playSoftTap(isMuted());
      persist({ syncRemote: true });
      closeSheet();
      renderView();
      showToast(`Added quest: ${title}.`);
      return;
    }

    if (form.id === 'add-event-form') {
      const title = document.getElementById('ae-title')?.value?.trim();
      const date = document.getElementById('ae-date')?.value || refDate;
      const startTime = document.getElementById('ae-start')?.value || '15:00';
      const durationMin = Number(document.getElementById('ae-dur')?.value) || 60;
      const remindDaysBefore = Number(document.getElementById('ae-remind')?.value) || 0;
      const pillar = document.getElementById('ae-pillar')?.value || 'academics';
      const location = document.getElementById('ae-location')?.value?.trim() || '';
      if (!title) return;
      const endTime = minutesToTime(timeToMinutes(startTime) + durationMin);
      commitState(
        addCalendarEvent(state, {
          title,
          date,
          startTime,
          endTime,
          durationMin,
          pillar,
          anchored: true,
          remindDaysBefore,
          location,
        })
      );
      playQuestComplete(isMuted());
      persist({ syncRemote: true });
      closeSheet();
      renderView();
      showToast(`Anchored event saved (${remindDaysBefore}d reminder).`);
      return;
    }

    if (form.id === 'add-slot-form') {
      const title = document.getElementById('as-title')?.value?.trim();
      if (!title) return;
      const parity = state.profile?.activeWeekParity === 'B' ? 'B' : 'A';
      commitState(
        addScheduleSlot(state, parity, ui.selectedDay, {
          title,
          start: document.getElementById('as-start')?.value || '10:00',
          end: document.getElementById('as-end')?.value || '11:30',
          pillar: document.getElementById('as-pillar')?.value || 'academics',
          anchored: document.getElementById('as-anchored')?.value === 'true',
        })
      );
      persist({ syncRemote: true });
      closeSheet();
      renderView();
      showToast(`Added slot to ${ui.selectedDay.toUpperCase()}.`);
      return;
    }

    if (form.id === 'image-upload-form' && ui.pendingImage) {
      const caption = document.getElementById('img-caption-input')?.value?.trim() || ui.pendingImage.filename;
      const img = ui.pendingImage;
      let uploadedUrl = null;
      if (bridge.online && img.base64) {
        try {
          const res = await uploadInboxImage(
            {
              filename: img.filename,
              mimeType: img.mimeType,
              dataBase64: img.base64,
              caption,
              date: refDate,
            },
            bridge.serverUrl
          );
          uploadedUrl = res?.item?.url || `/media/${encodeURIComponent(res?.item?.filename || img.filename)}`;
        } catch {
          // Offline fallback stores preview locally
        }
      }
      commitState(
        addInboxMediaItem(state, {
          filename: img.filename,
          mimeType: img.mimeType,
          caption,
          date: refDate,
          url: uploadedUrl,
          dataUrl: uploadedUrl ? null : img.dataUrl,
        })
      );
      ui.pendingImage = null;
      playQuestComplete(isMuted());
      persist({ syncRemote: true });
      closeSheet();
      renderView();
      showToast('Image added to Agentic OS Inbox.');
    }
  });

  // Hidden file inputs
  document.getElementById('camera-capture-input')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
      ui.pendingImage = {
        filename: file.name || `snap_${Date.now()}.jpg`,
        mimeType: file.type || 'image/jpeg',
        dataUrl,
        base64,
        caption: '',
      };
      openSheet('image-upload', renderImageUploadSheet(ui.pendingImage));
    };
    reader.readAsDataURL(file);
  });

  document.getElementById('ics-import-input')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then(handleIcsText).catch(() => showToast('Failed to read .ics file.'));
  });

  document.getElementById('json-import-input')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    file
      .text()
      .then((text) => {
        state = parseImportedJSON(text);
        persist({ syncRemote: true });
        renderView();
        showToast('Backup JSON restored cleanly.');
      })
      .catch((err) => showToast(err?.message || 'Invalid backup file.'));
  });
}

/* --------------------------------------------------------------------------
 * Bootstrap
 * -------------------------------------------------------------------------- */

function initStaticChromeIcons() {
  document.querySelectorAll('#tab-dock .tab-icon[data-icon]').forEach((el) => {
    el.innerHTML = icon(el.dataset.icon, 19);
  });
  const closeBtn = document.getElementById('sheet-close');
  if (closeBtn) closeBtn.innerHTML = icon('x', 16);
  const topWorldIcon = document.getElementById('top-world-icon');
  if (topWorldIcon) topWorldIcon.innerHTML = icon('home', 12);
}

function handleStartupUrlParams() {
  try {
    const url = new URL(window.location.href);
    const pairCfg = parseDevicePairParams(window.location.href);
    if (pairCfg && pairCfg.token && pairCfg.repo) {
      const existing = getSyncConfig();
      saveSyncConfig({
        repo: pairCfg.repo,
        file: pairCfg.file || DEFAULT_SYNC_FILE,
        token: pairCfg.token,
        deviceName: existing?.deviceName || (/iPhone/i.test(navigator.userAgent) ? 'iPhone 16' : /iPad/i.test(navigator.userAgent) ? 'iPad' : 'Mac'),
        lastSyncAt: existing?.lastSyncAt || null,
      });
      cloud.config = getSyncConfig();
      cloud.status = 'syncing';
      url.searchParams.delete('pair');
      if (url.hash && url.hash.includes('pair=')) {
        url.hash = '';
      }
      window.history.replaceState({}, '', url.toString());
      setTimeout(() => {
        showToast('Device paired! Syncing private GitHub repo...');
        runCloudSync({ silent: false });
      }, 200);
    }

    const captureText = url.searchParams.get('capture');
    if (captureText && captureText.trim()) {
      const res = commitState(applyNaturalCapture(state, captureText.trim(), refDate));
      persist({ syncRemote: true });
      url.searchParams.delete('capture');
      window.history.replaceState({}, '', url.toString());
      setTimeout(() => {
        showToast(
          res?.parsed?.kind === 'event' && res.created
            ? `Action Button event: ${res.created.title}`
            : `Action Button capture: ${res?.created?.title || captureText}`
        );
      }, 250);
    }
    const hashTab = (window.location.hash || '').replace('#', '').toLowerCase();
    if (hashTab === 'journal') ui.activeTab = 'mindset';
    else if (VALID_TABS.has(hashTab)) ui.activeTab = hashTab;
  } catch {
    // Ignore non-standard URL environments
  }
}

async function probeBridgeSilently() {
  if (typeof window === 'undefined' || !window.location.protocol.startsWith('http')) return;
  try {
    const adapter = new LocalBridgeAdapter({ serverUrl: bridge.serverUrl });
    const h = await adapter.health();
    if (h && h.ok) {
      bridge.online = true;
      if (ui.activeTab === 'system') renderView();
    }
  } catch {
    bridge.online = false;
  }
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

ensureDefaultFocusQuest();
initStaticChromeIcons();
handleStartupUrlParams();
initEventListeners();
renderView();
probeBridgeSilently();
registerServiceWorker();
if (isSyncConfigured(cloud.config) && cloud.status !== 'syncing') {
  runCloudSync({ silent: true });
}
