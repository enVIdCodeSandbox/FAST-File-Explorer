/**
 * Per-cell live telemetry tracker and micro-store for Settings -> Storage.
 *
 * Tracks write and background scan speeds (bytes/s for Disk and Memory, items/s
 * for Items) and bounded sparkline history per cache bucket while notifying ONLY
 * the exact cell or row widget whose value/rate changed.
 */

import type { CacheEntry } from "../api";
import { formatCount, formatSize } from "./format";

export type StorageColumn = "disk" | "memory" | "items";

export const STORAGE_HISTORY_LEN = 28;
const LINGER_MS = 8000;

export interface CacheRowActivity {
  diskRate: number;
  memoryRate: number;
  itemsRate: number;
  writesRate: number;
  totalWrites: number;
  diskPeak: number;
  memoryPeak: number;
  itemsPeak: number;
  diskHistory: number[];
  memoryHistory: number[];
  itemsHistory: number[];
  writesHistory: number[];
  active: boolean;
  lingerUntilMs: number;
  lastDisk: number;
  lastMemory: number;
  lastItems: number;
  lastScanItems: number;
  lastScanBytes: number;
  lastWriteCount: number;
  lastSampleMs: number;
}

export interface CellSnapshot {
  value: number;
  rate: number;
  active: boolean;
}

export interface ActivitySnapshot {
  visible: boolean;
  expanded: boolean;
  active: boolean;
  diskRate: number;
  memoryRate: number;
  itemsRate: number;
  writesRate: number;
  totalWrites: number;
  diskPeak: number;
  memoryPeak: number;
  itemsPeak: number;
  diskHistory: number[];
  memoryHistory: number[];
  itemsHistory: number[];
  writesHistory: number[];
}

export interface TotalsSnapshot {
  diskBytes: number;
  memoryBytes: number;
}

export interface ClearImpactInfo {
  title: string;
  target: string;
  effect: string;
  destructive: boolean;
}

const CLEAR_EFFECTS: Record<string, string> = {
  thumbnails: "Deletes cached image, video, and document preview PNGs from disk. Thumbnails will regenerate automatically as you browse folders.",
  index: "Removes the saved search index from disk and RAM. File search will scan folders live until background indexing finishes rebuilding it.",
  listings: "Clears cached folder listings from memory and persistent disk storage. Revisiting folders will read directly from the drive or server again.",
  iconpacks: "Removes downloaded custom icon packs from disk. Already-assigned custom icons keep working, and packs can be re-downloaded at any time.",
  crashlogs: "Permanently deletes all saved diagnostic crash logs from disk.",
  sizes: "Erases remembered subfolder sizes. Sizes will be recalculated in the background the next time you open those folders.",
  usage: "Removes saved Disk Usage treemap snapshots. Future Disk Usage opens will re-scan folders from scratch.",
  history: "Clears past transfer speed history used to predict copy ETAs and choose copy methods. Starts learning again from future transfers.",
  predictions: "Erases your learned folder & file access profile, file-type habits, and navigation pathways used for smart caching and quick suggestions.",
  hardware: "Deletes the cached hardware summary shown on the About page; it is recreated automatically next time it is opened.",
  scratch: "Removes temporary staging files left behind by administrator operations.",
};

/** Describe which cache is about to be cleared and what clearing it does. */
export function describeClearCache(
  entry: CacheEntry | null,
  totals?: TotalsSnapshot,
): ClearImpactInfo {
  if (!entry) {
    const scope = totals
      ? `${formatSize(totals.diskBytes)} on disk · ${formatSize(totals.memoryBytes)} in memory`
      : "all temporary and learned caches";
    return {
      title: "Clear all caches?",
      target: `Every rebuildable cache and learned history (${scope})`,
      effect:
        "Deletes thumbnails, search index, folder listings, folder sizes, disk usage snapshots, hardware details, scratch files, transfer history, and folder predictions. Settings, pins, tabs, icon packs, and crash logs are kept.",
      destructive: true,
    };
  }
  const parts: string[] = [];
  if (entry.diskBytes > 0) parts.push(`${formatSize(entry.diskBytes)} on disk`);
  if (entry.memoryBytes > 0) parts.push(`${formatSize(entry.memoryBytes)} in memory`);
  if (entry.items > 0) parts.push(`${formatCount(entry.items)} items`);
  return {
    title: `Clear ${entry.label.toLowerCase()}?`,
    target: parts.length ? `${entry.label} (${parts.join(" · ")})` : entry.label,
    effect:
      CLEAR_EFFECTS[entry.id] ??
      (entry.rebuildable
        ? "Deletes this cache; it will rebuild automatically as you use the app."
        : "Erases what the app learned here; it starts learning again from scratch."),
    destructive: !entry.rebuildable || entry.id === "crashlogs",
  };
}

