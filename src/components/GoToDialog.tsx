import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../api";
import { useStore } from "../store";
import { driveName } from "../util/drives";
import { baseName, isRemote, joinPath, parentPath } from "../util/path";
import { FileIcon, Icon } from "./Icons";

export interface GoToItem {
  path: string;
  label: string;
  sub: string;
  group: "Suggestions" | "Recent" | "System" | "Pinned" | "Drives";
}

/** Expand leading `~` and split a partial filesystem path into parent directory + filename prefix. */
export function splitAutocompletePath(
  raw: string,
  home: string | null | undefined,
  sep = "\\",
): { expanded: string; parentDir: string | null; prefix: string } {
  let s = raw.trim();
  if (!s) return { expanded: "", parentDir: null, prefix: "" };
  if ((s === "~" || s.startsWith("~/") || s.startsWith("~\\")) && home) {
    s = home.replace(/[\\/]+$/, "") + (s.length > 1 ? sep + s.slice(2).replace(/[\\/]+/g, sep) : sep);
  }
  const looksLikePath = /^[a-zA-Z]:/.test(s) || s.startsWith("/") || s.startsWith("\\\\");
  if (!looksLikePath || isRemote(s)) {
    return { expanded: s, parentDir: null, prefix: s.toLowerCase() };
  }
  if (s.endsWith("/") || s.endsWith("\\")) {
    return { expanded: s, parentDir: s, prefix: "" };
  }
  const slash = Math.max(s.lastIndexOf("/"), s.lastIndexOf("\\"));
  if (slash < 0) return { expanded: s, parentDir: null, prefix: s.toLowerCase() };
  const parentDir = slash === 0 ? "/" : s.slice(0, slash + 1);
  return { expanded: s, parentDir, prefix: s.slice(slash + 1).toLowerCase() };
}

