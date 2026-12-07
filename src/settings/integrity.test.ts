import { describe, expect, it } from "vitest";
import { adv, ADVANCED } from "./advanced";
import { KEY_COMMANDS, KEY_GROUPS } from "./keys";
import { SECTIONS, SETTINGS } from "./schema";

describe("global settings and keyboard schema integrity", () => {
  it("contains unique keys across SETTINGS and ADVANCED, mapped to valid sections", () => {
    const settingKeys = SETTINGS.map((s) => s.key);
    expect(new Set(settingKeys).size).toBe(settingKeys.length);

    const advKeys = ADVANCED.map((a) => a.key);
    expect(new Set(advKeys).size).toBe(advKeys.length);

    const validSections = new Set<string>(SECTIONS);
    for (const def of SETTINGS) {
      expect(validSections.has(def.section), `${def.key} has unknown section ${def.section}`).toBe(true);
    }
    expect(adv<boolean>(null, "search.centeredModal")).toBe(false);
    expect(adv<boolean>(null, "ui.autoSave")).toBe(true);
  });

  it("contains unique KEY_COMMANDS ids mapped to declared KEY_GROUPS", () => {
    const ids = KEY_COMMANDS.map((k) => k.id);
    expect(new Set(ids).size).toBe(ids.length);
    const groups = new Set<string>(KEY_GROUPS);
    for (const k of KEY_COMMANDS) {
      expect(groups.has(k.group), `${k.id} has unknown group ${k.group}`).toBe(true);
    }
  });
});
