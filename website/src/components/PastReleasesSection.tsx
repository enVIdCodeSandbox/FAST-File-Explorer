"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Check, ChevronDown, Download, ExternalLink, FileText, Laptop, Monitor, Search, Smartphone, Terminal } from "lucide-react";
import {
  missingDesktopTargets,
  type NormalizedRelease,
  type ReleaseAsset,
} from "@/lib/releases-shared";
import { fetchReleasesClient } from "@/lib/releases-client";
import { SITE } from "@/lib/site";
import { triggerDirectDownload } from "./DirectDownloadButton";

interface ArchiveOsGroup {
  id: string;
  label: string;
  experimental?: boolean;
  assets: ReleaseAsset[];
}

function groupAssetsByOs(assets: ReleaseAsset[]): ArchiveOsGroup[] {
  const byPlatform = {
    windows: assets.filter((a) => a.platform === "windows"),
    macos: assets.filter((a) => a.platform === "macos"),
    linux: assets.filter((a) => a.platform === "linux"),
    mobile: assets.filter((a) => a.platform === "android" || a.platform === "ios"),
    other: assets.filter((a) => a.platform === "other"),
  };
  const sortGroup = (list: ReleaseAsset[]) =>
    [...list].sort((a, b) => a.platform.localeCompare(b.platform) || a.packageType.localeCompare(b.packageType));

  const groups: ArchiveOsGroup[] = [
    { id: "windows", label: "Windows", assets: sortGroup(byPlatform.windows) },
    { id: "macos", label: "macOS", assets: sortGroup(byPlatform.macos) },
    { id: "linux", label: "Linux", assets: sortGroup(byPlatform.linux) },
    { id: "mobile", label: "Mobile — Experimental (In Dev)", experimental: true, assets: sortGroup(byPlatform.mobile) },
    { id: "other", label: "Other Assets", assets: sortGroup(byPlatform.other) },
  ];
  return groups.filter((g) => g.assets.length > 0);
}

function extractChangelogUrl(
  release: NormalizedRelease,
  previousTag?: string
): string {
  if (release.body) {
    const match = release.body.match(/https:\/\/github\.com\/[^\s)\]]+\/compare\/[^\s)\]]+/i);
    if (match) return match[0];
  }
  if (previousTag) {
    return `${SITE.githubUrl}/compare/${encodeURIComponent(previousTag)}...${encodeURIComponent(release.tagName)}`;
  }
  return `${SITE.githubUrl}/releases/tag/${encodeURIComponent(release.tagName)}`;
}

