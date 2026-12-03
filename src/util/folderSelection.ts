// Scoped per-folder selection memory: returning to a folder restores only that folder's
// selection without leaking selections into or out of any other folder.

const MAX_DIRS = 500;
const byDir = new Map<string, Set<string>>();

export function normSelectionDir(path: string): string {
  const trimmed = path.trim();
  if (/^[a-z]+:\/\//i.test(trimmed)) {
    return trimmed.replace(/\/+$/, "");
  }
  const slashed = trimmed.replace(/\\/g, "/").replace(/\/+$/, "");
  if (!slashed) return "/";
  return /^[a-z]:/i.test(slashed) ? slashed.toLowerCase() : slashed;
}

export function getFolderSelection(path: string): Set<string> {
  const k = normSelectionDir(path);
  const existing = byDir.get(k);
  if (!existing) return new Set();
  // Touch LRU order.
  byDir.delete(k);
  byDir.set(k, existing);
  return new Set(existing);
}

export function rememberFolderSelection(path: string, names: Iterable<string>): void {
  const k = normSelectionDir(path);
  const next = new Set(names);
  byDir.delete(k);
  if (next.size === 0) return;
  byDir.set(k, next);
  while (byDir.size > MAX_DIRS) {
    const oldest = byDir.keys().next().value;
    if (oldest === undefined) break;
    byDir.delete(oldest);
  }
}

export function clearFolderSelections(): void {
  byDir.clear();
}
