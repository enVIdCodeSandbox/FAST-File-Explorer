import { useEffect, useMemo, useRef, useState } from "react";
import { api, on, type Hit } from "../api";
import { adv } from "../settings/advanced";
import { openFile, thisPcLabel, useStore } from "../store";
import { formatDate, formatSize, kindOf } from "../util/format";
import { levelHits } from "../util/levelSearch";
import { baseName, parentPath, type SearchMode } from "../util/path";
import { mergeHits } from "../util/searchHits";
import { FileIcon, Icon } from "./Icons";
import { InspectorPeek } from "./InspectorPeek";

const MODAL_HIT_LIMIT = 120;
let modalSearchSeq = 900_000;

type KindFilter = "all" | "folder" | "document" | "image" | "code" | "media";

const KIND_CHIPS: [KindFilter, string][] = [
  ["all", "All"],
  ["folder", "Folders"],
  ["document", "Docs"],
  ["image", "Images"],
  ["code", "Code"],
  ["media", "Media"],
];

function matchesKindChip(hit: Hit, chip: KindFilter): boolean {
  if (chip === "all") return true;
  if (chip === "folder") return hit.isDir;
  if (hit.isDir) return false;
  const k = kindOf(hit.path, false);
  if (chip === "media") return k === "video" || k === "audio";
  return k === chip;
}

function groupLabelForModified(ts: number, startOfTodaySec: number): string {
  if (!ts) return "Matches";
  if (ts >= startOfTodaySec) return "Today";
  if (ts >= startOfTodaySec - 86_400) return "Yesterday";
  return "Earlier";
}

/**
 * Centered Notion-style search modal (enabled via Settings > Search > Centered search modal).
 * Streams the exact same backend search engine into a capped result slice and lazily peeks
 * only the currently active item so memory usage remains flat.
 */
