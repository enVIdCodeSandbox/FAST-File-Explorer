// Tracks disconnected / undetected devices (phones, cameras, removable/offline drives)
// so sub-labels belonging to them can show warnings, errors are clearly attributed to
// disconnection, and open views can recover cleanly once reconnected.

import type { Device, Drive } from "../api";
import { baseName, isAppLocation, isRemote, splitArchive, splitRemote } from "./path";

export interface DisconnectedDevice {
  /** Human-readable name (e.g. "Pixel 8", "USB Drive (E:)"). */
  name: string;
  /** Root identifier or path (e.g. "mtp://3f9a.../", "E:\\"). */
  root: string;
  kind: "mobile" | "drive";
  /** Short badge reason for compact rows (e.g. "disconnected", "no media", "offline"). */
  reason: string;
}

export interface DeviceSnapshot {
  devices: Device[];
  drives: Drive[];
  os?: string;
  devicesLoaded?: boolean;
  drivesLoaded?: boolean;
}

const MAX_REMEMBERED = 64;
const rememberedMtp = new Map<string, string>();
const rememberedDrives = new Map<string, string>();
const rememberedMountDevices = new Map<string, { name: string; root: string; kind: "mobile" | "drive" }>();
const liveDriveRoots = new Set<string>();
const failedDriveRoots = new Set<string>();

function capMap<K, V>(map: Map<K, V>, key: K, val: V): void {
  if (!map.has(key) && map.size >= MAX_REMEMBERED) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
  map.set(key, val);
}

function capSet<T>(set: Set<T>, val: T): void {
  if (!set.has(val) && set.size >= MAX_REMEMBERED) {
    const oldest = set.values().next().value;
    if (oldest !== undefined) set.delete(oldest);
  }
  set.add(val);
}

