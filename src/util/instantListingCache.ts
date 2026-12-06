// Synchronous JS-side LRU listing cache for <5ms zero-IPC folder switching.
// Holds the active frontier (recently visited folders + parent + immediate subfolders
// pre-warmed by Rust), plus a compact boot listing snapshot for instant cold launch.

import type { Listing } from "../api";

const MAX_DEFAULT = 96;
let maxEntries = MAX_DEFAULT;

const BOOT_LISTING_KEY = "fast.boot.listing.v1";
const MAX_BOOT_ENTRIES = 350;

const cache = new Map<string, Listing>();

export function instantDirKey(path: string, showHidden: boolean): string {
  const norm = path.replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase() || path;
  return `${norm}\x00${showHidden ? "1" : "0"}`;
}

export function setInstantListingCap(cap: number): void {
  maxEntries = Math.max(0, Math.min(2048, Math.round(cap)));
  trimInstantListingCache(maxEntries);
}

/** Synchronous pure O(1) lookup for zero-wait folder switching (<0.05ms, StrictMode-safe). */
export function peekInstantListing(path: string, showHidden: boolean): Listing | null {
  if (!path || maxEntries === 0) return null;
  return cache.get(instantDirKey(path, showHidden)) ?? null;
}

export function putInstantListing(listing: Listing, showHidden: boolean): void {
  if (!listing?.path || maxEntries === 0) return;
  const k = instantDirKey(listing.path, showHidden);
  cache.delete(k);
  cache.set(k, listing);
  if (cache.size > maxEntries) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
}

export function putInstantListingsBatch(listings: Listing[], showHidden: boolean): void {
  for (const l of listings) {
    // Only fill frontier entries if not already hotter in cache to avoid churning order.
    const k = instantDirKey(l.path, showHidden);
    if (!cache.has(k)) {
      putInstantListing(l, showHidden);
    }
  }
}

export function evictInstantListing(path: string): void {
  const norm = path.replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase() || path;
  cache.delete(`${norm}\x000`);
  cache.delete(`${norm}\x001`);
}

export function trimInstantListingCache(keep: number): void {
  const target = Math.max(0, Math.round(keep));
  while (cache.size > target) {
    const oldest = cache.keys().next().value;
    if (oldest === undefined) break;
    cache.delete(oldest);
  }
}

export function clearInstantListingCache(): void {
  cache.clear();
}

export function instantListingCount(): number {
  return cache.size;
}

/** Save a tiny slice of the active folder listing so startup paints files on frame 0. */
export function saveBootListing(listing: Listing, showHidden: boolean): void {
  try {
    const compact: Listing = {
      path: listing.path,
      parent: listing.parent,
      entries: listing.entries.slice(0, MAX_BOOT_ENTRIES),
      cached: true,
    };
    localStorage.setItem(BOOT_LISTING_KEY, JSON.stringify({ showHidden, listing: compact }));
  } catch {
    /* ignore storage quota / test env without localStorage */
  }
}

/** Hydrate the synchronous cache at boot from the last active folder snapshot. */
export function hydrateBootListing(showHidden: boolean): Listing | null {
  try {
    const raw = localStorage.getItem(BOOT_LISTING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { showHidden?: boolean; listing?: Listing };
    if (!parsed?.listing?.path || Boolean(parsed.showHidden) !== Boolean(showHidden)) return null;
    putInstantListing(parsed.listing, showHidden);
    return parsed.listing;
  } catch {
    return null;
  }
}
