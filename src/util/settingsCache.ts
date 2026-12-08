// Shared in-memory cache and background preloader for mostly-static or asynchronously
// measured Settings data (Storage usage, Crash logs, History, Hardware report, Transfer
// methods, Default file manager status, Index RAM estimate, Resource usage).

import {
  api,
  type ActivitySnapshot,
  type CacheEntry,
  type CrashLog,
  type DefaultFmStatus,
  type FullReport,
  type HistoryInfo,
  type IndexMemoryEstimate,
  type MethodsReport,
  type ResourceUsage,
} from "../api";
import { isMobileOs } from "./native";

export interface SettingsCacheState {
  cacheUsage: CacheEntry[] | null;
  historyInfo: HistoryInfo | null;
  crashFolder: string | null;
  crashLogs: CrashLog[] | null;
  indexMemoryEstimate: IndexMemoryEstimate | null;
  transferMethods: MethodsReport | null;
  defaultFmStatus: DefaultFmStatus | null;
  resourceUsage: ResourceUsage | null;
  systemReport: FullReport | null;
  activityLogSnap: ActivitySnapshot | null;
}

const state: SettingsCacheState = {
  cacheUsage: null,
  historyInfo: null,
  crashFolder: null,
  crashLogs: null,
  indexMemoryEstimate: null,
  transferMethods: null,
  defaultFmStatus: null,
  resourceUsage: null,
  systemReport: null,
  activityLogSnap: null,
};

let inFlight: Promise<void> | null = null;
let lastPrefetchAt = 0;
const PREFETCH_COOLDOWN_MS = 2500;

export function getSettingsCache(): Readonly<SettingsCacheState> {
  return state;
}

export function setSettingsCache(patch: Partial<SettingsCacheState>): void {
  Object.assign(state, patch);
}

export function invalidateSettingsCache(keys?: (keyof SettingsCacheState)[]): void {
  if (!keys) {
    for (const k of Object.keys(state) as (keyof SettingsCacheState)[]) {
      state[k] = null;
    }
    return;
  }
  for (const k of keys) {
    state[k] = null;
  }
}

/**
 * Warm mostly-static / async Settings panels as soon as Settings opens so every section
 * renders cached data immediately while refreshing live figures in the background.
 */
export function prefetchSettingsData(opts?: { os?: string; force?: boolean }): Promise<void> {
  const now = Date.now();
  if (inFlight && !opts?.force) return inFlight;
  if (!opts?.force && state.cacheUsage && now - lastPrefetchAt < PREFETCH_COOLDOWN_MS) {
    return Promise.resolve();
  }
  lastPrefetchAt = now;
  const mobile = isMobileOs(opts?.os ?? "");
  const tasks: Promise<unknown>[] = [
    api.cacheUsage().then((v) => { state.cacheUsage = v; }).catch(() => {}),
    api.historyInfo().then((v) => { state.historyInfo = v; }).catch(() => {}),
    api.crashFolder().then((v) => { state.crashFolder = v; }).catch(() => {}),
    api.crashLogs().then((v) => { state.crashLogs = v; }).catch(() => {}),
    api.indexMemoryEstimate().then((v) => { state.indexMemoryEstimate = v; }).catch(() => {}),
    api.transferMethods().then((v) => { state.transferMethods = v; }).catch(() => {}),
    api.resourceUsage().then((v) => { state.resourceUsage = v; }).catch(() => {}),
    api.systemReport(false).then((v) => { state.systemReport = v; }).catch(() => {}),
    api.activityLog(0).then((v) => { state.activityLogSnap = v; }).catch(() => {}),
  ];
  if (!mobile) {
    tasks.push(api.defaultFmStatus().then((v) => { state.defaultFmStatus = v; }).catch(() => {}));
  }
  inFlight = Promise.all(tasks)
    .then(() => {})
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}

export function _resetSettingsCacheForTest(): void {
  invalidateSettingsCache();
  inFlight = null;
  lastPrefetchAt = 0;
}