export function PastReleasesSection({
  initialReleases,
}: {
  initialReleases: NormalizedRelease[];
}) {
  const [releases, setReleases] = useState<NormalizedRelease[]>(initialReleases);
  const [query, setQuery] = useState("");
  const [openIds, setOpenIds] = useState<Record<number, boolean>>({});
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  const handlePastDownload = (asset: ReleaseAsset) => {
    triggerDirectDownload(asset);
    setDownloadingId(asset.id);
    setTimeout(() => {
      setDownloadingId((curr) => (curr === asset.id ? null : curr));
    }, 1800);
  };

  useEffect(() => {
    let alive = true;
    void fetchReleasesClient(100)
      .then((live) => {
        if (alive && live.length > 0) setReleases(live);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return releases;
    return releases.filter(
      (r) =>
        r.tagName.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q) ||
        r.assets.some((a) => a.name.toLowerCase().includes(q))
    );
  }, [releases, query]);

  const toggle = (id: number) => {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (releases.length === 0) return null;

  return (
    <section id="all-past-releases" className="mt-12 border-t border-line pt-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="hud-label text-accent-ink">Release Archive</p>
          <h2 className="mt-1.5 font-display text-2xl font-bold text-ink-strong sm:text-3xl">
            All Past Releases ({releases.length})
          </h2>
          <p className="mt-1 text-sm text-muted">
            Click any version below to expand its direct downloads, release link, and changelog.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-line-strong bg-bg-raised px-3 py-2 focus-within:border-accent sm:w-64">
          <Search className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter versions (e.g. v39.15)..."
            aria-label="Filter past releases"
            className="w-full bg-transparent font-mono text-xs text-ink outline-none placeholder:text-faint"
          />
        </div>
      </div>

      <div className="mt-6 divide-y divide-line overflow-hidden rounded-xl border border-line bg-bg-raised">
        {filtered.map((rel, idx) => {
          const isOpen = !!openIds[rel.id];
          const fullIdx = releases.findIndex((r) => r.id === rel.id);
          const prevTag = fullIdx >= 0 ? releases[fullIdx + 1]?.tagName : undefined;
          const changelogUrl = extractChangelogUrl(rel, prevTag);
          const missing = missingDesktopTargets(rel);

          return (
            <div key={rel.id}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggle(rel.id)}
                className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-bg-sunken/70"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="truncate font-display text-sm font-bold text-ink-strong sm:text-base">
                    {rel.name || rel.tagName}
                  </span>
                  <span className="shrink-0 rounded bg-bg-sunken px-2 py-0.5 font-mono text-[11px] font-semibold text-accent-ink">
                    {rel.tagName}
                  </span>
                  {idx === 0 && !query && (
                    <span className="shrink-0 rounded bg-accent-soft px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-accent-ink">
                      Latest
                    </span>
                  )}
                  {missing.length > 0 && (
                    <span
                      title={`Missing builds: ${missing.join(", ")}`}
                      className="shrink-0 rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-300"
                    >
                      Partial build
                    </span>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <span className="hidden font-mono text-xs text-muted sm:inline">
                    {rel.publishedAt.slice(0, 10)} ({rel.publishedRelative})
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-muted transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </div>
              </button>

              {/* Only rendered in the DOM when clicked/expanded */}
              {isOpen && (
                <div className="fast-slide-down border-t border-line bg-bg-sunken/40 px-5 py-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                    <span className="font-mono text-xs text-muted">
                      Published {rel.publishedAt.slice(0, 10)} • {rel.assets.length} builds
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={rel.htmlUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-bg px-2.5 py-1 font-mono text-[11px] font-semibold text-ink transition-colors hover:border-accent hover:text-accent-ink"
                      >
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        <span>Release Link</span>
                      </a>
                      <a
                        href={changelogUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-bg px-2.5 py-1 font-mono text-[11px] font-semibold text-ink transition-colors hover:border-accent hover:text-accent-ink"
                      >
                        <FileText className="h-3 w-3" aria-hidden="true" />
                        <span>Changelog</span>
                      </a>
                    </div>
                  </div>

                  {missing.length > 0 && (
                    <div className="mb-3 flex items-start gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                      <span>
                        <strong>Missing builds in {rel.tagName}:</strong> {missing.join(", ")}. Check earlier releases below for previous builds.
                      </span>
                    </div>
                  )}

                  <div className="space-y-3">
                    {groupAssetsByOs(rel.assets).map((grp, grpIdx) => (
                      <div
                        key={grp.id}
                        style={{ animationDelay: `${grpIdx * 35}ms` }}
                        className={`fast-stagger-item rounded-lg border p-3 ${
                          grp.experimental
                            ? "border-amber-500/35 bg-amber-500/5"
                            : "border-line bg-bg/50"
                        }`}
                      >
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          {grp.id === "windows" && <Monitor className="h-3.5 w-3.5 text-accent-ink" aria-hidden="true" />}
                          {grp.id === "macos" && <Laptop className="h-3.5 w-3.5 text-accent-ink" aria-hidden="true" />}
                          {grp.id === "linux" && <Terminal className="h-3.5 w-3.5 text-accent-ink" aria-hidden="true" />}
                          {grp.id === "mobile" && <Smartphone className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />}
                          <span className="font-mono text-[11px] font-semibold uppercase tracking-wide text-ink-strong">
                            {grp.label}
                          </span>
                          {grp.experimental && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                              <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
                              Unstable · Do not use on user devices (especially iOS)
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {grp.assets.map((asset) => {
                            const isDownloading = downloadingId === asset.id;
                            return (
                              <button
                                key={asset.id}
                                type="button"
                                onClick={() => handlePastDownload(asset)}
                                className={`fast-download-btn inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-mono text-[11px] text-ink ${
                                  isDownloading ? "is-downloading" : ""
                                } ${
                                  grp.experimental
                                    ? "border-amber-500/35 bg-bg hover:border-amber-400 hover:bg-amber-500/10"
                                    : "border-line bg-bg hover:border-accent hover:bg-accent-soft"
                                }`}
                                title={`Download ${asset.name} (${asset.sizeFormatted})`}
                              >
                                {isDownloading ? (
                                  <Check className="fast-check-pop h-3 w-3 text-accent-ink" aria-hidden="true" />
                                ) : (
                                  <Download
                                    className={`h-3 w-3 ${grp.experimental ? "text-amber-300" : "text-accent-ink"}`}
                                    aria-hidden="true"
                                  />
                                )}
                                <span>{asset.packageType}</span>
                                <span className="text-faint">{asset.sizeFormatted}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="p-6 text-center text-sm text-muted">
            No releases match &ldquo;{query}&rdquo;.
          </div>
        )}
      </div>
    </section>
  );
}