export function formatBytesRate(bytesPerSec: number): string {
  if (!Number.isFinite(bytesPerSec) || bytesPerSec <= 0) return "0 B/s";
  return `${formatSize(bytesPerSec)}/s`;
}

export function formatItemsRate(itemsPerSec: number): string {
  if (!Number.isFinite(itemsPerSec) || itemsPerSec <= 0) return "0 items/s";
  if (itemsPerSec < 0.5) {
    const perMin = itemsPerSec * 60;
    return `${perMin < 10 ? perMin.toFixed(1) : formatCount(perMin)} items/min`;
  }
  if (Math.abs(itemsPerSec - 1) < 0.05) return "1 item/s";
  if (itemsPerSec < 10) return `${itemsPerSec.toFixed(1)} items/s`;
  return `${formatCount(itemsPerSec)} items/s`;
}

export function formatWritesRate(writesPerMin: number): string {
  if (!Number.isFinite(writesPerMin) || writesPerMin <= 0) return "0 writes/min";
  if (Math.abs(writesPerMin - 1) < 0.05) return "1 write/min";
  if (writesPerMin < 10) return `${writesPerMin.toFixed(1)} writes/min`;
  return `${formatCount(writesPerMin)} writes/min`;
}

export function formatColumnRate(col: StorageColumn, rate: number): string {
  return col === "items" ? formatItemsRate(rate) : formatBytesRate(rate);
}

function appendPoint(series: number[], value: number, maxLen: number): number[] {
  const next = series.length >= maxLen ? series.slice(series.length - maxLen + 1) : [...series];
  next.push(value);
  return next;
}

/** Update per-column positive write/scan rates and sparkline history for one cache entry. */
export function pushCacheSample(
  prev: CacheRowActivity | undefined,
  entry: CacheEntry,
  nowMs: number,
  maxLen: number = STORAGE_HISTORY_LEN,
): CacheRowActivity {
  const active = !!entry.active;
  const scanItems = entry.scanItems ?? 0;
  const scanBytes = entry.scanBytes ?? 0;
  const writeCount = entry.writeCount ?? 0;
  if (!prev) {
    return {
      diskRate: 0,
      memoryRate: 0,
      itemsRate: 0,
      writesRate: 0,
      totalWrites: writeCount,
      diskPeak: 0,
      memoryPeak: 0,
      itemsPeak: 0,
      diskHistory: active ? [0] : [],
      memoryHistory: active ? [0] : [],
      itemsHistory: active ? [0] : [],
      writesHistory: active ? [0] : [],
      active,
      lingerUntilMs: active ? nowMs + LINGER_MS : 0,
      lastDisk: entry.diskBytes,
      lastMemory: entry.memoryBytes,
      lastItems: entry.items,
      lastScanItems: scanItems,
      lastScanBytes: scanBytes,
      lastWriteCount: writeCount,
      lastSampleMs: nowMs,
    };
  }
  const dt = Math.max(0.05, (nowMs - prev.lastSampleMs) / 1000);
  const diskRate = Math.max(0, entry.diskBytes - prev.lastDisk) / dt;
  const committedMemDelta = Math.max(0, entry.memoryBytes - prev.lastMemory);
  const scanMemDelta = scanBytes > prev.lastScanBytes ? scanBytes - prev.lastScanBytes : 0;
  const memoryRate = (committedMemDelta > 0 ? committedMemDelta : scanMemDelta) / dt;

  const committedItemDelta = Math.max(0, entry.items - prev.lastItems);
  const scanItemDelta = scanItems > prev.lastScanItems ? scanItems - prev.lastScanItems : 0;
  const itemsRate = (committedItemDelta > 0 ? committedItemDelta : scanItemDelta) / dt;

  const writesDelta = Math.max(0, writeCount - prev.lastWriteCount);
  const writesRate = (writesDelta / dt) * 60;

  const hasMovement = active || diskRate > 0 || memoryRate > 0 || itemsRate > 0 || writesDelta > 0;
  const shouldRecord = hasMovement || prev.lingerUntilMs > nowMs;

  return {
    diskRate,
    memoryRate,
    itemsRate,
    writesRate,
    totalWrites: writeCount,
    diskPeak: Math.max(prev.diskPeak, diskRate),
    memoryPeak: Math.max(prev.memoryPeak, memoryRate),
    itemsPeak: Math.max(prev.itemsPeak, itemsRate),
    diskHistory: shouldRecord ? appendPoint(prev.diskHistory, diskRate, maxLen) : prev.diskHistory,
    memoryHistory: shouldRecord ? appendPoint(prev.memoryHistory, memoryRate, maxLen) : prev.memoryHistory,
    itemsHistory: shouldRecord ? appendPoint(prev.itemsHistory, itemsRate, maxLen) : prev.itemsHistory,
    writesHistory: shouldRecord ? appendPoint(prev.writesHistory, writesRate, maxLen) : prev.writesHistory,
    active: active || writesDelta > 0,
    lingerUntilMs: hasMovement ? nowMs + LINGER_MS : prev.lingerUntilMs,
    lastDisk: entry.diskBytes,
    lastMemory: entry.memoryBytes,
    lastItems: entry.items,
    lastScanItems: scanItems,
    lastScanBytes: scanBytes,
    lastWriteCount: writeCount,
    lastSampleMs: nowMs,
  };
}

