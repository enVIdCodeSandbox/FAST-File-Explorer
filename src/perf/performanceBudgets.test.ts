import { describe, expect, it } from "vitest";
import type { FileEntry, Hit } from "../api";
import { filterPaletteActions, type PaletteAction } from "../components/CommandPalette";
import { splitAutocompletePath } from "../components/GoToDialog";
import { KEY_COMMANDS } from "../settings/keys";
import { planRenames } from "../util/batchRename";
import { applyFilter, sortEntries } from "../util/filter";
import { crumbs, parseLocation } from "../util/path";
import { mergeHits } from "../util/searchHits";
import { NO_FILTER } from "../store";
import { seedFolderStatsFromListing, seedMultiSummary } from "../components/DetailsPane";
import { clearInstantListingCache, putInstantListing } from "../util/instantListingCache";
import { joinPath } from "../util/path";

type NodeProcessLike = {
  env?: Record<string, string | undefined>;
  memoryUsage?: () => { heapUsed: number };
};
const nodeProc = (globalThis as { process?: NodeProcessLike }).process;
const isCi = !!nodeProc?.env?.CI || !!nodeProc?.env?.GITHUB_ACTIONS;
const describeLocal = isCi ? describe.skip : describe;

describeLocal("local performance & memory regression budgets (skipped on CI)", () => {
  it("sorts and filters 10,000 directory entries under tight latency and heap budgets", () => {
    const entries: FileEntry[] = Array.from({ length: 10_000 }, (_, i) => ({
      name: `${i % 7 === 0 ? "folder_" : "file_"}${i}.${i % 3 === 0 ? "rs" : "txt"}`,
      isDir: i % 7 === 0,
      isSymlink: false,
      isHidden: i % 10 === 0,
      size: (i * 1337) % 10_000_000,
      modified: 1_700_000_000_000 + i * 1000,
      created: 1_700_000_000_000,
    }));

    const heapBefore = nodeProc?.memoryUsage?.().heapUsed ?? 0;
    const t0 = performance.now();
    const sorted = sortEntries(entries, "name", true, true);
    const filtered = applyFilter(sorted, { ...NO_FILTER, text: "file_9" });
    const elapsedMs = performance.now() - t0;
    const heapDeltaMb = ((nodeProc?.memoryUsage?.().heapUsed ?? 0) - heapBefore) / (1024 * 1024);

    expect(sorted.length).toBe(10_000);
    expect(filtered.length).toBeGreaterThan(0);
    expect(elapsedMs).toBeLessThan(150);
    expect(heapDeltaMb).toBeLessThan(32);
  });

  it("filters 5,000 Command Palette actions and merges 5,000 search hits quickly", () => {
    const actions: PaletteAction[] = Array.from({ length: 5_000 }, (_, i) => {
      const base = KEY_COMMANDS[i % KEY_COMMANDS.length];
      return {
        id: `${base.id}.${i}`,
        label: `${base.label} #${i}`,
        group: base.group,
        aliases: base.aliases ?? ["action", "palette"],
        hotkey: base.default,
        run: () => {},
      };
    });

    const tPalette = performance.now();
    const matches = filterPaletteActions(actions, "palette #49");
    expect(matches.length).toBeGreaterThan(0);
    expect(performance.now() - tPalette).toBeLessThan(50);

    const existing: Hit[] = Array.from({ length: 2_500 }, (_, i) => ({
      score: i % 20,
      path: `C:\\Work\\item_${i}.ts`,
      name: `item_${i}.ts`,
      isDir: false,
      size: 1024,
      modified: 1700000000,
    }));
    const incoming: Hit[] = Array.from({ length: 2_500 }, (_, i) => ({
      score: i % 25,
      path: `C:\\Work\\new_${i}.ts`,
      name: `new_${i}.ts`,
      isDir: false,
      size: 2048,
      modified: 1700000100,
    }));

    const tMerge = performance.now();
    const merged = mergeHits(existing, incoming, 200);
    expect(merged.length).toBe(200);
    expect(performance.now() - tMerge).toBeLessThan(50);
  });

  it("plans 2,000 batch renames with UUID/date tokens and computes 10,000 path navigations within budget", () => {
    const items = Array.from({ length: 2_000 }, (_, i) => ({
      name: `photo_${i}.jpg`,
      isDir: false,
      modified: 1_700_000_000 + i,
    }));

    const tRename = performance.now();
    const plans = planRenames(
      items,
      {
        find: "",
        replace: "",
        matchCase: false,
        template: "{date}_{id}_{name}",
        start: 1,
        digits: 4,
        letters: "keep",
        idSeed: "42",
        parentName: "Photos",
      },
      [],
    );
    expect(plans.length).toBe(2_000);
    expect(performance.now() - tRename).toBeLessThan(120);

    const tNav = performance.now();
    for (let i = 0; i < 10_000; i++) {
      const p = `A:\\Rust\\fast-explorer\\src\\folder_${i % 20}\\item_${i}.ts`;
      crumbs(p);
      parseLocation(p);
      splitAutocompletePath("~/Documents/Work", "C:\\Users\\test", "\\");
    }
    expect(performance.now() - tNav).toBeLessThan(120);
  });

  it("seeds immediate partial folder stats while reading and aggregates 5,000 multi-selected paths well under the 100ms frame budget", () => {
    clearInstantListingCache();
    const root = "C:\\PerfMulti";
    const entries: FileEntry[] = Array.from({ length: 5_000 }, (_, i) => ({
      name: i % 10 === 0 ? `dir_${i}` : `file_${i}.${i % 3 === 0 ? "png" : "bin"}`,
      isDir: i % 10 === 0,
      isSymlink: false,
      isHidden: false,
      size: i % 10 === 0 ? 0 : (i + 1) * 512,
      modified: 1_700_000_000_000 + i,
      created: 1_700_000_000_000,
    }));
    putInstantListing({ path: root, parent: "C:\\", cached: true, entries }, false);

    const partial = seedFolderStatsFromListing(root, false);
    expect(partial).not.toBeNull();
    expect(partial!.complete).toBe(false);
    expect(partial!.files).toBe(4_500);
    expect(partial!.folders).toBe(500);
    expect(partial!.totalBytes).toBeGreaterThan(0);
    expect(partial!.byType.length).toBeGreaterThan(0);

    const selected = entries.map((e) => joinPath(root, e.name));
    const heapBefore = nodeProc?.memoryUsage?.().heapUsed ?? 0;
    const t0 = performance.now();
    const summary = seedMultiSummary(selected, false);
    const elapsedMs = performance.now() - t0;
    const heapDeltaMb = ((nodeProc?.memoryUsage?.().heapUsed ?? 0) - heapBefore) / (1024 * 1024);

    // Synchronous seeding caps sample scan at 2,000 items so 5,000+ selections never freeze the UI.
    expect(summary).not.toBeNull();
    expect(summary!.fileCount).toBe(1_800);
    expect(summary!.folderCount).toBe(200);
    expect(summary!.largest.length).toBeLessThanOrEqual(8);
    expect(elapsedMs).toBeLessThan(40);
    expect(heapDeltaMb).toBeLessThan(16);
  });
});
