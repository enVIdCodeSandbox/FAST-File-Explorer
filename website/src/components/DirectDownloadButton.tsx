"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Download, ShieldCheck, ChevronDown } from "lucide-react";
import type { ArchId, NormalizedRelease, PlatformId, ReleaseAsset } from "@/lib/releases";
import { fetchReleasesClient } from "@/lib/releases-client";

function detectClientPlatform(): { platform: PlatformId; arch: ArchId } {
  if (typeof window === "undefined") return { platform: "windows", arch: "x64" };
  const nav = window.navigator as Navigator & {
    userAgentData?: { platform?: string; architecture?: string };
  };
  const ua = (nav.userAgent || "").toLowerCase();
  const plat = (nav.userAgentData?.platform || nav.platform || "").toLowerCase();
  const archHint = (nav.userAgentData?.architecture || "").toLowerCase();
  const isArm =
    archHint.includes("arm") ||
    ua.includes("arm64") ||
    ua.includes("aarch64");

  if (ua.includes("android")) return { platform: "android", arch: "universal" };
  if (/iphone|ipad|ipod/.test(ua)) return { platform: "ios", arch: "arm64" };
  if (plat.includes("mac") || ua.includes("mac os")) return { platform: "macos", arch: "universal" };
  if (plat.includes("linux") || ua.includes("linux")) {
    return { platform: "linux", arch: isArm ? "arm64" : "x64" };
  }
  return { platform: "windows", arch: isArm ? "arm64" : "x64" };
}

function chooseBestAsset(
  assets: ReleaseAsset[],
  platform: PlatformId,
  arch: ArchId
): ReleaseAsset | null {
  const byPlatform = assets.filter((a) => a.platform === platform);
  if (byPlatform.length === 0) return assets[0] ?? null;

  if (platform === "windows") {
    return (
      byPlatform.find((a) => a.arch === arch && a.name.endsWith(".exe")) ??
      byPlatform.find((a) => a.name.endsWith(".exe")) ??
      byPlatform[0]
    );
  }
  if (platform === "macos") {
    return byPlatform.find((a) => a.name.endsWith(".dmg")) ?? byPlatform[0];
  }
  if (platform === "linux") {
    return (
      byPlatform.find((a) => a.arch === arch && a.name.endsWith(".AppImage")) ??
      byPlatform.find((a) => a.arch === arch && a.name.endsWith(".deb")) ??
      byPlatform[0]
    );
  }
  return byPlatform[0];
}

export function triggerDirectDownload(asset: ReleaseAsset) {
  const isStaticExport = process.env.NEXT_PUBLIC_IS_STATIC_EXPORT === "true";
  const url = isStaticExport ? asset.browserDownloadUrl : asset.directDownloadPath;
  const iframeId = "fast-direct-download-frame";
  let frame = document.getElementById(iframeId) as HTMLIFrameElement | null;
  if (!frame) {
    frame = document.createElement("iframe");
    frame.id = iframeId;
    frame.style.display = "none";
    document.body.appendChild(frame);
  }
  frame.src = url;
}

