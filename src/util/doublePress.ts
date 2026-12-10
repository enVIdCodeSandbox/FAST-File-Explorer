// Second-press activation helper so double-clicking folders/files responds
// immediately on the second `mousedown` (matching native FilePilot feel) instead
// of waiting for the second `mouseup` + browser `dblclick` release.

export interface DoublePressMouseLike {
  button: number;
  ctrlKey: boolean;
  shiftKey: boolean;
  metaKey: boolean;
  detail: number;
}

export type ClickCount = 1 | 2 | 3;

export function resolveFolderOpenClicks(
  folderOpenClicks: unknown,
  singleClickFolders: boolean,
  singleClickOpen: boolean,
  hasExplicitFolderClicks = false,
): ClickCount {
  if (singleClickOpen) return 1;
  const n = Number(folderOpenClicks);
  if (hasExplicitFolderClicks && (n === 1 || n === 2 || n === 3)) return n;
  if (n === 1 || n === 3) return n;
  if (singleClickFolders) return 1;
  return 2;
}

export interface DoublePressTracker {
  /**
   * Record or trigger on `mousedown`. Returns `true` when this press reaches
   * `requiredClicks` (default 2) and should immediately trigger open/navigate.
   */
  onMouseDown: (ev: DoublePressMouseLike, key: string, nowOrClicks?: number, maybeNow?: number) => boolean;
  /**
   * Call from `onDoubleClick`: returns `false` if already handled on `mousedown`,
   * or `true` as a fallback for synthetic/assistive triggers without a prior press.
   */
  shouldRunDoubleClick: (key: string, now?: number) => boolean;
  /** Clear any tracked press/trigger state. */
  reset: () => void;
}

const MAX_PRESS_WINDOW_MS = 700;
const SUPPRESS_DBLCLICK_MS = 650;

export function createDoublePressTracker(): DoublePressTracker {
  let streak: { key: string; count: number; at: number } | null = null;
  let lastTriggered: { key: string; at: number } | null = null;

  return {
    onMouseDown(ev, key, nowOrClicks, maybeNow) {
      let requiredClicks = 2;
      let now = Date.now();
      if (maybeNow !== undefined) {
        requiredClicks = nowOrClicks ?? 2;
        now = maybeNow;
      } else if (nowOrClicks !== undefined) {
        if (nowOrClicks <= 3) requiredClicks = nowOrClicks;
        else now = nowOrClicks;
      }
      if (ev.button !== 0 || ev.ctrlKey || ev.shiftKey || ev.metaKey || requiredClicks <= 1) {
        streak = null;
        return false;
      }
      if (streak && streak.key === key && now - streak.at <= MAX_PRESS_WINDOW_MS) {
        streak = { key, count: streak.count + 1, at: now };
      } else {
        streak = { key, count: 1, at: now };
      }
      if (streak.count >= requiredClicks) {
        streak = null;
        lastTriggered = { key, at: now };
        return true;
      }
      return false;
    },

    shouldRunDoubleClick(key, now = Date.now()) {
      if (lastTriggered && lastTriggered.key === key && now - lastTriggered.at <= SUPPRESS_DBLCLICK_MS) {
        lastTriggered = null;
        return false;
      }
      streak = null;
      return true;
    },

    reset() {
      streak = null;
      lastTriggered = null;
    },
  };
}
