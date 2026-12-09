"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Laptop,
  Monitor,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Terminal,
} from "lucide-react";
import {
  missingDesktopTargets,
  resolvePlatformReleaseFallback,
  type ArchId,
  type NormalizedRelease,
  type PlatformId,
  type ReleaseAsset,
} from "@/lib/releases-shared";
import {
  detectDeviceAsync,
  pickBestPlatformAsset,
  pickStrictPlatformAsset,
  type MacArchConfidence,
} from "@/lib/deviceDetect";
import { fetchReleasesClient } from "@/lib/releases-client";
import { triggerDirectDownload } from "./DirectDownloadButton";
import { AnimatedSelect } from "./AnimatedSelect";

interface DetectedDevice {
  platform: PlatformId;
  arch: ArchId;
  macArchConfidence?: MacArchConfidence;
  displayName: string;
  guidance: string;
}

const OS_OPTIONS: { id: PlatformId; label: string }[] = [
  { id: "windows", label: "Windows" },
  { id: "macos", label: "macOS" },
  { id: "linux", label: "Linux" },
  { id: "android", label: "Android" },
  { id: "ios", label: "iPhone / iPad (iOS)" },
];

function archOptionsFor(platform: PlatformId): { id: ArchId; label: string }[] {
  switch (platform) {
    case "windows":
      return [
        { id: "x64", label: "x86-64 (64-bit — Most PCs)" },
        { id: "arm64", label: "ARM64 (Snapdragon / Surface)" },
      ];
    case "macos":
      return [
        { id: "arm64", label: "Apple Silicon (M1–M4)" },
        { id: "x64", label: "Intel (x86-64)" },
      ];
    case "linux":
      return [
        { id: "x64", label: "x86-64 (64-bit PC)" },
        { id: "arm64", label: "ARM64 (aarch64)" },
      ];
    case "android":
      return [{ id: "universal", label: "All Android devices (7.0+)" }];
    case "ios":
      return [{ id: "arm64", label: "iPhone / iPad (ARM64)" }];
    default:
      return [{ id: "x64", label: "Standard" }];
  }
}

function defaultArchFor(platform: PlatformId): ArchId {
  return archOptionsFor(platform)[0].id;
}

function guidanceFor(platform: PlatformId, arch: ArchId): { displayName: string; guidance: string } {
  if (platform === "windows") {
    return arch === "arm64"
      ? {
          displayName: "Windows (ARM64)",
          guidance: "Recommended for Snapdragon and Windows on ARM laptops.",
        }
      : {
          displayName: "Windows (x86-64)",
          guidance: "Standard 64-bit Windows installer — recommended for most PCs.",
        };
  }
  if (platform === "macos") {
    if (arch === "universal") {
      return {
        displayName: "macOS (Universal)",
        guidance: "Universal disk image — works natively on both Apple Silicon and Intel Macs.",
      };
    }
    return arch === "x64"
      ? {
          displayName: "macOS (Intel)",
          guidance: "Native x86-64 disk image for Intel-based Macs.",
        }
      : {
          displayName: "macOS (Apple Silicon)",
          guidance: "Native ARM64 disk image — built for M1, M2, M3, and M4 Macs.",
        };
  }
  if (platform === "linux") {
    return arch === "arm64"
      ? {
          displayName: "Linux (ARM64)",
          guidance: "Portable AppImage or native .deb / .rpm for ARM64 Linux systems.",
        }
      : {
          displayName: "Linux (x86-64)",
          guidance: "Portable AppImage runs on any distro; .deb and .rpm also available below.",
        };
  }
  if (platform === "android") {
    return {
      displayName: "Android (Experimental)",
      guidance:
        "Experimental / in-development APK for Android 7.0+. Unstable — do not use on primary user devices.",
    };
  }
  return {
    displayName: "iOS / iPadOS (Experimental)",
    guidance:
      "Experimental / in-development unsigned IPA for sideloading. Unstable — do not use on primary user devices.",
  };
}

async function detectVisitorDevice(): Promise<DetectedDevice> {
  const res = await detectDeviceAsync();
  return {
    platform: res.platform,
    arch: res.arch,
    macArchConfidence: res.macArchConfidence,
    ...guidanceFor(res.platform, res.arch),
  };
}

function PlatformIcon({ platform, className = "h-4 w-4" }: { platform: PlatformId; className?: string }) {
  switch (platform) {
    case "windows":
      return <Monitor className={className} aria-hidden="true" />;
    case "macos":
      return <Laptop className={className} aria-hidden="true" />;
    case "linux":
      return <Terminal className={className} aria-hidden="true" />;
    case "android":
    case "ios":
      return <Smartphone className={className} aria-hidden="true" />;
    default:
      return <Download className={className} aria-hidden="true" />;
  }
}

