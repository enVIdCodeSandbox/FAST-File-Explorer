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

export interface DoublePressTracker {
  /**
   * Record or trigger on `mousedown`. Returns `true` when this second press
   * should immediately trigger the open/navigate action.
   */
  onMouseDown: (ev: DoublePressMouseLike, key: string, now?: number) => boolean;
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
  let lastOdd: { key: string; at: number } | null = null;
  let lastTriggered: { key: string; at: number } | null = null;

  return {
    onMouseDown(ev, key, now = Date.now()) {
      if (ev.button !== 0 || ev.ctrlKey || ev.shiftKey || ev.metaKey) {
        lastOdd = null;
        return false;
      }
      // Browser `detail` increments 1, 2, 3, 4... on rapid clicks at the same coordinates,
      // even across fast DOM switches between parent and child folders.
      // Odd presses begin a pair; even presses (>= 2) activate immediately on mouse-down
      // when they match the item pressed on the preceding odd click.
      if (ev.detail >= 2 && ev.detail % 2 === 0) {
        const matched =
          lastOdd !== null &&
          lastOdd.key === key &&
          now - lastOdd.at <= MAX_PRESS_WINDOW_MS;
        lastOdd = null;
        if (matched) {
          lastTriggered = { key, at: now };
          return true;
        }
        return false;
      }
      lastOdd = { key, at: now };
      return false;
    },

    shouldRunDoubleClick(key, now = Date.now()) {
      if (lastTriggered && lastTriggered.key === key && now - lastTriggered.at <= SUPPRESS_DBLCLICK_MS) {
        lastTriggered = null;
        return false;
      }
      lastOdd = null;
      return true;
    },

    reset() {
      lastOdd = null;
      lastTriggered = null;
    },
  };
}
