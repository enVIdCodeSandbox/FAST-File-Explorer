import { describe, expect, it } from "vitest";
import { clampMenuPos } from "./ContextMenu";

describe("clampMenuPos", () => {
  it("keeps menu inside the viewport when near bottom or right edge", () => {
    expect(clampMenuPos(120, 80, 240, 300, 1280, 720)).toEqual({ x: 120, y: 80 });
    expect(clampMenuPos(1200, 650, 240, 300, 1280, 720)).toEqual({ x: 1036, y: 416 });
    expect(clampMenuPos(-20, -10, 240, 300, 1280, 720)).toEqual({ x: 4, y: 4 });
  });

  it("flips nested submenus onto the left of the parent anchor when right space runs out", () => {
    expect(clampMenuPos(1150, 100, 220, 180, 1280, 720, 1, 920)).toEqual({ x: 702, y: 100 });
  });
});