export function QuickSearchModal({
  initialScope,
  initialMode,
  onClose,
}: {
  initialScope: string | null;
  initialMode: SearchMode | null;
  onClose: () => void;
}) {
  const settings = useStore((s) => s.settings)!;
  const info = useStore((s) => s.info);
  const recent = useStore((s) => s.recent);
  const frequent = useStore((s) => s.frequent);
  const { navigate, newTab, addRecent, addSearch, showToast } = useStore.getState();

  const [query, setQuery] = useState("");
  const [scope] = useState<string | null>(initialScope);
  const [mode, setMode] = useState<SearchMode>(() => initialMode ?? adv<SearchMode>(settings, "search.defaultMode"));
  const [kindFilter, setKindFilter] = useState<KindFilter>("all");
  const [showPreview, setShowPreview] = useState(true);
  const [hits, setHits] = useState<Hit[]>([]);
  const [searching, setSearching] = useState(false);
  const [active, setActive] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const effectiveScope = mode === "global" ? null : scope;

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setHits([]);
      setSearching(false);
      return;
    }

    let alive = true;
    const id = ++modalSearchSeq;
    const debounce = Math.max(40, adv<number>(settings, "search.debounceMs"));
    const limit = Math.min(MODAL_HIT_LIMIT, settings.search.limit || MODAL_HIT_LIMIT);
    let unsub: Promise<() => void> | null = null;

    setSearching(true);
    const timer = setTimeout(() => {
      if (!alive) return;
      if (mode === "level" && effectiveScope) {
        void api
          .listDir(effectiveScope)
          .then((l) => {
            if (!alive) return;
            setHits(levelHits(effectiveScope, l.entries, trimmed).slice(0, MODAL_HIT_LIMIT));
            setSearching(false);
          })
          .catch(() => alive && setSearching(false));
        return;
      }

      unsub = on("search-hits", (b) => {
        if (!alive || b.id !== id) return;
        setHits((cur) => mergeHits(cur, b.hits, limit));
        if (b.done) setSearching(false);
      });

      void unsub
        .then(() => api.search(trimmed, effectiveScope, id))
        .then((res) => {
          if (!alive) return;
          setHits((cur) => (cur.length ? mergeHits(res.hits, cur, limit) : res.hits.slice(0, limit)));
          if (!res.searching) setSearching(false);
        })
        .catch(() => alive && setSearching(false));
    }, debounce);

    return () => {
      alive = false;
      clearTimeout(timer);
      if (unsub) void unsub.then((off) => off());
    };
  }, [query, effectiveScope, mode, settings]);

  // Empty state: show recent files + frequent folders without any background disk scan.
  const idleHits = useMemo<Hit[]>(() => {
    const out: Hit[] = [];
    const seen = new Set<string>();
    for (const r of recent.slice(0, 18)) {
      const k = r.path.toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({ score: 1, path: r.path, name: baseName(r.path) || r.path, isDir: r.isDir, size: 0, modified: r.at });
    }
    for (const f of frequent.slice(0, 10)) {
      const k = f.toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({ score: 1, path: f, name: baseName(f) || f, isDir: true, size: 0, modified: 0 });
    }
    return out;
  }, [recent, frequent]);

  const visibleHits = useMemo(() => {
    const base = query.trim() ? hits : idleHits;
    return base.filter((h) => matchesKindChip(h, kindFilter)).slice(0, MODAL_HIT_LIMIT);
  }, [query, hits, idleHits, kindFilter]);

  useEffect(() => {
    setActive(0);
  }, [query, kindFilter, mode, effectiveScope]);

  const currentHit = visibleHits[active] ?? visibleHits[0] ?? null;

  const startOfTodaySec = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return Math.floor(now.getTime() / 1000);
  }, []);

  const openHit = (hit: Hit, opts: { newTab?: boolean; reveal?: boolean } = {}) => {
    if (query.trim()) addSearch(query.trim());
    if (opts.reveal) {
      const parent = parentPath(hit.path);
      if (parent) {
        if (opts.newTab) newTab(parent);
        else navigate(parent);
        useStore.setState({ pendingSelect: hit.path });
      }
      onClose();
      return;
    }
    if (hit.isDir) {
      addRecent(hit.path, true);
      if (opts.newTab) newTab(hit.path);
      else navigate(hit.path);
      onClose();
      return;
    }
    addRecent(hit.path, false);
    if (opts.newTab) {
      const parent = parentPath(hit.path);
      if (parent) {
        newTab(parent);
        useStore.setState({ pendingSelect: hit.path });
      }
    } else {
      void openFile(hit.path);
    }
    onClose();
  };

  const copyPath = (hit: Hit) => {
    void navigator.clipboard
      ?.writeText(hit.path)
      .then(() => showToast("Path copied to clipboard."))
      .catch(() => showToast("Could not copy path."));
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (visibleHits.length ? (i + 1) % visibleHits.length : 0));
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (visibleHits.length ? (i - 1 + visibleHits.length) % visibleHits.length : 0));
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "l" && currentHit) {
      e.preventDefault();
      copyPath(currentHit);
      return;
    }
    if (e.key === "Enter" && currentHit) {
      e.preventDefault();
      openHit(currentHit, { newTab: e.ctrlKey || e.metaKey, reveal: e.shiftKey });
    }
  };

  const scopeTitle = effectiveScope ? baseName(effectiveScope) || effectiveScope : thisPcLabel(info?.os);
  let lastGroup = "";

  return (
    <div className="modal-backdrop notion-search-backdrop" onMouseDown={onClose}>
      <div
        className="dialog notion-search-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Spotlight search"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        <div className="notion-search-top">
          <Icon name="search" size={18} />
          <input
            ref={inputRef}
            className="notion-search-input"
            value={query}
            spellCheck={false}
            placeholder={`Search in ${scopeTitle}…`}
            aria-label="Search files and folders"
            onChange={(e) => setQuery(e.target.value)}
          />
          {searching && <span className="palette-badge">Searching…</span>}
          {query && (
            <button type="button" className="icon-button" aria-label="Clear query" onClick={() => setQuery("")}>
              <Icon name="close" size={14} />
            </button>
          )}
          <button
            type="button"
            className="icon-button"
            data-on={showPreview || undefined}
            aria-label={showPreview ? "Hide preview pane" : "Show preview pane"}
            title={showPreview ? "Hide preview pane" : "Show preview pane"}
            onClick={() => setShowPreview((v) => !v)}
          >
            <Icon name="details" size={16} />
          </button>
        </div>

        <div className="notion-filters" role="toolbar" aria-label="Search filters">
          {scope && (
            <>
              <button type="button" className="notion-chip" data-on={mode === "tree" || undefined} onClick={() => setMode("tree")}>
                In {baseName(scope) || scope}
              </button>
              <button type="button" className="notion-chip" data-on={mode === "level" || undefined} onClick={() => setMode("level")}>
                This level only
              </button>
            </>
          )}
          <button type="button" className="notion-chip" data-on={mode === "global" || undefined} onClick={() => setMode("global")}>
            Everywhere
          </button>
          <span className="muted" aria-hidden="true">|</span>
          {KIND_CHIPS.map(([id, label]) => (
            <button key={id} type="button" className="notion-chip" data-on={kindFilter === id || undefined} onClick={() => setKindFilter(id)}>
              {label}
            </button>
          ))}
        </div>

        <div className="notion-search-body" data-preview={showPreview ? "on" : "off"}>
          <div className="notion-results" role="listbox" aria-label="Search results">
            {visibleHits.length === 0 ? (
              <div className="inspector-empty muted">
                {query.trim()
                  ? searching
                    ? "Looking through folders…"
                    : "No matching files or folders."
                  : "Start typing to search, or pick from recent items."}
              </div>
            ) : (
              visibleHits.map((hit, idx) => {
                const group = query.trim() ? groupLabelForModified(hit.modified, startOfTodaySec) : "Recent & Frequent";
                const showHeader = group !== lastGroup;
                lastGroup = group;
                const parent = parentPath(hit.path);
                return (
                  <div key={hit.path}>
                    {showHeader && <div className="notion-group">{group}</div>}
                    <button
                      type="button"
                      role="option"
                      aria-selected={idx === active}
                      data-active={idx === active || undefined}
                      className="notion-hit"
                      onMouseEnter={() => setActive(idx)}
                      onClick={(e) => openHit(hit, { newTab: e.ctrlKey || e.metaKey, reveal: e.shiftKey })}
                    >
                      <FileIcon kind={kindOf(hit.path, hit.isDir)} size={16} />
                      <span className="notion-hit-text">
                        <span className="notion-hit-name">{hit.name}</span>
                        {parent && <span className="notion-hit-path">{parent}</span>}
                      </span>
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {showPreview && (
            <div className="notion-preview-pane">
              {currentHit ? (
                <>
                  <InspectorPeek
                    path={currentHit.path}
                    name={currentHit.name}
                    isDir={currentHit.isDir}
                    size={currentHit.size}
                    modified={currentHit.modified}
                    compact
                  />
                  <div className="notion-preview-title">
                    <span className="muted mono">{parentPath(currentHit.path) || currentHit.path}</span>
                    <strong>{currentHit.name}</strong>
                    <span className="muted">
                      {currentHit.isDir ? "Folder" : formatSize(currentHit.size)}
                      {currentHit.modified ? ` · ${formatDate(currentHit.modified)}` : ""}
                    </span>
                  </div>
                  <div className="notion-preview-actions">
                    <button type="button" className="primary" onClick={() => openHit(currentHit)}>
                      Open
                    </button>
                    <button type="button" className="secondary" onClick={() => openHit(currentHit, { reveal: true })}>
                      Show in folder
                    </button>
                    <button type="button" className="secondary" onClick={() => copyPath(currentHit)}>
                      Copy path
                    </button>
                  </div>
                </>
              ) : (
                <div className="inspector-empty muted">Select an item to preview it here.</div>
              )}
            </div>
          )}
        </div>

        <div className="palette-foot">
          <span><kbd>Enter</kbd> Open</span>
          <span><kbd>Ctrl+Enter</kbd> New tab</span>
          <span><kbd>Ctrl+Shift+Enter</kbd> Show in folder</span>
          <span><kbd>Ctrl+L</kbd> Copy path</span>
          <span className="grow" />
          <span><kbd>Esc</kbd> Close</span>
        </div>
      </div>
    </div>
  );
}
