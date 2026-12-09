"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Check, Download, ShieldCheck, ChevronDown } from "lucide-react";
import {
  resolvePlatformReleaseFallback,
  type ArchId,
  type NormalizedRelease,
  type PlatformId,
  type ReleaseAsset,
} from "@/lib/releases-shared";
import {
  detectDeviceAsync,
  detectDeviceSync,
  pickBestPlatformAsset,
  pickStrictPlatformAsset,
} from "@/lib/deviceDetect";
import { fetchReleasesClient } from "@/lib/releases-client";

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
  const [releases, setReleases] = useState<NormalizedRelease[]>(() => (release ? [release] : []));
  const [target, setTarget] = useState<{ platform: PlatformId; arch: ArchId }>({
    platform: "windows",
    arch: "x64",
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedAssetName, setSelectedAssetName] = useState<string | null>(null);
  const [startedAsset, setStartedAsset] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setTarget(detectDeviceSync());
    void detectDeviceAsync().then((resolved) => {
      if (active) setTarget(resolved);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    void fetchReleasesClient(20)
      .then((list) => {
        if (!active || list.length === 0) return;
        setReleases(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const latestRelease = releases.find((r) => !r.prerelease) ?? releases[0] ?? release;
  const resolvedTarget = useMemo(
    () => resolvePlatformReleaseFallback(releases, latestRelease, target.platform, target.arch),
    [releases, latestRelease, target.platform, target.arch]
  );
  const displayRelease = resolvedTarget.release ?? latestRelease;

  const primaryAsset = useMemo(() => {
    if (!displayRelease) return null;
    if (selectedAssetName) {
      for (const rel of releases) {
        const explicit = rel.assets.find((a) => a.name === selectedAssetName);
        if (explicit) return explicit;
      }
    }
    return (
      pickStrictPlatformAsset(displayRelease.assets, target.platform, target.arch) ??
      pickBestPlatformAsset(displayRelease.assets, target.platform, target.arch)
    );
  }, [displayRelease, releases, selectedAssetName, target]);

  const handleDownload = (asset: ReleaseAsset | null) => {
    if (!asset) return;
    triggerDirectDownload(asset);
    setStartedAsset(asset.name);
    setMenuOpen(false);
    setTimeout(() => setStartedAsset(null), 4000);
  };

  if (!displayRelease || !primaryAsset) {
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

  const usingFallback = resolvedTarget.isFallback && !!latestRelease && displayRelease.id !== latestRelease.id;

  return (
    <div className="relative flex flex-col items-center gap-2 sm:items-start">
      <div className="flex w-full max-w-md items-stretch overflow-hidden rounded-lg border border-line-strong bg-bg-raised shadow-sm sm:w-auto">
        <button
          type="button"
          onClick={() => handleDownload(primaryAsset)}
          className={`fast-download-btn inline-flex h-11 flex-1 items-center justify-center gap-2.5 bg-invert-bg px-5 text-sm font-semibold text-invert-fg hover:opacity-95 ${
            startedAsset === primaryAsset.name ? "is-downloading" : ""
          }`}
        >
          {startedAsset === primaryAsset.name ? (
            <Check className="fast-check-pop h-4 w-4" aria-hidden="true" />
          ) : (
            <Download className="h-4 w-4" aria-hidden="true" />
          )}
          <span>
            {startedAsset === primaryAsset.name
              ? `Downloading ${displayRelease.tagName}…`
              : usingFallback
                ? `Download ${primaryAsset.packageType} (${displayRelease.tagName})`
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
        <div className="flex flex-col items-center gap-1 sm:items-start">
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-mono text-[11px] text-muted sm:justify-start">
            <span>
              Version <strong className="text-ink-strong">{displayRelease.tagName}</strong>
              {usingFallback ? " (Previous — Not Latest)" : ""}
            </span>
            <span>•</span>
            <span>{primaryAsset.sizeFormatted}</span>
            <span>•</span>
            <span className="inline-flex items-center gap-1 text-accent-ink">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Direct download
            </span>
          </div>
          {usingFallback && latestRelease && (
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                No build for {latestRelease.tagName} (latest) — using {displayRelease.tagName}
              </span>
            </p>
          )}
        </div>
      )}

      {menuOpen && (
        <div className="fast-dropdown-pop absolute top-full left-0 z-50 mt-2 w-full min-w-[320px] max-w-md overflow-hidden rounded-xl border border-line-strong bg-bg-raised shadow-2xl">
          <div className="flex items-center justify-between border-b border-line bg-bg-sunken px-3.5 py-2.5">
            <span className="hud-label text-muted">
              Select package ({displayRelease.tagName})
            </span>
            <span className="font-mono text-[10px] text-faint">
              {displayRelease.assets.length} builds
            </span>
          </div>
          <div className="max-h-72 divide-y divide-line overflow-y-auto">
            {displayRelease.assets.map((asset, idx) => {
              const isSelected = asset.name === primaryAsset.name;
              return (
                <button
                  key={asset.id}
                  type="button"
                  style={{ animationDelay: `${Math.min(idx * 20, 180)}ms` }}
                  onClick={() => {
                    setSelectedAssetName(asset.name);
                    handleDownload(asset);
                  }}
                  className={`fast-stagger-item fast-download-btn flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-accent-soft ${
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
