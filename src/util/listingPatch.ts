import type { FileEntry, Listing } from "../api";
import { baseName, dirKey, parentPath } from "./path";

/** Optimistically update a cached `Listing` when an item in that folder is renamed. */
export function patchListingRename(listing: Listing, fromPath: string, toPath: string): Listing {
  const parent = parentPath(toPath) ?? parentPath(fromPath);
  if (!parent || dirKey(listing.path) !== dirKey(parent)) return listing;
  const oldName = baseName(fromPath);
  const newName = baseName(toPath);
  if (!oldName || !newName) return listing;
  let changed = false;
  const entries = listing.entries.map((entry) => {
    if (entry.name !== oldName) return entry;
    changed = true;
    return { ...entry, name: newName };
  });
  return changed ? { ...listing, entries } : listing;
}

/** Optimistically remove deleted/moved items from a cached `Listing`. */
export function patchListingRemove(listing: Listing, removedPaths: string[]): Listing {
  const listKey = dirKey(listing.path);
  const gone = new Set<string>();
  for (const p of removedPaths) {
    const parent = parentPath(p);
    if (parent && dirKey(parent) === listKey) {
      const name = baseName(p);
      if (name) gone.add(name);
    }
  }
  if (!gone.size) return listing;
  const entries = listing.entries.filter((e) => !gone.has(e.name));
  return entries.length === listing.entries.length ? listing : { ...listing, entries };
}

/** Optimistically add a newly created item into a cached `Listing` if missing. */
export function patchListingAdd(listing: Listing, itemPath: string, isDir: boolean): Listing {
  const parent = parentPath(itemPath);
  if (!parent || dirKey(listing.path) !== dirKey(parent)) return listing;
  const name = baseName(itemPath);
  if (!name || listing.entries.some((e) => e.name === name)) return listing;
  const now = Date.now();
  const created: FileEntry = {
    name,
    isDir,
    isSymlink: false,
    isHidden: name.startsWith("."),
    size: 0,
    modified: now,
    created: now,
  };
  return { ...listing, entries: [...listing.entries, created] };
}
