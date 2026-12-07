import { describe, expect, it } from "vitest";
import {
  isUpdateBlockedOnNetwork,
  mergeConnectionState,
  navigatorConnectionKind,
  networkThumbs,
  shouldWarnAboutMobileData,
} from "./network";

const withMode = (v: unknown) => ({ advanced: v === undefined ? {} : { "thumbs.networkDrives": v } }) as never;

describe("thumbnails on network shares", () => {
  it("automatic mode follows the cable", () => {
    expect(networkThumbs(withMode(undefined), "wired")).toBe(true);
    expect(networkThumbs(withMode("auto"), "wireless")).toBe(false);
    expect(networkThumbs(withMode("auto"), "unknown")).toBe(false);
  });
  it("always on and always off ignore the connection", () => {
    expect(networkThumbs(withMode("on"), "wireless")).toBe(true);
    expect(networkThumbs(withMode("off"), "wired")).toBe(false);
  });
  it("an old yes/no setting still means what it did", () => {
    expect(networkThumbs(withMode(true), "wireless")).toBe(true);
    expect(networkThumbs(withMode(false), "wired")).toBe(true); // the old default (off) becomes automatic
    expect(networkThumbs(withMode(false), "wireless")).toBe(false);
  });
});

describe("mobile data update guard and warnings", () => {
  it("blocks checks and downloads on mobile data unless explicitly allowed", () => {
    const cellular = { link: "wireless" as const, kind: "cellular" as const, onWifi: false, onMobileData: true };
    const wifi = { link: "wireless" as const, kind: "wifi" as const, onWifi: true, onMobileData: false };
    const wired = { link: "wired" as const, kind: "wired" as const, onWifi: false, onMobileData: false };

    expect(isUpdateBlockedOnNetwork(cellular, false)).toBe(true);
    expect(isUpdateBlockedOnNetwork(cellular, true)).toBe(false);
    expect(isUpdateBlockedOnNetwork(wifi, false)).toBe(false);
    expect(isUpdateBlockedOnNetwork(wired, false)).toBe(false);
  });

  it("warns whenever the user is not connected to Wi-Fi", () => {
    expect(shouldWarnAboutMobileData({ link: "wireless", kind: "wifi", onWifi: true, onMobileData: false })).toBe(false);
    expect(shouldWarnAboutMobileData({ link: "wireless", kind: "cellular", onWifi: false, onMobileData: true })).toBe(true);
    expect(shouldWarnAboutMobileData({ link: "unknown", kind: "unknown", onWifi: false, onMobileData: false })).toBe(true);
    expect(shouldWarnAboutMobileData({ link: "wired", kind: "wired", onWifi: false, onMobileData: false })).toBe(true);
  });

  it("extracts NetworkInformation transport hints and merges cellular precedence", () => {
    expect(navigatorConnectionKind({ connection: { type: "cellular" } })).toBe("cellular");
    expect(navigatorConnectionKind({ connection: { type: "wifi" } })).toBe("wifi");
    expect(navigatorConnectionKind({ connection: { saveData: true } })).toBe("cellular");

    const merged = mergeConnectionState(
      { link: "unknown", kind: "unknown", onWifi: false, onMobileData: false },
      "cellular",
    );
    expect(merged).toEqual({ link: "wireless", kind: "cellular", onWifi: false, onMobileData: true });
  });
});
