// The few things only a phone's own system can do: opening a file in another
// app, the share sheet, asking for access to storage, and coloring the system
// bars. On Android they go through a small object the app's activity adds to
// the page (src-tauri/gen/android/.../MainActivity.kt). Everywhere else the
// object is absent and each function says so. Nothing here depends on the rest
// of the app, so anything may import it.

/** What the Android activity offers the page. Every method is synchronous and takes and returns plain values. */
interface NativeBridge {
  maker(): string;
  model(): string;
  hasAllFilesAccess(): boolean;
  requestAllFilesAccess(): void;
  /** Opens a file in another app. Returns "" when an app took it, else why not. */
  openFile(path: string): string;
  /** Shares files (paths separated by line breaks) through the system's share sheet. Returns "" or why not. */
  shareFiles(paths: string): string;
  /** What another app asked the app to show, as JSON, or "". Collected once. */
  takeOpen?(): string;
  /** Opens the system page where "Open by default" for the app is set. */
  openAppDefaults?(): void;
  /** Opens an external web URL in the system browser. */
  openUrl?(url: string): boolean;
  /** Saves a text file into the device's Downloads folder. Returns JSON {ok, path?, error?}. */
  saveTextFile?(filename: string, content: string): string;
  /** Colors the strips behind the status and navigation bars, and picks dark or light icons for them. */
  setBars(color: string, lightBackground: boolean): void;
}

const bridge = (): NativeBridge | undefined => (globalThis as unknown as { FastNative?: NativeBridge }).FastNative;

export const isMobileOs = (os: string | undefined): boolean => os === "android" || os === "ios";

/** The maker of an Android device from the text its browser identifies itself with. Galaxy model numbers start with SM-. */
export function makerFromUserAgent(ua: string): string {
  if (/\bSM-[A-Z]\d|SAMSUNG|\bGT-[A-Z]\d/i.test(ua)) return "samsung";
  if (/\bPixel\b/i.test(ua)) return "google";
  if (/iPhone|iPad|iPod/i.test(ua)) return "apple";
  return "";
}

/** Who made this device, lower case, or "" when unknown. */
export function deviceMaker(): string {
  try {
    const told = bridge()?.maker();
    if (told) return told.toLowerCase();
  } catch {
    /* an older build of the activity: fall through to the browser's own description */
  }
  return makerFromUserAgent(typeof navigator === "undefined" ? "" : navigator.userAgent);
}

/** Android only: whether the app may read all of shared storage. Null where the question does not apply. */
export function storageAccess(): boolean | null {
  try {
    const b = bridge();
    return b ? b.hasAllFilesAccess() : null;
  } catch {
    return null;
  }
}

/** Android only: open the system page where the person allows access to all files. */
export function askStorageAccess(): void {
  try {
    bridge()?.requestAllFilesAccess();
  } catch {
    /* nothing to ask on this system */
  }
}

/** Open a file in another app. Null: this system has no bridge (use the usual way). "": opened. Otherwise why it could not be. */
export function openOutside(path: string): string | null {
  try {
    const b = bridge();
    return b ? b.openFile(path) : null;
  } catch (e) {
    return String(e);
  }
}

/** Share files through the system's share sheet. Null: not available here. "": shown. Otherwise why not. */
export function shareOutside(paths: string[]): string | null {
  try {
    const b = bridge();
    return b ? b.shareFiles(paths.join("\n")) : null;
  } catch (e) {
    return String(e);
  }
}

/** Android only: make the strips behind the system bars match the app's background. */
export function colorSystemBars(color: string, lightBackground: boolean): void {
  try {
    bridge()?.setBars(color, lightBackground);
  } catch {
    /* an older build of the activity, or not Android */
  }
}

/** Android only: the folder or file another app opened with this one, once. `folder` is "" when only a copy of the file could be had. */
export function takeOpenRequest(): { folder: string; file?: string } | null {
  try {
    const text = bridge()?.takeOpen?.();
    if (!text) return null;
    const asked = JSON.parse(text) as { folder?: string; file?: string };
    return { folder: asked.folder ?? "", file: asked.file };
  } catch {
    return null;
  }
}

/** Android only: show the system page where this app's "Open by default" choices live. False where there is none. */
export function openAppDefaults(): boolean {
  try {
    const b = bridge();
    if (!b?.openAppDefaults) return false;
    b.openAppDefaults();
    return true;
  } catch {
    return false;
  }
}

/** Open an external HTTP(S) URL cleanly on Android, iOS, or desktop fallback. */
export function openExternalUrl(url: string): boolean {
  if (!/^https?:\/\//i.test(url.trim())) return false;
  try {
    if (bridge()?.openUrl?.(url)) return true;
  } catch {
    /* ignore bridge errors and fall back to browser navigation */
  }
  try {
    if (typeof window !== "undefined") {
      const opened = window.open(url, "_blank", "noopener,noreferrer");
      if (opened) return true;
      if (typeof document !== "undefined") {
        const a = document.createElement("a");
        a.href = url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.click();
        return true;
      }
    }
  } catch {
    /* ignore */
  }
  return false;
}

/**
 * Android only: save a plain-text log or file into the public Downloads directory
 * where the user can inspect or attach it. Returns `{ handled: false }` when the
 * native Android bridge isn't present so callers can fall back to `api.saveTextFile`.
 */
export function saveTextFileToDevice(
  filename: string,
  content: string,
): { handled: true; path: string } | { handled: false } {
  try {
    const fn = bridge()?.saveTextFile;
    if (!fn) return { handled: false };
    const parsed = JSON.parse(fn(filename, content)) as { ok?: boolean; path?: string; error?: string };
    if (!parsed.ok) throw new Error(parsed.error || "Could not save file to Downloads.");
    return { handled: true, path: parsed.path || `Downloads/${filename}` };
  } catch (e) {
    if (bridge()?.saveTextFile) throw e;
    return { handled: false };
  }
}