export function ReleaseMatrix({
  initialReleases,
}: {
  initialReleases: NormalizedRelease[];
}) {
  const [releases, setReleases] = useState<NormalizedRelease[]>(initialReleases);
  // Empty string auto-follows the latest release as live client releases sync in.
  const [selectedTag, setSelectedTag] = useState<string>("");
  const [detected, setDetected] = useState<DetectedDevice>({
    platform: "windows",
    arch: "x64",
    ...guidanceFor("windows", "x64"),
  });

  // Guided dropdown state
  const [pickerOs, setPickerOs] = useState<PlatformId>("windows");
  const [pickerArch, setPickerArch] = useState<ArchId>("x64");
  const [pickerAssetName, setPickerAssetName] = useState<string>("");

  const [refreshing, setRefreshing] = useState(false);
  const [copiedSha, setCopiedSha] = useState<string | null>(null);
  const [activeDownload, setActiveDownload] = useState<string | null>(null);
  const [showAllChecksums, setShowAllChecksums] = useState(false);

  useEffect(() => {
    let alive = true;
    void detectVisitorDevice().then((dev) => {
      if (!alive) return;
      setDetected(dev);
      setPickerOs(dev.platform);
      setPickerArch(dev.arch);
    });
    // Always sync live releases in browser so static GitHub Pages stays up to date
    void fetchReleasesClient(100)
      .then((live) => {
        if (!alive || live.length === 0) return;
        setReleases(live);
        setSelectedTag((prev) =>
          prev && live.some((r) => r.tagName === prev) ? prev : ""
        );
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const latestRelease = releases.find((r) => !r.prerelease) ?? releases[0] ?? null;
  const activeRelease =
    (selectedTag ? releases.find((r) => r.tagName === selectedTag) : undefined) ?? latestRelease;

  // Recommended asset for the visitor's scanned device, falling back to next previous release if missing
  const recommendedResolution = useMemo(
    () =>
      resolvePlatformReleaseFallback(
        releases,
        latestRelease,
        detected.platform,
        detected.arch
      ),
    [releases, latestRelease, detected]
  );
  const recommendedRelease = recommendedResolution.release;
  const recommendedAsset = useMemo(() => {
    if (!recommendedRelease) return null;
    return (
      pickStrictPlatformAsset(recommendedResolution.assets, detected.platform, detected.arch) ??
      pickBestPlatformAsset(recommendedRelease.assets, detected.platform, detected.arch)
    );
  }, [recommendedRelease, recommendedResolution.assets, detected]);

  // Assets matching the guided dropdowns (falls back to previous available release if missing)
  const pickerResolution = useMemo(
    () => resolvePlatformReleaseFallback(releases, activeRelease, pickerOs, pickerArch),
    [releases, activeRelease, pickerOs, pickerArch]
  );
  const pickerMatchingAssets = pickerResolution.assets;

  const pickerSelectedAsset = useMemo(() => {
    if (pickerMatchingAssets.length === 0) return null;
    return (
      pickerMatchingAssets.find((a) => a.name === pickerAssetName) ??
      pickerMatchingAssets.find((a) => a.isPrimaryForPlatform) ??
      pickerMatchingAssets[0]
    );
  }, [pickerMatchingAssets, pickerAssetName]);

  const handleOsChange = (nextOs: PlatformId) => {
    setPickerOs(nextOs);
    setPickerArch(defaultArchFor(nextOs));
    setPickerAssetName("");
  };

  const handleArchChange = (nextArch: ArchId) => {
    setPickerArch(nextArch);
    setPickerAssetName("");
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const live = await fetchReleasesClient(100);
      if (live.length > 0) {
        setReleases(live);
        setSelectedTag((prev) =>
          prev && live.some((r) => r.tagName === prev) ? prev : ""
        );
      }
    } finally {
      setRefreshing(false);
    }
  };

  const handleAssetDownload = (asset: ReleaseAsset | null) => {
    if (!asset) return;
    triggerDirectDownload(asset);
    setActiveDownload(asset.name);
    setTimeout(() => setActiveDownload(null), 3500);
  };

  const handleCopySha = async (sha: string) => {
    try {
      await navigator.clipboard.writeText(sha);
      setCopiedSha(sha);
      setTimeout(() => setCopiedSha(null), 1800);
    } catch {
      // ignore
    }
  };

  if (!activeRelease) {
    return (
      <div className="fast-card p-8 text-center">
        <p className="hud-label text-danger">Release Feed Unavailable</p>
        <p className="mt-2 text-sm text-muted">
          Could not reach GitHub Releases right now. Try syncing again.
        </p>
        <button type="button" onClick={handleRefresh} className="fast-btn mt-4">
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Retry Sync</span>
        </button>
      </div>
    );
  }

  // Group assets for quick dedicated buttons (and compute fallbacks for missing platforms/architectures)
  const winResolution = resolvePlatformReleaseFallback(releases, activeRelease, "windows");
  const winAssets = activeRelease.assets.filter((a) => a.platform === "windows");
  const macAssets = activeRelease.assets.filter((a) => a.platform === "macos");
  const macResolution = resolvePlatformReleaseFallback(releases, activeRelease, "macos");
  const macArmFallback = resolvePlatformReleaseFallback(releases, activeRelease, "macos", "arm64");
  const macX64Fallback = resolvePlatformReleaseFallback(releases, activeRelease, "macos", "x64");
  const linuxResolution = resolvePlatformReleaseFallback(releases, activeRelease, "linux");
  const linuxAssets = activeRelease.assets.filter((a) => a.platform === "linux");
  const androidFallback = resolvePlatformReleaseFallback(releases, activeRelease, "android");
  const iosFallback = resolvePlatformReleaseFallback(releases, activeRelease, "ios");
  const mobileAssets = activeRelease.assets.filter(
    (a) => a.platform === "android" || a.platform === "ios"
  );
  const activeMissingTargets = missingDesktopTargets(activeRelease);

  return (
    <div className="space-y-8">
      {/* 1. RECOMMENDED FOR YOUR DEVICE BANNER */}
      {latestRelease && recommendedRelease && recommendedAsset && (
        <div className="relative overflow-hidden rounded-xl border border-accent/40 bg-bg-raised p-6 shadow-lg sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full blur-3xl"
            style={{ background: "radial-gradient(closest-side, var(--accent-soft), transparent)" }}
          />
          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent-soft px-3 py-1 text-xs font-semibold text-accent-ink">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Recommended for Your Device</span>
                </div>
                {recommendedResolution.isFallback && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 font-mono text-[11px] font-semibold text-amber-300">
                    <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                    <span>Not Latest · Previous build ({recommendedRelease.tagName})</span>
                  </span>
                )}
              </div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-ink-strong sm:text-3xl">
                {detected.displayName}
              </h2>
              <p className="max-w-xl text-sm text-muted">
                {detected.guidance}
              </p>
              {recommendedResolution.isFallback && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                  <span>
                    <strong>Unavailable in {latestRelease.tagName} (latest):</strong> The{" "}
                    {detected.displayName} build failed or was not published for {latestRelease.tagName}.
                    The next previously available build is{" "}
                    <strong className="text-ink-strong">{recommendedRelease.tagName}</strong> (not the latest version).
                  </span>
                </div>
              )}
              {detected.platform === "macos" &&
                detected.macArchConfidence === "inferred" &&
                macAssets.some((a) => a.arch === "x64") && (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                    <span>Browser privacy settings hide Mac chip info (Apple Silicon vs Intel).</span>
                    <button
                      type="button"
                      onClick={() => {
                        const nextArch: ArchId = detected.arch === "arm64" ? "x64" : "arm64";
                        setDetected({
                          platform: "macos",
                          arch: nextArch,
                          macArchConfidence: "inferred",
                          ...guidanceFor("macos", nextArch),
                        });
                        setPickerOs("macos");
                        setPickerArch(nextArch);
                      }}
                      className="font-mono font-semibold text-accent-ink underline decoration-accent/50 underline-offset-2 hover:decoration-accent"
                    >
                      {detected.arch === "arm64"
                        ? "Using an Intel Mac? Switch to Intel (x86-64)"
                        : "Using Apple Silicon? Switch to M1–M4"}
                    </button>
                  </div>
                )}
              {(detected.platform === "android" || detected.platform === "ios") && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                  <span>
                    <strong>Experimental / Unstable Build:</strong> Mobile builds are still in active development and should not be used on primary user devices (especially the iOS build).
                  </span>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 font-mono text-xs text-muted">
                <span>
                  Version:{" "}
                  <strong className="text-ink-strong">{recommendedRelease.tagName}</strong>
                  {recommendedResolution.isFallback ? " (not latest)" : ""}
                </span>
                <span>•</span>
                <span>{recommendedAsset.packageType}</span>
                <span>•</span>
                <span>{recommendedAsset.sizeFormatted}</span>
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
              <button
                type="button"
                onClick={() => handleAssetDownload(recommendedAsset)}
                className={`fast-download-btn inline-flex h-12 items-center justify-center gap-2.5 rounded-lg bg-invert-bg px-6 text-sm font-semibold text-invert-fg shadow-sm hover:opacity-95 ${
                  activeDownload === recommendedAsset.name ? "is-downloading" : ""
                }`}
              >
                {activeDownload === recommendedAsset.name ? (
                  <>
                    <Check className="fast-check-pop h-4 w-4" />
                    <span>Starting Download…</span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    <span>
                      Download for {detected.displayName}
                      {recommendedResolution.isFallback ? ` (${recommendedRelease.tagName})` : ""}
                    </span>
                  </>
                )}
              </button>
              <span className="inline-flex items-center justify-center gap-1.5 font-mono text-[11px] text-accent-ink sm:justify-end">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Direct download ({recommendedAsset.name})
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 2. GUIDED DEVICE SELECTOR (DROPDOWNS) */}
      <div className="fast-card p-6">
        <div className="flex flex-col justify-between gap-2 border-b border-line pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-xl font-bold text-ink-strong">
              Choose Your Device &amp; Installer
            </h2>
            <p className="text-xs text-muted">
              Downloading for a different computer or phone? Pick your system, chip, and installer format below.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <AnimatedSelect
              ariaLabel="Select release version"
              value={activeRelease?.tagName ?? ""}
              options={releases.map((r, i) => ({
                value: r.tagName,
                label: `${r.tagName} ${i === 0 ? "(Latest)" : ""} — ${r.publishedRelative}`,
              }))}
              onChange={(v) => {
                setSelectedTag(latestRelease && v === latestRelease.tagName ? "" : v);
              }}
              buttonClassName="rounded-lg border border-line-strong bg-bg px-3 py-1.5 font-mono text-xs font-semibold text-ink-strong outline-none hover:border-accent"
              menuClassName="min-w-[260px] right-0 left-auto"
            />
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              title="Check GitHub for newer releases"
              className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-bg px-3 py-1.5 font-mono text-xs font-semibold text-ink transition-colors hover:border-accent hover:bg-accent-soft disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span>{refreshing ? "Syncing" : "Sync"}</span>
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
          <div className="md:col-span-3">
            <label htmlFor="os-select" className="hud-label block text-faint">
              1. Operating System
            </label>
            <AnimatedSelect
              id="os-select"
              ariaLabel="1. Operating System"
              value={pickerOs}
              options={OS_OPTIONS.map((o) => ({ value: o.id, label: o.label }))}
              onChange={(val) => handleOsChange(val as PlatformId)}
              buttonClassName="mt-1.5 h-10 w-full rounded-lg border border-line-strong bg-bg px-3 text-sm font-medium text-ink-strong outline-none hover:border-accent"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="arch-select" className="hud-label block text-faint">
              2. Processor / Chip
            </label>
            <AnimatedSelect
              id="arch-select"
              ariaLabel="2. Processor / Chip"
              value={pickerArch}
              options={archOptionsFor(pickerOs).map((a) => ({ value: a.id, label: a.label }))}
              onChange={(val) => handleArchChange(val as ArchId)}
              buttonClassName="mt-1.5 h-10 w-full rounded-lg border border-line-strong bg-bg px-3 text-sm font-medium text-ink-strong outline-none hover:border-accent"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="pkg-select" className="hud-label block text-faint">
              3. Installer Type
            </label>
            <AnimatedSelect
              id="pkg-select"
              ariaLabel="3. Installer Type"
              value={pickerSelectedAsset?.name || ""}
              options={pickerMatchingAssets.map((a) => ({
                value: a.name,
                label: `${a.packageType} (${a.sizeFormatted})`,
              }))}
              onChange={(val) => setPickerAssetName(val)}
              buttonClassName="mt-1.5 h-10 w-full rounded-lg border border-line-strong bg-bg px-3 text-sm font-medium text-ink-strong outline-none hover:border-accent"
            />
          </div>

          <div className="md:col-span-3">
            <button
              type="button"
              disabled={!pickerSelectedAsset}
              onClick={() => handleAssetDownload(pickerSelectedAsset)}
              className={`fast-download-btn inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-invert-bg px-4 text-sm font-semibold text-invert-fg hover:opacity-95 disabled:opacity-50 ${
                pickerSelectedAsset && activeDownload === pickerSelectedAsset.name ? "is-downloading" : ""
              }`}
            >
              {pickerSelectedAsset && activeDownload === pickerSelectedAsset.name ? (
                <>
                  <Check className="fast-check-pop h-4 w-4" />
                  <span>Starting…</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  <span>Download</span>
                </>
              )}
            </button>
          </div>
        </div>

        {pickerResolution.isFallback && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
              <span>
                <strong>No build in {activeRelease.tagName}:</strong>{" "}
                {pickerResolution.release ? (
                  <>
                    Next previously available build is{" "}
                    <strong className="text-ink-strong">{pickerResolution.release.tagName}</strong> (
                    {pickerResolution.release.publishedRelative})
                    {latestRelease ? ` — not the latest version (${latestRelease.tagName})` : ""}. The
                    installer selector above has been pointed to {pickerResolution.release.tagName}.
                  </>
                ) : (
                  <>No previous release contains a build for this OS and architecture.</>
                )}
              </span>
            </div>
            {pickerResolution.release && (
              <button
                type="button"
                onClick={() => setSelectedTag(pickerResolution.release!.tagName)}
                className="shrink-0 rounded border border-amber-400/50 bg-bg px-2.5 py-1 font-mono text-[11px] font-semibold text-amber-200 hover:bg-amber-500/20"
              >
                Switch to {pickerResolution.release.tagName}
              </button>
            )}
          </div>
        )}

        {(pickerOs === "android" || pickerOs === "ios") && (
          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
            <span>
              <strong>Experimental Mobile Download:</strong>{" "}
              {pickerOs === "ios"
                ? "The unsigned iOS/iPadOS build is highly experimental, unstable, and requires manual sideloading — do not use it on primary user devices."
                : "The Android APK is experimental, unstable, and still in active development — do not use it on primary user devices."}
            </span>
          </div>
        )}
      </div>

      {/* 3. DEDICATED ONE-CLICK PLATFORM BUTTONS */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-ink-strong">
              Quick Download by Platform ({activeRelease.tagName})
            </h2>
            <p className="mt-1 text-sm text-muted">
              Click any button below to start downloading directly.
            </p>
          </div>
          {latestRelease && activeRelease.id !== latestRelease.id && (
            <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 font-mono text-[11px] font-semibold text-amber-300">
              Viewing {activeRelease.tagName} (Not Latest — latest is {latestRelease.tagName})
            </span>
          )}
        </div>

        {activeMissingTargets.length > 0 && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
            <span>
              <strong>Partial build for {activeRelease.tagName}:</strong>{" "}
              {activeMissingTargets.join(", ")} failed or were skipped in this release. Previous
              available builds shown below are <strong className="underline">not the latest version</strong>.
            </span>
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Windows */}
          <div id="windows" className="fast-card p-6">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent-ink">
                  <Monitor className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold text-ink-strong">Windows</h3>
                  <p className="text-xs text-muted">Windows 10 &amp; 11 (x86-64 and ARM64)</p>
                </div>
              </div>
              {winResolution.isFallback && winResolution.release && (
                <span className="rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-300">
                  From {winResolution.release.tagName} (Not Latest)
                </span>
              )}
            </div>
            {winResolution.isFallback && (
              <p className="mt-3 text-xs text-amber-200">
                No Windows build was published for {activeRelease.tagName}.{" "}
                {winResolution.release
                  ? `Next previously available Windows build: ${winResolution.release.tagName} (not latest).`
                  : "No previous Windows build found."}
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              {winResolution.assets.map((a) => (
                <button
                  key={`${winResolution.release?.id ?? activeRelease.id}-${a.id}`}
                  type="button"
                  onClick={() => handleAssetDownload(a)}
                  className={`fast-download-btn inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold ${
                    activeDownload === a.name ? "is-downloading" : ""
                  } ${
                    !winResolution.isFallback && a.arch === "x64" && a.name.endsWith(".exe")
                      ? "border-transparent bg-invert-bg text-invert-fg hover:opacity-90"
                      : "border-line-strong bg-bg text-ink hover:border-accent hover:bg-accent-soft"
                  }`}
                >
                  {activeDownload === a.name ? (
                    <Check className="fast-check-pop h-3.5 w-3.5" />
                  ) : (
                    <Download className="h-3.5 w-3.5" />
                  )}
                  <span>
                    Windows {a.arch === "arm64" ? "ARM64" : "x86-64"}{" "}
                    ({a.name.endsWith(".msi") ? ".msi" : ".exe"})
                    {winResolution.isFallback && winResolution.release
                      ? ` · ${winResolution.release.tagName} (Not Latest)`
                      : ""}
                  </span>
                  <span className="opacity-70">{a.sizeFormatted}</span>
                </button>
              ))}
            </div>
          </div>

          {/* macOS */}
          <div id="macos" className="fast-card p-6">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent-ink">
                  <Laptop className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold text-ink-strong">macOS</h3>
                  <p className="text-xs text-muted">Apple Silicon (M1–M4) &amp; Intel Macs (.dmg)</p>
                </div>
              </div>
              {macResolution.isFallback && macResolution.release && (
                <span className="rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-300">
                  From {macResolution.release.tagName} (Not Latest)
                </span>
              )}
            </div>
            {macResolution.isFallback ? (
              <p className="mt-3 text-xs text-amber-200">
                No macOS build was published for {activeRelease.tagName}.{" "}
                {macResolution.release
                  ? `Next previously available macOS build: ${macResolution.release.tagName} (not latest).`
                  : "No previous macOS build found."}
              </p>
            ) : (
              (macArmFallback.isFallback || macX64Fallback.isFallback) && (
                <p className="mt-3 text-xs text-amber-200">
                  {macArmFallback.isFallback && macArmFallback.release && (
                    <span>
                      Apple Silicon failed in {activeRelease.tagName} — next previous:{" "}
                      <strong>{macArmFallback.release.tagName}</strong> (not latest).{" "}
                    </span>
                  )}
                  {macX64Fallback.isFallback && macX64Fallback.release && (
                    <span>
                      Intel Mac failed in {activeRelease.tagName} — next previous:{" "}
                      <strong>{macX64Fallback.release.tagName}</strong> (not latest).
                    </span>
                  )}
                </p>
              )
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              {macResolution.assets.map((a) => {
                const isPrimary =
                  !macResolution.isFallback &&
                  (detected.platform === "macos"
                    ? a.arch === detected.arch || a.arch === "universal"
                    : a.isPrimaryForPlatform);
                return (
                  <button
                    key={`${macResolution.release?.id ?? activeRelease.id}-${a.id}`}
                    type="button"
                    onClick={() => handleAssetDownload(a)}
                    className={`fast-download-btn inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold ${
                      activeDownload === a.name ? "is-downloading" : ""
                    } ${
                      isPrimary
                        ? "border-transparent bg-invert-bg text-invert-fg hover:opacity-90"
                        : "border-line-strong bg-bg text-ink hover:border-accent hover:bg-accent-soft"
                    }`}
                  >
                    {activeDownload === a.name ? (
                      <Check className="fast-check-pop h-3.5 w-3.5" />
                    ) : (
                      <Download className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {a.packageType}
                      {macResolution.isFallback && macResolution.release
                        ? ` · ${macResolution.release.tagName} (Not Latest)`
                        : ""}
                    </span>
                    <span className="opacity-75">{a.sizeFormatted}</span>
                  </button>
                );
              })}
              {!macResolution.isFallback &&
                macArmFallback.isFallback &&
                macArmFallback.assets.map((a) => (
                  <button
                    key={`fallback-arm-${macArmFallback.release?.id}-${a.id}`}
                    type="button"
                    onClick={() => handleAssetDownload(a)}
                    className={`fast-download-btn inline-flex items-center gap-2 rounded-lg border border-amber-500/40 bg-bg px-3.5 py-2 text-xs font-semibold text-amber-200 hover:border-amber-400 hover:bg-amber-500/10 ${
                      activeDownload === a.name ? "is-downloading" : ""
                    }`}
                  >
                    {activeDownload === a.name ? (
                      <Check className="fast-check-pop h-3.5 w-3.5 text-amber-300" />
                    ) : (
                      <Download className="h-3.5 w-3.5 text-amber-300" />
                    )}
                    <span>
                      {a.packageType} · {macArmFallback.release?.tagName} (Not Latest)
                    </span>
                    <span className="opacity-75">{a.sizeFormatted}</span>
                  </button>
                ))}
              {!macResolution.isFallback &&
                macX64Fallback.isFallback &&
                macX64Fallback.assets.map((a) => (
                  <button
                    key={`fallback-x64-${macX64Fallback.release?.id}-${a.id}`}
                    type="button"
                    onClick={() => handleAssetDownload(a)}
                    className={`fast-download-btn inline-flex items-center gap-2 rounded-lg border border-amber-500/40 bg-bg px-3.5 py-2 text-xs font-semibold text-amber-200 hover:border-amber-400 hover:bg-amber-500/10 ${
                      activeDownload === a.name ? "is-downloading" : ""
                    }`}
                  >
                    {activeDownload === a.name ? (
                      <Check className="fast-check-pop h-3.5 w-3.5 text-amber-300" />
                    ) : (
                      <Download className="h-3.5 w-3.5 text-amber-300" />
                    )}
                    <span>
                      {a.packageType} · {macX64Fallback.release?.tagName} (Not Latest)
                    </span>
                    <span className="opacity-75">{a.sizeFormatted}</span>
                  </button>
                ))}
            </div>
          </div>

          {/* Linux */}
          <div id="linux" className="fast-card p-6 md:col-span-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent-ink">
                  <Terminal className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold text-ink-strong">Linux</h3>
                  <p className="text-xs text-muted">AppImage, Ubuntu/Debian (.deb), Fedora/RHEL (.rpm)</p>
                </div>
              </div>
              {linuxResolution.isFallback && linuxResolution.release && (
                <span className="rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-300">
                  From {linuxResolution.release.tagName} (Not Latest)
                </span>
              )}
            </div>
            {linuxResolution.isFallback && (
              <p className="mt-3 text-xs text-amber-200">
                No Linux build was published for {activeRelease.tagName}.{" "}
                {linuxResolution.release
                  ? `Next previously available Linux build: ${linuxResolution.release.tagName} (not latest).`
                  : "No previous Linux build found."}
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              {linuxResolution.assets.map((a) => {
                const ext = a.name.endsWith(".AppImage")
                  ? "AppImage"
                  : a.name.endsWith(".deb")
                    ? ".deb"
                    : ".rpm";
                return (
                  <button
                    key={`${linuxResolution.release?.id ?? activeRelease.id}-${a.id}`}
                    type="button"
                    onClick={() => handleAssetDownload(a)}
                    className={`fast-download-btn inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
                      activeDownload === a.name ? "is-downloading" : ""
                    } ${
                      !linuxResolution.isFallback && a.arch === "x64" && a.name.endsWith(".AppImage")
                        ? "border-transparent bg-invert-bg text-invert-fg hover:opacity-90"
                        : "border-line-strong bg-bg text-ink hover:border-accent hover:bg-accent-soft"
                    }`}
                  >
                    {activeDownload === a.name ? (
                      <Check className="fast-check-pop h-3.5 w-3.5" />
                    ) : (
                      <Download className="h-3.5 w-3.5" />
                    )}
                    <span>
                      Linux {a.arch === "arm64" ? "ARM64" : "x86-64"} ({ext})
                      {linuxResolution.isFallback && linuxResolution.release
                        ? ` · ${linuxResolution.release.tagName} (Not Latest)`
                        : ""}
                    </span>
                    <span className="opacity-70">{a.sizeFormatted}</span>
                  </button>
                );
              })}
            </div>
          </div>

        </div>
      </div>

      {/* 3b. DEDICATED EXPERIMENTAL MOBILE BUILDS SECTION */}
      {(mobileAssets.length > 0 || androidFallback.assets.length > 0 || iosFallback.assets.length > 0) && (
        <section id="mobile" className="rounded-xl border border-amber-500/40 bg-bg-raised p-6">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-300">
              <Smartphone className="h-4 w-4" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-bold text-ink-strong">
                  Experimental Mobile Builds (Phones &amp; Tablets)
                </h2>
                <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-300">
                  Unstable · In Development
                </span>
              </div>
              <p className="mt-1 text-xs text-muted">
                Android 7+ APK and unsigned iOS/iPadOS IPA — provided strictly for testing.
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
            <span>
              <strong>Not for user devices:</strong> Mobile builds are experimental, likely to be unstable, and still under active development. Do not install them on primary/everyday user devices —{" "}
              <strong className="underline decoration-amber-400/60">especially the unsigned iOS build</strong>. (On Android, uninstall any earlier test `.apk` first if an update fails due to a different CI test signing key.)
            </span>
          </div>

          {(androidFallback.isFallback || iosFallback.isFallback) && (
            <p className="mt-3 text-xs text-amber-200">
              {androidFallback.isFallback && androidFallback.release && (
                <span>
                  Android failed in {activeRelease.tagName} — next previous:{" "}
                  <strong>{androidFallback.release.tagName}</strong> (not latest).{" "}
                </span>
              )}
              {iosFallback.isFallback && iosFallback.release && (
                <span>
                  iOS failed in {activeRelease.tagName} — next previous:{" "}
                  <strong>{iosFallback.release.tagName}</strong> (not latest).
                </span>
              )}
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            {androidFallback.assets.map((a) => (
              <button
                key={`android-${androidFallback.release?.id}-${a.id}`}
                type="button"
                onClick={() => handleAssetDownload(a)}
                className={`fast-download-btn inline-flex items-center gap-2 rounded-lg border border-amber-500/35 bg-bg px-3.5 py-2 text-xs font-semibold text-ink hover:border-amber-400 hover:bg-amber-500/10 ${
                  activeDownload === a.name ? "is-downloading" : ""
                }`}
              >
                {activeDownload === a.name ? (
                  <Check className="fast-check-pop h-3.5 w-3.5 text-amber-300" />
                ) : (
                  <Download className="h-3.5 w-3.5 text-amber-300" />
                )}
                <span>
                  Android (.apk) · Experimental
                  {androidFallback.isFallback && androidFallback.release
                    ? ` · ${androidFallback.release.tagName} (Not Latest)`
                    : ""}
                </span>
                <span className="opacity-70">{a.sizeFormatted}</span>
              </button>
            ))}
            {iosFallback.assets.map((a) => (
              <button
                key={`ios-${iosFallback.release?.id}-${a.id}`}
                type="button"
                onClick={() => handleAssetDownload(a)}
                className={`fast-download-btn inline-flex items-center gap-2 rounded-lg border border-amber-500/35 bg-bg px-3.5 py-2 text-xs font-semibold text-ink hover:border-amber-400 hover:bg-amber-500/10 ${
                  activeDownload === a.name ? "is-downloading" : ""
                }`}
              >
                {activeDownload === a.name ? (
                  <Check className="fast-check-pop h-3.5 w-3.5 text-amber-300" />
                ) : (
                  <Download className="h-3.5 w-3.5 text-amber-300" />
                )}
                <span>
                  iOS Unsigned (.ipa) · Experimental
                  {iosFallback.isFallback && iosFallback.release
                    ? ` · ${iosFallback.release.tagName} (Not Latest)`
                    : ""}
                </span>
                <span className="opacity-70">{a.sizeFormatted}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 4. EXPANDABLE CHECKSUMS & RELEASE NOTES */}
      <div className="fast-card overflow-hidden">
        <button
          type="button"
          onClick={() => setShowAllChecksums((v) => !v)}
          className="flex w-full items-center justify-between bg-bg-sunken/70 px-5 py-3.5 text-left transition-colors hover:bg-bg-sunken"
        >
          <span className="text-xs font-semibold text-ink-strong">
            SHA-256 Checksums &amp; File Details ({activeRelease.assets.length} files for{" "}
            {activeRelease.tagName})
          </span>
          <span className="font-mono text-xs text-accent-ink">
            {showAllChecksums ? "Hide" : "Show"}
          </span>
        </button>

        {showAllChecksums && (
          <div className="fast-slide-down divide-y divide-line">
            {activeRelease.assets.map((asset, idx) => (
              <div
                key={asset.id}
                style={{ animationDelay: `${Math.min(idx * 18, 160)}ms` }}
                className="fast-stagger-item flex flex-col justify-between gap-3 px-5 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <PlatformIcon platform={asset.platform} className="h-3.5 w-3.5 text-accent-ink" />
                    <span className="font-mono text-xs font-semibold text-ink-strong">
                      {asset.name}
                    </span>
                    {(asset.platform === "android" || asset.platform === "ios") && (
                      <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-300">
                        Experimental
                      </span>
                    )}
                    <span className="text-xs text-muted">({asset.sizeFormatted})</span>
                  </div>
                  {asset.sha256 && (
                    <p className="mt-1 truncate font-mono text-[11px] text-faint">
                      SHA-256: {asset.sha256}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {asset.sha256 && (
                    <button
                      type="button"
                      onClick={() => handleCopySha(asset.sha256!)}
                      className="inline-flex items-center gap-1 rounded border border-line px-2.5 py-1 font-mono text-[10px] font-semibold text-muted hover:text-ink-strong"
                    >
                      {copiedSha === asset.sha256 ? (
                        <>
                          <Check className="h-3 w-3 text-success" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy SHA-256</span>
                        </>
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleAssetDownload(asset)}
                    className={`fast-download-btn inline-flex items-center gap-1.5 rounded bg-invert-bg px-3 py-1 font-mono text-[11px] font-semibold text-invert-fg hover:opacity-90 ${
                      activeDownload === asset.name ? "is-downloading" : ""
                    }`}
                  >
                    {activeDownload === asset.name ? (
                      <Check className="fast-check-pop h-3 w-3" />
                    ) : (
                      <Download className="h-3 w-3" />
                    )}
                    <span>{activeDownload === asset.name ? "Starting…" : "Download"}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {activeRelease.body && (
        <div className="fast-card overflow-hidden">
          <div className="border-b border-line bg-bg-sunken/70 px-5 py-3">
            <span className="hud-label text-ink-strong">
              Release Notes — {activeRelease.tagName}
            </span>
          </div>
          <div className="p-5 font-mono text-xs leading-relaxed whitespace-pre-wrap text-muted">
            {activeRelease.body}
          </div>
        </div>
      )}
    </div>
  );
}
