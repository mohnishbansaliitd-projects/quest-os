/**
 * QuestOS v2 — Offline-First LocalStorage Persistence, Safe v1->v2 Migration & Bridge Sync
 */

import { createSeedState, todayISO, validateAndNormalizeState } from './model.js';
import { LocalBridgeAdapter } from './agent_bridge.js';

export const LEGACY_STORAGE_KEY = 'quest_os_iitd_v1';
export const STORAGE_KEY = 'quest_os_iitd_v2';
export const BRIDGE_CFG_KEY = 'quest_os_bridge_cfg_v1';

/**
 * Safely migrates a legacy v1 localStorage record into QuestOS v2 schema
 * without discarding any past logs, XP, or milestones.
 */
export function migrateLocalStorageIfNeeded() {
  try {
    if (typeof localStorage === 'undefined') return { migrated: false, state: null };
    const existingV2 = localStorage.getItem(STORAGE_KEY);
    if (existingV2) return { migrated: false, state: null };

    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!legacyRaw) return { migrated: false, state: null };

    const migrated = validateAndNormalizeState(JSON.parse(legacyRaw));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
    return { migrated: true, state: migrated };
  } catch {
    return { migrated: false, state: null };
  }
}

export function loadLocalState(refDate = todayISO()) {
  try {
    if (typeof localStorage === 'undefined') return createSeedState(refDate);
    migrateLocalStorageIfNeeded();
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState(refDate);
    return validateAndNormalizeState(JSON.parse(raw));
  } catch {
    return createSeedState(refDate);
  }
}

export function saveLocalState(state) {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function loadBridgeConfig() {
  try {
    if (typeof localStorage === 'undefined') return { enabled: false, serverUrl: '' };
    const raw = localStorage.getItem(BRIDGE_CFG_KEY);
    if (!raw) return { enabled: false, serverUrl: '' };
    const parsed = JSON.parse(raw);
    return { enabled: Boolean(parsed.enabled), serverUrl: String(parsed.serverUrl || '') };
  } catch {
    return { enabled: false, serverUrl: '' };
  }
}

export function saveBridgeConfig(cfg) {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.setItem(BRIDGE_CFG_KEY, JSON.stringify({
      enabled: Boolean(cfg.enabled),
      serverUrl: String(cfg.serverUrl || '').trim(),
    }));
    return true;
  } catch {
    return false;
  }
}

export function exportStateJSON(state) {
  return JSON.stringify(state, null, 2);
}

export function parseImportedJSON(text) {
  if (typeof text !== 'string' || !text.trim()) {
    throw new Error('Backup file is empty.');
  }
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Backup file is not valid JSON.');
  }
  return validateAndNormalizeState(parsed);
}

export function downloadBackup(state) {
  const json = exportStateJSON(state);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `quest-os-backup-${todayISO()}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Resolve state safely between localStorage and server.py (ai-os/data/quest_os/state.json)
 * using ISO `profile.updatedAt` timestamps so offline edits are never clobbered.
 */
export async function syncWithLocalBridge(localState, serverUrl = '') {
  const adapter = new LocalBridgeAdapter({ serverUrl });
  const remoteRaw = await adapter.pullState();
  const remote = validateAndNormalizeState(remoteRaw);

  const localTs = Date.parse(localState?.profile?.updatedAt || 0) || 0;
  const remoteTs = Date.parse(remote?.profile?.updatedAt || 0) || 0;

  if (remoteTs > localTs) {
    saveLocalState(remote);
    return { direction: 'pulled', state: remote };
  }
  await adapter.pushState(localState);
  return { direction: 'pushed', state: localState };
}
