import { describe, expect, it } from "vitest";
import { SECTIONS, SETTINGS } from "./schema";
import { groupSettingsBySection, searchSettings, settingsForSection } from "./search";

describe("settings cross-referencing and deduplicated search", () => {
  it("shows cross-referenced settings inside secondary sections when browsing", () => {
    const perfItems = settingsForSection(SETTINGS, "Performance").map((d) => d.key);
    expect(perfItems).toContain("presets.performance");
    expect(perfItems).toContain("presets.profiles");
    expect(perfItems).toContain("performance.thumbnails");
    expect(perfItems).toContain("general.liveRefresh");
    expect(perfItems).toContain("advanced.cache.tempMaxFolders");

    const presetItems = settingsForSection(SETTINGS, "Presets and profiles").map((d) => d.key);
    expect(presetItems).toContain("presets.performance");
    expect(presetItems).toContain("presets.profiles");
  });

  it("never returns duplicate keys when searching across cross-referenced settings", () => {
    for (const q of ["preset", "profile", "thumbnail", "cache", "battery", "hidden"]) {
      const hits = searchSettings(SETTINGS, q);
      const keys = hits.map((d) => d.key);
      expect(new Set(keys).size, `query "${q}" had duplicate keys`).toBe(keys.length);

      const grouped = groupSettingsBySection(SETTINGS, SECTIONS, "Performance", q);
      const groupedKeys = grouped.flatMap(([, items]) => items.map((i) => i.key));
      expect(new Set(groupedKeys).size, `grouped "${q}" had duplicate keys`).toBe(groupedKeys.length);
    }
  });
});
