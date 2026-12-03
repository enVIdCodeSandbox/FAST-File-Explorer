import { beforeEach, describe, expect, it } from "vitest";
import {
  clearFolderSelections,
  getFolderSelection,
  normSelectionDir,
  rememberFolderSelection,
} from "./folderSelection";

describe("folderSelection", () => {
  beforeEach(() => {
    clearFolderSelections();
  });

  it("restores selection scoped strictly to each folder without leaking across folders", () => {
    rememberFolderSelection("C:\\Photos\\", ["a.jpg", "b.jpg"]);
    rememberFolderSelection("C:\\Docs", ["report.pdf"]);

    expect([...getFolderSelection("C:/Photos")]).toEqual(["a.jpg", "b.jpg"]);
    expect([...getFolderSelection("C:\\Docs")]).toEqual(["report.pdf"]);
    expect([...getFolderSelection("C:\\Music")]).toEqual([]);

    // Clearing one folder must not touch other folders.
    rememberFolderSelection("C:\\Photos", []);
    expect([...getFolderSelection("C:\\Photos")]).toEqual([]);
    expect([...getFolderSelection("C:\\Docs")]).toEqual(["report.pdf"]);
  });

  it("evicts oldest folder beyond 500 entries and preserves remote URI casing", () => {
    expect(normSelectionDir("mtp://Device/Internal storage/DCIM/")).toBe("mtp://Device/Internal storage/DCIM");
    for (let i = 0; i < 510; i++) {
      rememberFolderSelection(`/dir/${i}`, [`file-${i}`]);
    }
    expect([...getFolderSelection("/dir/0")]).toEqual([]);
    expect([...getFolderSelection("/dir/509")]).toEqual(["file-509"]);
  });
});
