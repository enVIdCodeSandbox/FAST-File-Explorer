export type PlatformId = "windows" | "macos" | "linux" | "android" | "ios" | "other";
export type ArchId = "x64" | "arm64" | "universal" | "other";

export interface ReleaseAsset {
  id: number;
  name: string;
  size: number;
  sizeFormatted: string;
  downloadCount: number;
  contentType: string;
  sha256: string | null;
  browserDownloadUrl: string;
  directDownloadPath: string;
  platform: PlatformId;
  arch: ArchId;
  packageType: string;
  isPrimaryForPlatform: boolean;
}

export interface NormalizedRelease {
  id: number;
  tagName: string;
  version: string;
  name: string;
  publishedAt: string;
  publishedRelative: string;
  prerelease: boolean;
  body: string;
  htmlUrl: string;
  assets: ReleaseAsset[];
  totalDownloads: number;
}

export interface GitHubAssetRaw {
  id: number;
  name: string;
  size: number;
  download_count: number;
  content_type: string;
  digest?: string | null;
  browser_download_url: string;
}

export interface GitHubReleaseRaw {
  id: number;
  tag_name: string;
  name: string;
  draft: boolean;
  prerelease: boolean;
  published_at: string;
  created_at: string;
  body: string | null;
  html_url: string;
  assets: GitHubAssetRaw[];
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let idx = 0;
  let value = bytes;
  while (value >= 1000 && idx < units.length - 1) {
    value /= 1000;
    idx += 1;
  }
  return `${value.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

export function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${Math.max(1, mins)}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return date.toISOString().slice(0, 10);
}

export function classifyAsset(name: string): {
  platform: PlatformId;
  arch: ArchId;
  packageType: string;
  isPrimaryForPlatform: boolean;
} {
  const lower = name.toLowerCase();

  if (lower.endsWith(".exe")) {
    const isArm = lower.includes("arm64") || lower.includes("aarch64");
    return {
      platform: "windows",
      arch: isArm ? "arm64" : "x64",
      packageType: isArm ? "ARM64 Setup (.exe)" : "x64 Setup (.exe)",
      isPrimaryForPlatform: !isArm,
    };
  }
  if (lower.endsWith(".msi")) {
    const isArm = lower.includes("arm64") || lower.includes("aarch64");
    return {
      platform: "windows",
      arch: isArm ? "arm64" : "x64",
      packageType: isArm ? "ARM64 MSI (.msi)" : "x64 Enterprise (.msi)",
      isPrimaryForPlatform: false,
    };
  }
  if (lower.endsWith(".dmg")) {
    const isUniversal = lower.includes("universal");
    const isArm = lower.includes("arm64") || lower.includes("aarch64");
    return {
      platform: "macos",
      arch: isUniversal ? "universal" : isArm ? "arm64" : "x64",
      packageType: isUniversal
        ? "Universal DMG (.dmg)"
        : isArm
          ? "Apple Silicon (.dmg)"
          : "Intel Mac (.dmg)",
      isPrimaryForPlatform: isUniversal || isArm,
    };
  }
  if (lower.endsWith(".appimage")) {
    const isArm = lower.includes("arm64") || lower.includes("aarch64");
    return {
      platform: "linux",
      arch: isArm ? "arm64" : "x64",
      packageType: isArm ? "ARM64 AppImage" : "x86_64 AppImage",
      isPrimaryForPlatform: !isArm,
    };
  }
  if (lower.endsWith(".deb")) {
    const isArm = lower.includes("arm64") || lower.includes("aarch64");
    return {
      platform: "linux",
      arch: isArm ? "arm64" : "x64",
      packageType: isArm ? "ARM64 Debian (.deb)" : "amd64 Debian (.deb)",
      isPrimaryForPlatform: false,
    };
  }
  if (lower.endsWith(".rpm")) {
    const isArm = lower.includes("arm64") || lower.includes("aarch64");
    return {
      platform: "linux",
      arch: isArm ? "arm64" : "x64",
      packageType: isArm ? "aarch64 RPM (.rpm)" : "x86_64 RPM (.rpm)",
      isPrimaryForPlatform: false,
    };
  }
  if (lower.endsWith(".apk")) {
    return {
      platform: "android",
      arch: "universal",
      packageType: "Android Package (.apk)",
      isPrimaryForPlatform: true,
    };
  }
  if (lower.endsWith(".ipa")) {
    return {
      platform: "ios",
      arch: "arm64",
      packageType: "Unsigned iOS (.ipa)",
      isPrimaryForPlatform: true,
    };
  }
  return {
    platform: "other",
    arch: "other",
    packageType: "Archive / Asset",
    isPrimaryForPlatform: false,
  };
}

export function normalizeRelease(raw: GitHubReleaseRaw): NormalizedRelease {
  const assets: ReleaseAsset[] = (raw.assets || []).map((a) => {
    const meta = classifyAsset(a.name);
    const sha256 = a.digest?.startsWith("sha256:") ? a.digest.slice(7) : a.digest ?? null;
    return {
      id: a.id,
      name: a.name,
      size: a.size,
      sizeFormatted: formatBytes(a.size),
      downloadCount: a.download_count,
      contentType: a.content_type || "application/octet-stream",
      sha256,
      browserDownloadUrl: a.browser_download_url,
      directDownloadPath: `/api/download?tag=${encodeURIComponent(raw.tag_name)}&asset=${encodeURIComponent(a.name)}`,
      ...meta,
    };
  });

  const totalDownloads = assets.reduce((sum, a) => sum + a.downloadCount, 0);

  return {
    id: raw.id,
    tagName: raw.tag_name,
    version: raw.tag_name.replace(/^v/i, ""),
    name: raw.name || `FAST File Explorer ${raw.tag_name}`,
    publishedAt: raw.published_at || raw.created_at,
    publishedRelative: formatRelativeDate(raw.published_at || raw.created_at),
    prerelease: raw.prerelease,
    body: raw.body || "",
    htmlUrl: raw.html_url,
    assets,
    totalDownloads,
  };
}

export function filterAssetsForTarget(
  assets: ReleaseAsset[],
  platform: PlatformId,
  arch?: ArchId
): ReleaseAsset[] {
  const byOs = assets.filter((a) => a.platform === platform);
  if (!arch || byOs.length === 0) return byOs;
  if (platform === "android") return byOs;
  return byOs.filter(
    (a) => a.arch === arch || (platform === "macos" && a.arch === "universal")
  );
}

export interface FallbackLookupResult {
  /** Matched release containing the assets (`targetRelease` if present, otherwise next earlier release). */
  release: NormalizedRelease | null;
  /** Assets in `release` matching `(platform, arch)`. */
  assets: ReleaseAsset[];
  /** True when `targetRelease` lacked a matching build and we fell back to an older release. */
  isFallback: boolean;
  /** True when `release` is the latest release in `releases`. */
  isLatest: boolean;
}

/**
 * Look up installers for `(platform, arch)` in `targetRelease`, and if none exist because that CI
 * runner failed for that release, scan older releases in chronological order (`releases` newest first)
 * for the next previously available builds.
 */
export function resolvePlatformReleaseFallback(
  releases: NormalizedRelease[],
  targetRelease: NormalizedRelease | null,
  platform: PlatformId,
  arch?: ArchId
): FallbackLookupResult {
  const latest = releases.find((r) => !r.prerelease) ?? releases[0] ?? null;
  if (!targetRelease) {
    return { release: null, assets: [], isFallback: false, isLatest: false };
  }
  const direct = filterAssetsForTarget(targetRelease.assets, platform, arch);
  if (direct.length > 0) {
    return {
      release: targetRelease,
      assets: direct,
      isFallback: false,
      isLatest: !!latest && targetRelease.id === latest.id,
    };
  }
  const targetIdx = releases.findIndex((r) => r.id === targetRelease.id);
  const older = targetIdx >= 0 ? releases.slice(targetIdx + 1) : releases;
  for (const prev of older) {
    const matched = filterAssetsForTarget(prev.assets, platform, arch);
    if (matched.length > 0) {
      return {
        release: prev,
        assets: matched,
        isFallback: true,
        isLatest: false,
      };
    }
  }
  return { release: null, assets: [], isFallback: true, isLatest: false };
}

/** Expected primary desktop build targets checked to flag partial CI releases on the website. */
export function missingDesktopTargets(release: NormalizedRelease): string[] {
  const checks: { label: string; ok: boolean }[] = [
    {
      label: "Windows x64",
      ok: release.assets.some((a) => a.platform === "windows" && a.arch === "x64"),
    },
    {
      label: "macOS Apple Silicon",
      ok: release.assets.some(
        (a) => a.platform === "macos" && (a.arch === "arm64" || a.arch === "universal")
      ),
    },
    {
      label: "macOS Intel",
      ok: release.assets.some(
        (a) => a.platform === "macos" && (a.arch === "x64" || a.arch === "universal")
      ),
    },
    {
      label: "Linux x64",
      ok: release.assets.some((a) => a.platform === "linux" && a.arch === "x64"),
    },
  ];
  return checks.filter((c) => !c.ok).map((c) => c.label);
}
