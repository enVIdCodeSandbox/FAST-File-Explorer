import { describe, expect, it } from "vitest";
import { createDoublePressTracker } from "./doublePress";

const plain = (detail: number) => ({ button: 0, ctrlKey: false, shiftKey: false, metaKey: false, detail });

describe("createDoublePressTracker", () => {
  it("fires immediately on the second mousedown press and suppresses trailing dblclick", () => {
    const dp = createDoublePressTracker();
    expect(dp.onMouseDown(plain(1), "dir\0Docs", 100)).toBe(false);
    expect(dp.onMouseDown(plain(2), "dir\0Docs", 220)).toBe(true);
    // Trailing browser dblclick event after mouseup must not fire twice.
    expect(dp.shouldRunDoubleClick("dir\0Docs", 290)).toBe(false);
  });

  it("supports rapid drilldown across newly opened folders when browser increments detail 3 -> 4", () => {
    const dp = createDoublePressTracker();
    expect(dp.onMouseDown(plain(1), "parent\0dist", 100)).toBe(false);
    expect(dp.onMouseDown(plain(2), "parent\0dist", 190)).toBe(true);
    // User immediately double-clicks child row at same cursor pixel in new folder: detail is 3, then 4.
    expect(dp.onMouseDown(plain(3), "parent/dist\0assets", 320)).toBe(false);
    expect(dp.onMouseDown(plain(4), "parent/dist\0assets", 410)).toBe(true);
  });

  it("does not trigger when press 1 and press 2 land on different rows or exceed the double-press window", () => {
    const dp = createDoublePressTracker();
    expect(dp.onMouseDown(plain(1), "dir\0RowA", 100)).toBe(false);
    expect(dp.onMouseDown(plain(2), "dir\0RowB", 180)).toBe(false);

    expect(dp.onMouseDown(plain(1), "dir\0RowA", 1000)).toBe(false);
    expect(dp.onMouseDown(plain(2), "dir\0RowA", 1900)).toBe(false);
  });

  it("ignores modified or non-left clicks and preserves synthetic dblclick fallback", () => {
    const dp = createDoublePressTracker();
    expect(dp.onMouseDown({ button: 0, ctrlKey: true, shiftKey: false, metaKey: false, detail: 1 }, "dir\0A", 100)).toBe(false);
    expect(dp.onMouseDown({ button: 2, ctrlKey: false, shiftKey: false, metaKey: false, detail: 2 }, "dir\0A", 180)).toBe(false);
    // Synthetic dblclick (without prior mouse-down press) still activates once.
    expect(dp.shouldRunDoubleClick("dir\0A", 200)).toBe(true);
  });
});
