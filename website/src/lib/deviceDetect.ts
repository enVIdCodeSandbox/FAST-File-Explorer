import type { ArchId, PlatformId, ReleaseAsset } from "./releases-shared";

export type MacArchConfidence = "detected" | "inferred";

export interface DetectedClientTarget {
  platform: PlatformId;
  arch: ArchId;
  macArchConfidence?: MacArchConfidence;
}

export interface ClientSignalInput {
  userAgent: string;
  platform: string;
  architectureHint?: string;
  webglRenderer?: string;
}

interface NavigatorWithUAData extends Navigator {
  userAgentData?: {
    platform?: string;
    architecture?: string;
    getHighEntropyValues?: (hints: string[]) => Promise<{
      architecture?: string;
      platform?: string;
    }>;
  };
}

/** Read WebGL renderer string when running in a browser; Safari masks this to "Apple GPU". */
export function probeWebGlRenderer(): string {
  if (typeof document === "undefined") return "";
  try {
    const canvas = document.createElement("canvas");
    const gl =
      (canvas.getContext("webgl2") as WebGLRenderingContext | null) ??
      (canvas.getContext("webgl") as WebGLRenderingContext | null) ??
      (canvas.getContext("experimental-webgl") as WebGLRenderingContext | null);
    if (!gl) return "";
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    if (dbg) {
      const unmasked = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL);
      if (typeof unmasked === "string" && unmasked) return unmasked;
    }
    const masked = gl.getParameter(gl.RENDERER);
    return typeof masked === "string" ? masked : "";
  } catch {
    return "";
  }
}

/**
 * Determine Apple Silicon ("arm64") vs Intel ("x64") on macOS from browser hints.
 * Chromium exposes Client Hints architecture; Chrome/Firefox expose GPU strings via WebGL
 * ("Apple M..." vs Intel/AMD/NVIDIA); Safari masks both, so it infers Apple Silicon ("arm64").
 */
export function resolveMacArch(signals: ClientSignalInput): {
  arch: "arm64" | "x64";
  confidence: MacArchConfidence;
} {
  const archHint = (signals.architectureHint || "").toLowerCase();
  const ua = (signals.userAgent || "").toLowerCase();
  const renderer = (signals.webglRenderer || "").toLowerCase();

  if (archHint.includes("arm") || /\b(arm64|aarch64)\b/.test(ua)) {
    return { arch: "arm64", confidence: "detected" };
  }
  if (archHint.includes("x86") || archHint.includes("amd64")) {
    return { arch: "x64", confidence: "detected" };
  }
  if (/\bapple\s+m\d/i.test(renderer)) {
    return { arch: "arm64", confidence: "detected" };
  }
  if (/\b(intel|amd|radeon|nvidia|geforce)\b/i.test(renderer)) {
    return { arch: "x64", confidence: "detected" };
  }
  return { arch: "arm64", confidence: "inferred" };
}

/** Pure detection from explicit navigator/GPU signals (useful in tests and async enrichment). */
export function classifyClientSignals(signals: ClientSignalInput): DetectedClientTarget {
  const ua = (signals.userAgent || "").toLowerCase();
  const plat = (signals.platform || "").toLowerCase();
  const archHint = (signals.architectureHint || "").toLowerCase();
  const isArm = archHint.includes("arm") || ua.includes("arm64") || ua.includes("aarch64");

  if (ua.includes("android")) {
    return { platform: "android", arch: "universal" };
  }
  if (/iphone|ipad|ipod/.test(ua) || (plat.includes("mac") && typeof navigator !== "undefined" && navigator.maxTouchPoints > 1)) {
    return { platform: "ios", arch: "arm64" };
  }
  if (plat.includes("mac") || ua.includes("mac os")) {
    const mac = resolveMacArch(signals);
    return {
      platform: "macos",
      arch: mac.arch,
      macArchConfidence: mac.confidence,
    };
  }
  if (plat.includes("linux") || ua.includes("linux")) {
    return { platform: "linux", arch: isArm ? "arm64" : "x64" };
  }
  return { platform: "windows", arch: isArm ? "arm64" : "x64" };
}

/** Synchronous initial client detection (safe during first browser effect). */
export function detectDeviceSync(): DetectedClientTarget {
  if (typeof window === "undefined") return { platform: "windows", arch: "x64" };
  const nav = window.navigator as NavigatorWithUAData;
  return classifyClientSignals({
    userAgent: nav.userAgent || "",
    platform: nav.userAgentData?.platform || nav.platform || "",
    architectureHint: nav.userAgentData?.architecture || "",
    webglRenderer: probeWebGlRenderer(),
  });
}

/** Async detection using high-entropy Client Hints when Chromium exposes them. */
export async function detectDeviceAsync(): Promise<DetectedClientTarget> {
  if (typeof window === "undefined") return { platform: "windows", arch: "x64" };
  const nav = window.navigator as NavigatorWithUAData;
  let plat = nav.userAgentData?.platform || nav.platform || "";
  let archHint = nav.userAgentData?.architecture || "";

  if (nav.userAgentData?.getHighEntropyValues) {
    try {
      const high = await nav.userAgentData.getHighEntropyValues(["architecture", "platform"]);
      if (high.architecture) archHint = high.architecture;
      if (high.platform) plat = high.platform;
    } catch {
      // ignore if permission/API unavailable
    }
  }

  return classifyClientSignals({
    userAgent: nav.userAgent || "",
    platform: plat,
    architectureHint: archHint,
    webglRenderer: probeWebGlRenderer(),
  });
}

/** Pick the best matching release asset for platform + arch, or `null` when that release has no build for the platform. */
export function pickStrictPlatformAsset(
  assets: ReleaseAsset[],
  platform: PlatformId,
  arch: ArchId
): ReleaseAsset | null {
  const byPlatform = assets.filter((a) => a.platform === platform);
  if (byPlatform.length === 0) return null;

  if (platform === "windows") {
    return (
      byPlatform.find((a) => a.arch === arch && a.name.endsWith(".exe")) ??
      byPlatform.find((a) => a.arch === arch) ??
      null
    );
  }
  if (platform === "macos") {
    const dmgs = byPlatform.filter((a) => a.name.endsWith(".dmg"));
    return (
      dmgs.find((a) => a.arch === arch) ??
      dmgs.find((a) => a.arch === "universal") ??
      null
    );
  }
  if (platform === "linux") {
    return (
      byPlatform.find((a) => a.arch === arch && a.name.endsWith(".AppImage")) ??
      byPlatform.find((a) => a.arch === arch && a.name.endsWith(".deb")) ??
      byPlatform.find((a) => a.arch === arch) ??
      null
    );
  }
  return byPlatform.find((a) => a.isPrimaryForPlatform) ?? byPlatform[0] ?? null;
}

/** Pick the best matching release asset for platform + arch (falling back to universal DMG on macOS). */
export function pickBestPlatformAsset(
  assets: ReleaseAsset[],
  platform: PlatformId,
  arch: ArchId
): ReleaseAsset | null {
  const exact = pickStrictPlatformAsset(assets, platform, arch);
  if (exact) return exact;
  const byPlatform = assets.filter((a) => a.platform === platform);
  return byPlatform[0] ?? assets[0] ?? null;
}
