import type { SettingDef } from "./schema";

/** True when `def` matches a settings search query. */
export function matchesSettingQuery(def: SettingDef, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const hay = `${def.label} ${def.description ?? ""} ${def.section} ${def.alsoIn?.join(" ") ?? ""} ${def.keywords ?? ""}`.toLowerCase();
  return hay.includes(q);
}

/**
 * Settings shown while browsing `section`: primary items in `section` first,
 * followed by settings cross-referenced here via `alsoIn`, deduplicated by `key`.
 */
export function settingsForSection(defs: readonly SettingDef[], section: string): SettingDef[] {
  const out: SettingDef[] = [];
  const seen = new Set<string>();
  // Keep Performance preset slider at the very top of Performance and Your profiles directly beneath it.
  if (section === "Performance") {
    for (const key of ["presets.performance", "presets.profiles"]) {
      const match = defs.find((d) => d.key === key && (d.section === section || d.alsoIn?.includes(section)));
      if (match && !seen.has(match.key)) {
        seen.add(match.key);
        out.push(match);
      }
    }
  }
  for (const d of defs) {
    if (d.section === section && !seen.has(d.key)) {
      seen.add(d.key);
      out.push(d);
    }
  }
  for (const d of defs) {
    if (d.alsoIn?.includes(section) && !seen.has(d.key)) {
      seen.add(d.key);
      out.push(d);
    }
  }
  return out;
}

/**
 * Matching settings for `query`, strictly deduplicated by `key` so a setting
 * cross-referenced across multiple sections appears only once in search results.
 */
export function searchSettings(defs: readonly SettingDef[], query: string): SettingDef[] {
  const seen = new Set<string>();
  const out: SettingDef[] = [];
  for (const d of defs) {
    if (seen.has(d.key)) continue;
    if (matchesSettingQuery(d, query)) {
      seen.add(d.key);
      out.push(d);
    }
  }
  return out;
}

/** True when `section` holds at least one primary or cross-referenced setting. */
export function sectionHasSettings(defs: readonly SettingDef[], section: string): boolean {
  return defs.some((d) => d.section === section || d.alsoIn?.includes(section));
}

/** Group items for SettingsView: deduplicated by section on search, primary+alsoIn on browse. */
export function groupSettingsBySection(
  defs: readonly SettingDef[],
  sections: readonly string[],
  activeSection: string,
  query: string,
): Array<[string, SettingDef[]]> {
  const q = query.trim();
  if (!q) {
    const list = settingsForSection(defs, activeSection);
    return list.length ? [[activeSection, list]] : [];
  }
  const found = searchSettings(defs, q);
  return sections
    .map((s): [string, SettingDef[]] => [s, found.filter((d) => d.section === s)])
    .filter(([, list]) => list.length > 0);
}