export function GoToDialog({ onClose }: { onClose: () => void }) {
  const settings = useStore((s) => s.settings);
  const info = useStore((s) => s.info);
  const drives = useStore((s) => s.drives);
  const pins = useStore((s) => s.pins);
  const recent = useStore((s) => s.recent);
  const frequent = useStore((s) => s.frequent);
  const { navigate, newTab, showToast } = useStore.getState();

  const [query, setQuery] = useState("");
  const [known, setKnown] = useState<{ label: string; path: string }[]>([]);
  const [childDirs, setChildDirs] = useState<string[]>([]);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const sep = info?.separator || "\\";

  useEffect(() => {
    let alive = true;
    inputRef.current?.focus();
    void api.knownFolders().then((k) => alive && setKnown(k)).catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const parsed = useMemo(() => splitAutocompletePath(query, info?.home, sep), [query, info?.home, sep]);

  useEffect(() => {
    if (!parsed.parentDir) {
      setChildDirs([]);
      return;
    }
    let alive = true;
    const timer = setTimeout(() => {
      void api
        .listDir(parsed.parentDir!)
        .then((res) => {
          if (!alive) return;
          const dirs = res.entries
            .filter((e) => e.isDir && (!parsed.prefix || e.name.toLowerCase().startsWith(parsed.prefix)))
            .slice(0, 30)
            .map((e) => joinPath(parsed.parentDir!, e.name));
          setChildDirs(dirs);
        })
        .catch(() => alive && setChildDirs([]));
    }, 65);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [parsed.parentDir, parsed.prefix]);

  const items = useMemo<GoToItem[]>(() => {
    const out: GoToItem[] = [];
    const seen = new Set<string>();
    const push = (item: GoToItem) => {
      const key = item.path.toLowerCase();
      if (!item.path || seen.has(key)) return;
      seen.add(key);
      out.push(item);
    };

    for (const p of childDirs) {
      push({ path: p, label: baseName(p) || p, sub: p, group: "Suggestions" });
    }
    for (const f of frequent.slice(0, 8)) {
      push({ path: f, label: baseName(f) || f, sub: f, group: "Recent" });
    }
    for (const r of recent.filter((x) => x.isDir).slice(0, 12)) {
      push({ path: r.path, label: baseName(r.path) || r.path, sub: r.path, group: "Recent" });
    }
    for (const k of known) {
      push({ path: k.path, label: k.label, sub: k.path, group: "System" });
    }
    for (const p of pins.filter((x) => !x.isFile)) {
      push({ path: p.path, label: baseName(p.path) || p.path, sub: p.path, group: "Pinned" });
    }
    for (const d of drives) {
      push({
        path: d.mount,
        label: settings ? driveName(d, settings.appearance) : d.name || d.mount,
        sub: d.mount,
        group: "Drives",
      });
    }

    const q = query.trim().toLowerCase();
    if (!q || parsed.parentDir) {
      return parsed.parentDir
        ? out.filter((i) => i.group === "Suggestions" || i.path.toLowerCase().includes(parsed.expanded.toLowerCase())).slice(0, 40)
        : out.slice(0, 40);
    }
    return out
      .filter((i) => i.label.toLowerCase().includes(q) || i.path.toLowerCase().includes(q))
      .slice(0, 40);
  }, [childDirs, frequent, recent, known, pins, drives, settings, query, parsed]);

  useEffect(() => {
    setActive(0);
  }, [items.length, query]);

  const go = async (targetPath: string, openNewTab: boolean) => {
    const trimmed = targetPath.trim();
    if (!trimmed) return;
    const resolvedInput = splitAutocompletePath(trimmed, info?.home, sep).expanded || trimmed;
    if (isRemote(resolvedInput)) {
      if (openNewTab) newTab(resolvedInput);
      else navigate(resolvedInput);
      onClose();
      return;
    }
    try {
      const r = await api.resolvePath(resolvedInput);
      const dest = r.isDir ? r.path : (parentPath(r.path) ?? r.path);
      if (openNewTab) newTab(dest);
      else navigate(dest);
      if (!r.isDir) useStore.setState({ pendingSelect: r.path });
      onClose();
    } catch {
      if (openNewTab) newTab(resolvedInput);
      else navigate(resolvedInput);
      onClose();
    }
  };

  const autocomplete = () => {
    const hit = items[active] ?? items[0];
    if (!hit) return;
    const next = hit.path.endsWith("/") || hit.path.endsWith("\\") ? hit.path : `${hit.path}${sep}`;
    setQuery(next);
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
      setActive((i) => (items.length ? (i + 1) % items.length : 0));
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
      return;
    }
    if (e.key === "Tab") {
      e.preventDefault();
      autocomplete();
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      const chosen = items[active]?.path;
      const target = query.trim() && (parsed.parentDir || !chosen) ? query : (chosen ?? query);
      if (!target.trim()) {
        showToast("Type a path or select a folder.");
        return;
      }
      void go(target, e.ctrlKey || e.metaKey);
    }
  };

  let lastGroup = "";
  return (
    <div className="modal-backdrop palette-backdrop" onMouseDown={onClose}>
      <div
        className="dialog palette-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Go to folder or path"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        <div className="palette-head">
          <Icon name="folderOpen" size={16} />
          <input
            ref={inputRef}
            className="palette-input"
            value={query}
            spellCheck={false}
            placeholder="Go to path, ~, system folder, or recent directory…"
            aria-label="Go to path"
            onChange={(e) => setQuery(e.target.value)}
          />
          <span className="palette-badge">GoTo</span>
        </div>

        <div className="palette-list" role="listbox" aria-label="Destinations">
          {items.length === 0 ? (
            <div className="inspector-empty muted">No matching folders — press Enter to resolve typed path.</div>
          ) : (
            items.map((item, idx) => {
              const header = item.group !== lastGroup ? item.group : null;
              lastGroup = item.group;
              return (
                <div key={`${item.group}:${item.path}`}>
                  {header && <div className="palette-section">{header}</div>}
                  <button
                    type="button"
                    role="option"
                    aria-selected={idx === active}
                    data-active={idx === active || undefined}
                    className="palette-row"
                    onMouseEnter={() => setActive(idx)}
                    onClick={(e) => void go(item.path, e.ctrlKey || e.metaKey)}
                  >
                    <FileIcon kind={item.group === "Drives" ? "drive" : "folder"} size={16} />
                    <span className="palette-row-main">
                      <span className="palette-row-title">{item.label}</span>
                      <span className="palette-row-sub mono">{item.sub}</span>
                    </span>
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="palette-foot">
          <span><kbd>Enter</kbd> Open</span>
          <span><kbd>Ctrl+Enter</kbd> New tab</span>
          <span><kbd>Tab</kbd> Autocomplete</span>
          <span><kbd>Esc</kbd> Close</span>
        </div>
      </div>
    </div>
  );
}
