"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, Search } from "lucide-react";
import type { NormalizedRelease } from "@/lib/releases-shared";
import { fetchReleasesClient } from "@/lib/releases-client";
import { triggerDirectDownload } from "./DirectDownloadButton";

export function PastReleasesSection({
  initialReleases,
}: {
  initialReleases: NormalizedRelease[];
}) {
  const [releases, setReleases] = useState<NormalizedRelease[]>(initialReleases);
  const [query, setQuery] = useState("");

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
            Every published version of FAST File Explorer with direct download links for all available builds.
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

      <div className="mt-6 space-y-3">
        {filtered.map((rel, idx) => (
          <div key={rel.id} className="fast-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
              <div className="flex items-center gap-2.5">
                <span className="font-display text-base font-bold text-ink-strong">
                  {rel.name || rel.tagName}
                </span>
                <span className="rounded bg-bg-sunken px-2 py-0.5 font-mono text-[11px] font-semibold text-accent-ink">
                  {rel.tagName}
                </span>
                {idx === 0 && !query && (
                  <span className="rounded bg-accent-soft px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-accent-ink">
                    Latest
                  </span>
                )}
              </div>
              <span className="font-mono text-xs text-muted">
                {rel.publishedAt.slice(0, 10)} ({rel.publishedRelative}) • {rel.assets.length} files
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {rel.assets.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => triggerDirectDownload(asset)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-line bg-bg px-2.5 py-1.5 font-mono text-[11px] text-ink transition-colors hover:border-accent hover:bg-accent-soft"
                  title={`Download ${asset.name} (${asset.sizeFormatted})`}
                >
                  <Download className="h-3 w-3 text-accent-ink" aria-hidden="true" />
                  <span>{asset.packageType}</span>
                  <span className="text-faint">{asset.sizeFormatted}</span>
                </button>
              ))}
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="fast-card p-6 text-center text-sm text-muted">
            No releases match &ldquo;{query}&rdquo;.
          </div>
        )}
      </div>
    </section>
  );
}