/**
 * Targeted micro-store so polling only invalidates the exact `(rowId, col)` cells
 * and `(rowId, activity)` graphs that changed.
 */
export class StorageActivityStore {
  private entries = new Map<string, CacheEntry>();
  private activities = new Map<string, CacheRowActivity>();
  private expanded = new Set<string>();
  private rowIds: string[] = [];
  private cellSnaps = new Map<string, CellSnapshot>();
  private activitySnaps = new Map<string, ActivitySnapshot>();
  private totalsSnap: TotalsSnapshot = { diskBytes: 0, memoryBytes: 0 };

  private listListeners = new Set<() => void>();
  private totalsListeners = new Set<() => void>();
  private cellListeners = new Map<string, Set<() => void>>();
  private activityListeners = new Map<string, Set<() => void>>();

  subscribeList = (cb: () => void): (() => void) => {
    this.listListeners.add(cb);
    return () => this.listListeners.delete(cb);
  };

  getRowMetaList = (): string[] => this.rowIds;

  getEntry(id: string): CacheEntry | undefined {
    return this.entries.get(id);
  }

  subscribeTotals = (cb: () => void): (() => void) => {
    this.totalsListeners.add(cb);
    return () => this.totalsListeners.delete(cb);
  };

  getTotals = (): TotalsSnapshot => this.totalsSnap;

  subscribeCell(id: string, col: StorageColumn, cb: () => void): () => void {
    const key = `${id}:${col}`;
    let set = this.cellListeners.get(key);
    if (!set) {
      set = new Set();
      this.cellListeners.set(key, set);
    }
    set.add(cb);
    return () => {
      set!.delete(cb);
      if (set!.size === 0) this.cellListeners.delete(key);
    };
  }

  getCellSnapshot(id: string, col: StorageColumn): CellSnapshot {
    const key = `${id}:${col}`;
    const existing = this.cellSnaps.get(key);
    if (existing) return existing;
    const snap = this.computeCell(id, col);
    this.cellSnaps.set(key, snap);
    return snap;
  }

  subscribeActivity(id: string, cb: () => void): () => void {
    let set = this.activityListeners.get(id);
    if (!set) {
      set = new Set();
      this.activityListeners.set(id, set);
    }
    set.add(cb);
    return () => {
      set!.delete(cb);
      if (set!.size === 0) this.activityListeners.delete(id);
    };
  }

  getActivitySnapshot(id: string): ActivitySnapshot {
    const existing = this.activitySnaps.get(id);
    if (existing) return existing;
    const snap = this.computeActivity(id);
    this.activitySnaps.set(id, snap);
    return snap;
  }

  toggleExpanded(id: string): void {
    if (this.expanded.has(id)) this.expanded.delete(id);
    else this.expanded.add(id);
    this.syncActivity(id);
  }

  /** Set the full row table (used on mount and after Clear). */
  setAll(rows: CacheEntry[], nowMs: number = performance.now()): void {
    const nextIds = rows.map((r) => r.id);
    const listChanged =
      nextIds.length !== this.rowIds.length || nextIds.some((id, idx) => id !== this.rowIds[idx]);
    if (listChanged) {
      this.rowIds = nextIds;
    }
    for (const r of rows) {
      this.applyRow(r, nowMs);
    }
    this.recomputeTotals();
    if (listChanged) {
      for (const cb of this.listListeners) cb();
    }
  }

  /** Apply partial updates from `cache_usage_active`, touching ONLY changed rows/cells. */
  applyUpdates(rows: CacheEntry[], nowMs: number = performance.now()): void {
    if (rows.length === 0) return;
    for (const r of rows) {
      this.applyRow(r, nowMs);
    }
    this.recomputeTotals();
  }

  /** IDs currently active, lingering, or expanded so the backend keeps cooling rates to zero cleanly. */
  watchIds(nowMs: number = performance.now()): string[] {
    const out = new Set<string>(this.expanded);
    for (const [id, act] of this.activities) {
      if (act.active || act.lingerUntilMs > nowMs || act.diskRate > 0 || act.memoryRate > 0 || act.itemsRate > 0) {
        out.add(id);
      }
    }
    return [...out];
  }

