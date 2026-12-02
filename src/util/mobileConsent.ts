// Per-device opt-in permission for reading/caching connected mobile devices (MTP).

import type { Settings } from "../api";
import { adv } from "../settings/advanced";

export function isMobilePath(path: string): boolean {
  return path.trim().toLowerCase().startsWith("mtp://");
}

export function mobileDeviceRoot(path: string): string | null {
  const p = path.trim();
  if (!isMobilePath(p)) return null;
  const rest = p.slice("mtp://".length);
  const dev = rest.split("/")[0]?.trim();
  return dev ? `mtp://${dev}` : null;
}

export function mobileConsentedRoots(settings: Settings | null | undefined): string[] {
  const raw = adv<string>(settings, "cache.mobileConsented");
  return raw
    .split(/[,\n]/)
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}

export function isMobileConsented(settings: Settings | null | undefined, path: string): boolean {
  const root = mobileDeviceRoot(path);
  if (!root) return false;
  const target = root.toLowerCase();
  return mobileConsentedRoots(settings).some((r) => r.toLowerCase() === target);
}

export function grantMobileConsent(settings: Settings, path: string, enableCaching = true): void {
  const root = mobileDeviceRoot(path);
  if (!root) return;
  const existing = mobileConsentedRoots(settings);
  if (!existing.some((r) => r.toLowerCase() === root.toLowerCase())) {
    existing.push(root);
  }
  settings.advanced = {
    ...settings.advanced,
    "cache.mobileConsented": existing.join(","),
    ...(enableCaching ? { "cache.mobileDevices": true } : {}),
  };
}

export function revokeMobileConsent(settings: Settings, path: string): void {
  const root = mobileDeviceRoot(path);
  if (!root) return;
  const target = root.toLowerCase();
  const kept = mobileConsentedRoots(settings).filter((r) => r.toLowerCase() !== target);
  settings.advanced = {
    ...settings.advanced,
    "cache.mobileConsented": kept.join(","),
  };
}