export const mtpKeyOf = (path: string | null | undefined): string | null => {
  if (!path || !/^mtp:\/\//i.test(path)) return null;
  const host = splitRemote(path).origin.slice(6).toLowerCase();
  return host || null;
};

const normWin = (p: string) => p.replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();
const normUnix = (p: string) => (p.length > 1 ? p.replace(/\/+$/, "") : p);
const driveKey = (mount: string, os?: string) =>
  os === "windows" || /^[A-Za-z]:/.test(mount) ? normWin(mount) : normUnix(mount.replace(/\\/g, "/"));

/** True for a mounted share representing a `media` share/folder so it is treated as a regular online share even if backend probes mark it offline. */
export function isMediaShareDrive(d: Pick<Drive, "media" | "name" | "mount" | "remote">): boolean {
  if (d.media !== "network") return false;
  if (d.remote && /(?:^|[\\/])media$/i.test(d.remote.replace(/[\\/]+$/, ""))) return true;
  if (/^media(?:\s*\(|$)/i.test(d.name.trim())) return true;
  return /(?:^|\/)media$/i.test(d.mount.replace(/\\/g, "/").replace(/\/+$/, ""));
}

/** True when `drive` is reported online, recently listed without error, or a non-failing `media` share. */
export function isDriveOnline(drive: Drive, os?: string): boolean {
  if (drive.online) return true;
  const key = driveKey(drive.mount, os);
  if (failedDriveRoots.has(key)) return false;
  if (liveDriveRoots.has(key)) return true;
  return isMediaShareDrive(drive);
}

/** Record that a path on a drive loaded cleanly, overriding stale offline flags for that drive. */
export function markPathLive(path: string, drives: Drive[], os?: string): void {
  const drive = findMatchingDrive(path, drives, os);
  if (!drive) return;
  const key = driveKey(drive.mount, os);
  failedDriveRoots.delete(key);
  capSet(liveDriveRoots, key);
}

/** Record that an operation or listing on a drive failed with a disconnect error. */
export function unmarkPathLive(path: string, drives: Drive[], os?: string): void {
  const drive = findMatchingDrive(path, drives, os);
  if (!drive) return;
  const key = driveKey(drive.mount, os);
  liveDriveRoots.delete(key);
  capSet(failedDriveRoots, key);
}

function pathStartsUnder(path: string, root: string, caseInsensitive: boolean): boolean {
  const p = caseInsensitive ? normWin(path) : normUnix(path.replace(/\\/g, "/"));
  const r = caseInsensitive ? normWin(root) : normUnix(root.replace(/\\/g, "/"));
  if (!r) return false;
  if (p === r) return true;
  if (r === "/") return p.startsWith("/");
  return p.startsWith(`${r}/`);
}

function findMatchingDrive(path: string, drives: Drive[], os?: string): Drive | null {
  const ci = os === "windows" || os === "macos" || /^[A-Za-z]:/.test(path);
  let best: Drive | null = null;
  for (const d of drives) {
    if (pathStartsUnder(path, d.mount, ci)) {
      if (!best || d.mount.length > best.mount.length) best = d;
    }
  }
  return best;
}

/** Remember human names and paths of connected devices/drives so they stay identifiable after unplugging. */
export function rememberDevicesAndDrives(devices: Device[], drives: Drive[], os?: string): void {
  for (const d of devices) {
    const key = mtpKeyOf(d.path);
    if (key && d.name) capMap(rememberedMtp, key, d.name);
    if (d.path && !isRemote(d.path) && d.name) {
      capMap(rememberedMountDevices, normUnix(d.path), {
        name: d.name,
        root: normUnix(d.path),
        kind: "mobile",
      });
    }
  }
  const ci = os === "windows";
  for (const dr of drives) {
    if (dr.online) {
      failedDriveRoots.delete(driveKey(dr.mount, os));
    }
    if (dr.mount && dr.name) {
      capMap(rememberedDrives, ci ? normWin(dr.mount) : normUnix(dr.mount), dr.name);
    }
    const isRemovableMount =
      dr.removable ||
      (os === "macos" && /^\/Volumes\//i.test(dr.mount)) ||
      (os === "linux" && /^\/(?:media|run\/media|mnt)\//i.test(dr.mount));
    if (isRemovableMount && dr.mount) {
      capMap(rememberedMountDevices, normUnix(dr.mount), {
        name: dr.name || baseName(dr.mount) || dr.mount,
        root: normUnix(dr.mount),
        kind: "drive",
      });
    }
  }
}

export function clearRememberedDevices(): void {
  rememberedMtp.clear();
  rememberedDrives.clear();
  rememberedMountDevices.clear();
  liveDriveRoots.clear();
  failedDriveRoots.clear();
}

/**
 * Determine whether `path` belongs to a device that is currently disconnected or not connected/detected.
 * Returns `null` if connected, non-device, or if initial device/drive discovery has not finished yet.
 */
export function disconnectedDeviceForPath(path: string | null | undefined, snap: DeviceSnapshot): DisconnectedDevice | null {
  if (!path || isAppLocation(path)) return null;
  const target = splitArchive(path)?.archive ?? path;

  // 1. Plugged-in portable / mobile device over MTP (`mtp://<key>/...`).
  const key = mtpKeyOf(target);
  if (key) {
    if (snap.devicesLoaded === false) return null;
    const match = snap.devices.find((d) => mtpKeyOf(d.path) === key || d.id.toLowerCase() === key);
    if (match && match.path && /^mtp:\/\//i.test(match.path)) {
      return null;
    }
    const name = match?.name || rememberedMtp.get(key) || "Mobile device";
    return {
      name,
      root: `mtp://${key}/`,
      kind: "mobile",
      reason: match && !match.path ? "not connected" : "disconnected",
    };
  }

  // Other network servers (`sftp://`, `ftp://`, `ssh://`, `dav://`) are not hardware devices.
  if (isRemote(target)) return null;

  if (snap.drivesLoaded === false) return null;

  // 2. Mounted drive known to the OS: check whether it is currently offline / no media.
  const drive = findMatchingDrive(target, snap.drives, snap.os);
  if (drive) {
    if (isDriveOnline(drive, snap.os)) return null;
    const letter = /^[A-Za-z]:/.test(drive.mount) ? ` (${drive.mount.slice(0, 2).toUpperCase()})` : "";
    const label = drive.name ? (letter && !drive.name.includes(letter) ? `${drive.name}${letter}` : drive.name) : drive.mount;
    return {
      name: label,
      root: drive.mount,
      kind: "drive",
      reason: drive.removable ? "no media" : "offline",
    };
  }

  // 3. Windows drive letter (`E:\...`) that vanished from `drives` after unplugging.
  const winDriveMatch = /^([A-Za-z]:)(?:[\\/]|$)/.exec(target);
  if (winDriveMatch && snap.drives.length > 0) {
    const root = `${winDriveMatch[1].toUpperCase()}\\`;
    const remembered = rememberedDrives.get(normWin(root));
    const name = remembered ? `${remembered} (${winDriveMatch[1].toUpperCase()})` : `Drive (${winDriveMatch[1].toUpperCase()})`;
    return { name, root, kind: "drive", reason: "disconnected" };
  }

  // 4. Unix/macOS GVFS phone mount or previously seen removable mount that disappeared.
  const unixNorm = target.replace(/\\/g, "/");
  for (const [root, info] of rememberedMountDevices) {
    if (pathStartsUnder(unixNorm, root, snap.os === "macos")) {
      const stillDevice = snap.devices.some((d) => d.path && pathStartsUnder(unixNorm, d.path, snap.os === "macos"));
      if (!stillDevice) {
        return { name: info.name, root: info.root, kind: info.kind, reason: "disconnected" };
      }
    }
  }
  const gvfsMatch = /^(\/(?:run\/user\/\d+\/)?gvfs\/(?:mtp|gphoto2|afc):[^/]+)/i.exec(unixNorm);
  if (gvfsMatch && snap.devicesLoaded !== false) {
    const connected = snap.devices.some((d) => d.path && pathStartsUnder(unixNorm, d.path, false));
    if (!connected) {
      return {
        name: "Mobile device",
        root: gvfsMatch[1],
        kind: "mobile",
        reason: "disconnected",
      };
    }
  }

  return null;
}

/** Whether a single `Device` entry in This PC / Sidebar is currently unable to browse/copy because it isn't connected. */
export function isDeviceUnconnected(d: Device): boolean {
  return !d.path && !d.open;
}

export const RECONNECT_COPY_WARNING = "Files and folders will not copy until it is reconnected.";

export function disconnectedBannerCopy(dev: DisconnectedDevice): { title: string; detail: string } {
  const title =
    dev.reason === "no media"
      ? `${dev.name} has no media`
      : dev.reason === "not connected"
        ? `${dev.name} is not connected`
        : `${dev.name} is disconnected`;
  return { title, detail: RECONNECT_COPY_WARNING };
}

/** Summarise disconnected devices across a list of paths (e.g. a sidebar section or selection). */
export function summarizeDisconnectedPaths(
  paths: string[],
  snap: DeviceSnapshot,
): { devices: DisconnectedDevice[]; banner: string } | null {
  const seen = new Map<string, DisconnectedDevice>();
  for (const p of paths) {
    const d = disconnectedDeviceForPath(p, snap);
    if (d && !seen.has(d.root.toLowerCase())) seen.set(d.root.toLowerCase(), d);
  }
  if (seen.size === 0) return null;
  const list = [...seen.values()];
  const names =
    list.length === 1
      ? `${list[0].name} is disconnected`
      : list.length === 2
        ? `${list[0].name} and ${list[1].name} are disconnected`
        : `${list[0].name} and ${list.length - 1} more devices are disconnected`;
  return {
    devices: list,
    banner: `${names}. ${RECONNECT_COPY_WARNING}`,
  };
}

const DISCONNECT_MSG_RE =
  /was disconnected|not connected any more|is not connected|no longer connected|device is not ready|device cannot be found|phone was unplugged|os error 21\b|os error 1167\b|os error 433\b|os error 53\b|\bNoDevice\b|\bDeviceReset\b/i;

const MISSING_ON_DEVICE_RE =
  /cannot find the path specified|os error 3\b|not reachable|no media/i;

export function looksLikeDisconnectErrorText(message: string): boolean {
  return DISCONNECT_MSG_RE.test(message);
}

/**
 * Attribute any operation or listing error to the disconnected device when one of the involved
 * paths resides on a disconnected device OR the underlying error text reports disconnection.
 */
export function attributeDeviceError(err: unknown, paths: string[], snap: DeviceSnapshot, action?: string): string {
  const raw = String(err instanceof Error ? err.message : err).replace(/^Error:\s*/i, "").trim();
  const dev = paths.map((p) => disconnectedDeviceForPath(p, snap)).find((d): d is DisconnectedDevice => !!d);
  const msgDisconnect = looksLikeDisconnectErrorText(raw);

  if (dev && (msgDisconnect || MISSING_ON_DEVICE_RE.test(raw) || raw.length > 0)) {
    const prefix = action ? `Could not ${action}: ` : "Cannot complete action: ";
    const state = dev.reason === "no media" ? "has no media inserted" : dev.reason === "not connected" ? "is not connected" : "is disconnected";
    return `${prefix}${dev.name} ${state}. ${RECONNECT_COPY_WARNING}`;
  }

  if (msgDisconnect) {
    const prefix = action ? `Could not ${action}: ` : "Cannot complete action: ";
    return `${prefix}the device is disconnected. ${RECONNECT_COPY_WARNING}`;
  }

  return raw;
}

/** Return true if two snapshots changed in a way where a previously disconnected `targetPath` came back online. */
export function didPathReconnect(targetPath: string, prev: DeviceSnapshot, next: DeviceSnapshot): boolean {
  if (!targetPath || isAppLocation(targetPath)) return false;
  const wasDown = disconnectedDeviceForPath(targetPath, { ...prev, devicesLoaded: true, drivesLoaded: true });
  const isNowUp = !disconnectedDeviceForPath(targetPath, { ...next, devicesLoaded: true, drivesLoaded: true });
  return !!wasDown && isNowUp;
}