  hasActiveRows(): boolean {
    for (const act of this.activities.values()) {
      if (act.active || act.diskRate > 0 || act.memoryRate > 0 || act.itemsRate > 0) return true;
    }
    return false;
  }

  private applyRow(entry: CacheEntry, nowMs: number): void {
    this.entries.set(entry.id, entry);
    const prevAct = this.activities.get(entry.id);
    const nextAct = pushCacheSample(prevAct, entry, nowMs);
    this.activities.set(entry.id, nextAct);

    this.syncCell(entry.id, "disk");
    this.syncCell(entry.id, "memory");
    this.syncCell(entry.id, "items");
    this.syncActivity(entry.id);
  }

  private computeCell(id: string, col: StorageColumn): CellSnapshot {
    const e = this.entries.get(id);
    const a = this.activities.get(id);
    const value = e ? (col === "disk" ? e.diskBytes : col === "memory" ? e.memoryBytes : e.items) : 0;
    const rate = a ? (col === "disk" ? a.diskRate : col === "memory" ? a.memoryRate : a.itemsRate) : 0;
    return { value, rate, active: rate > 0 };
  }

  private syncCell(id: string, col: StorageColumn): void {
    const key = `${id}:${col}`;
    const prev = this.cellSnaps.get(key);
    const next = this.computeCell(id, col);
    if (
      prev &&
      prev.value === next.value &&
      Math.round(prev.rate * 10) === Math.round(next.rate * 10) &&
      prev.active === next.active
    ) {
      return;
    }
    this.cellSnaps.set(key, next);
    const listeners = this.cellListeners.get(key);
    if (listeners) {
      for (const cb of listeners) cb();
    }
  }

  private computeActivity(id: string): ActivitySnapshot {
    const a = this.activities.get(id);
    const e = this.entries.get(id);
    const isExpanded = this.expanded.has(id);
    const visible = this.entries.has(id);
    return {
      visible,
      expanded: isExpanded,
      active: !!a?.active,
      diskRate: a?.diskRate ?? 0,
      memoryRate: a?.memoryRate ?? 0,
      itemsRate: a?.itemsRate ?? 0,
      writesRate: a?.writesRate ?? 0,
      totalWrites: a?.totalWrites ?? e?.writeCount ?? 0,
      diskPeak: a?.diskPeak ?? 0,
      memoryPeak: a?.memoryPeak ?? 0,
      itemsPeak: a?.itemsPeak ?? 0,
      diskHistory: a?.diskHistory ?? [],
      memoryHistory: a?.memoryHistory ?? [],
      itemsHistory: a?.itemsHistory ?? [],
      writesHistory: a?.writesHistory ?? [],
    };
  }

  private syncActivity(id: string): void {
    const prev = this.activitySnaps.get(id);
    const next = this.computeActivity(id);
    if (
      prev &&
      prev.visible === next.visible &&
      prev.expanded === next.expanded &&
      prev.active === next.active &&
      prev.totalWrites === next.totalWrites &&
      Math.round(prev.writesRate * 10) === Math.round(next.writesRate * 10) &&
      Math.round(prev.diskRate * 10) === Math.round(next.diskRate * 10) &&
      Math.round(prev.memoryRate * 10) === Math.round(next.memoryRate * 10) &&
      Math.round(prev.itemsRate * 10) === Math.round(next.itemsRate * 10) &&
      Math.round(prev.diskPeak * 10) === Math.round(next.diskPeak * 10) &&
      Math.round(prev.memoryPeak * 10) === Math.round(next.memoryPeak * 10) &&
      Math.round(prev.itemsPeak * 10) === Math.round(next.itemsPeak * 10) &&
      prev.diskHistory === next.diskHistory &&
      prev.memoryHistory === next.memoryHistory &&
      prev.itemsHistory === next.itemsHistory &&
      prev.writesHistory === next.writesHistory
    ) {
      return;
    }
    this.activitySnaps.set(id, next);
    const listeners = this.activityListeners.get(id);
    if (listeners) {
      for (const cb of listeners) cb();
    }
  }

  private recomputeTotals(): void {
    let diskBytes = 0;
    let memoryBytes = 0;
    for (const e of this.entries.values()) {
      diskBytes += e.diskBytes;
      memoryBytes += e.memoryBytes;
    }
    if (diskBytes === this.totalsSnap.diskBytes && memoryBytes === this.totalsSnap.memoryBytes) return;
    this.totalsSnap = { diskBytes, memoryBytes };
    for (const cb of this.totalsListeners) cb();
  }
}