export function DirectDownloadButton({
  release,
  variant = "hero",
}: {
  release: NormalizedRelease | null;
  variant?: "hero" | "compact";
}) {
  const [liveRelease, setLiveRelease] = useState<NormalizedRelease | null>(release);
  const [target, setTarget] = useState<{ platform: PlatformId; arch: ArchId }>({
    platform: "windows",
    arch: "x64",
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedAssetName, setSelectedAssetName] = useState<string | null>(null);
  const [startedAsset, setStartedAsset] = useState<string | null>(null);

  useEffect(() => {
    setTarget(detectClientPlatform());
  }, []);

  useEffect(() => {
    let active = true;
    void fetchReleasesClient(10)
      .then((list) => {
        if (!active || list.length === 0) return;
        const latest = list.find((r) => !r.prerelease) ?? list[0];
        if (latest) setLiveRelease(latest);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const primaryAsset = useMemo(() => {
    if (!liveRelease) return null;
    if (selectedAssetName) {
      const explicit = liveRelease.assets.find((a) => a.name === selectedAssetName);
      if (explicit) return explicit;
    }
    return chooseBestAsset(liveRelease.assets, target.platform, target.arch);
  }, [liveRelease, selectedAssetName, target]);

  const handleDownload = (asset: ReleaseAsset | null) => {
    if (!asset) return;
    triggerDirectDownload(asset);
    setStartedAsset(asset.name);
    setMenuOpen(false);
    setTimeout(() => setStartedAsset(null), 4000);
  };

  if (!liveRelease || !primaryAsset) {
    return (
      <a
        href="/downloads"
        className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-invert-bg px-5 text-sm font-semibold text-invert-fg transition-opacity hover:opacity-90"
      >
        <Download className="h-4 w-4" />
        <span>Open Downloads</span>
      </a>
    );
  }

  return (
    <div className="relative flex flex-col items-center gap-2 sm:items-start">
      <div className="flex w-full max-w-md items-stretch overflow-hidden rounded-lg border border-line-strong bg-bg-raised shadow-sm sm:w-auto">
        <button
          type="button"
          onClick={() => handleDownload(primaryAsset)}
          className="inline-flex h-11 flex-1 items-center justify-center gap-2.5 bg-invert-bg px-5 text-sm font-semibold text-invert-fg transition-opacity hover:opacity-90"
        >
          {startedAsset === primaryAsset.name ? (
            <Check className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Download className="h-4 w-4" aria-hidden="true" />
          )}
          <span>
            {startedAsset === primaryAsset.name
              ? `Downloading ${liveRelease.tagName}…`
              : `Download ${primaryAsset.packageType}`}
          </span>
        </button>

        <button
          type="button"
          aria-expanded={menuOpen}
          aria-label="Choose another installer or platform"
          onClick={() => setMenuOpen((o) => !o)}
          className="flex h-11 items-center justify-center border-l border-line bg-bg-raised px-3 text-ink transition-colors hover:bg-accent-soft"
        >
          <ChevronDown
            className={`h-4 w-4 transition-transform ${menuOpen ? "rotate-180" : ""}`}
          />
        </button>
      </div>

      {variant === "hero" && (
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-mono text-[11px] text-muted sm:justify-start">
          <span>
            Version <strong className="text-ink-strong">{liveRelease.tagName}</strong>
          </span>
          <span>•</span>
          <span>{primaryAsset.sizeFormatted}</span>
          <span>•</span>
          <span className="inline-flex items-center gap-1 text-accent-ink">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Direct download
          </span>
        </div>
      )}

      {menuOpen && (
        <div className="absolute top-full left-0 z-50 mt-2 w-full min-w-[320px] max-w-md overflow-hidden rounded-xl border border-line-strong bg-bg-raised shadow-2xl">
          <div className="flex items-center justify-between border-b border-line bg-bg-sunken px-3.5 py-2.5">
            <span className="hud-label text-muted">
              Select package ({liveRelease.tagName})
            </span>
            <span className="font-mono text-[10px] text-faint">
              {liveRelease.assets.length} builds
            </span>
          </div>
          <div className="max-h-72 divide-y divide-line overflow-y-auto">
            {liveRelease.assets.map((asset) => {
              const isSelected = asset.name === primaryAsset.name;
              return (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    setSelectedAssetName(asset.name);
                    handleDownload(asset);
                  }}
                  className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-accent-soft ${
                    isSelected ? "bg-accent-soft/60" : ""
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-ink-strong">
                        {asset.packageType}
                      </span>
                      <span className="rounded border border-line px-1.5 py-0.5 font-mono text-[9px] uppercase text-muted">
                        {asset.platform}
                      </span>
                    </div>
                    <p className="truncate font-mono text-[11px] text-muted">
                      {asset.name}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] font-semibold text-ink">
                    {asset.sizeFormatted}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
