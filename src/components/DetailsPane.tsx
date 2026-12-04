// Details pane: everything the OS knows about the selection, plus folder
// statistics and checksums computed on demand in the background.

import { useEffect, useMemo, useRef, useState } from "react";
import { api, type Details, type FolderStats, type MultiStats } from "../api";
import { useStore } from "../store";
import { adv } from "../settings/advanced";
import {
  folderLiveKey,
  folderLiveSummary,
  isLiveAt,
  liveKey,
  liveSummary,
  setInspectedFolder,
  useLive,
  type LiveFile,
} from "../util/liveFiles";
import { formatCount, formatDate, formatDuration, formatSize, kindOf, typeLabel } from "../util/format";
import { baseName, dirKey, isArchiveLoc, isRemote, maskAddresses, parentPath, parseLocation } from "../util/path";
import { FileIcon, Icon } from "./Icons";
import { Thumb } from "./Thumb";
import { loadOpener, onOpenersForgotten, openerApplies, peekOpener, showOpener } from "../util/opener";
import {
  attributeDeviceError,
  disconnectedBannerCopy,
  disconnectedDeviceForPath,
  looksLikeDisconnectErrorText,
} from "../util/deviceConnection";

function Row({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) {
  if (value == null || value === "") return null;
  return (
    <div className="details-row">
      <dt>{label}</dt>
      <dd className={mono ? "mono" : undefined}>{value}</dd>
    </div>
  );
}

/** "Opens with": the program a double-click starts, with its picture, and a way to change it. */
function OpensWith({ path, isDir }: { path: string; isDir: boolean }) {
  const [opener, setOpener] = useState(() => peekOpener(path, true));
  // Asked again when the program for some kind of file was just changed.
  const [asked, setAsked] = useState(0);
  useEffect(() => onOpenersForgotten(() => setAsked((n) => n + 1)), []);
  useEffect(() => {
    let alive = true;
    setOpener(peekOpener(path, true));
    if (!isDir) void loadOpener(path, true).then((o) => alive && setOpener(o)).catch(() => {});
    return () => {
      alive = false;
    };
  }, [path, isDir, asked]);
  const change = () => useStore.getState().chooseApp(path);
  if (isDir) return <Row label="Opens in" value="This window" />;
  if (!opener) return null;
  const words = opener.kind === "app" ? opener.name : opener.kind === "runs" ? "Runs itself" : opener.kind === "missing" ? `${opener.name || "The program"} is missing` : "No program set";
  const icon = opener.iconUrl ? <img src={opener.iconUrl} width={16} height={16} alt="" draggable={false} /> : null;
  return (
    <Row
      label="Opens with"
      value={
        <span className="opens-with" data-kind={opener.kind} title={opener.id || undefined}>
          {icon}
          <span className="opens-with-name">{words}</span>
          {opener.kind !== "runs" && (
            <button className="link-btn" onClick={change}>
              {opener.kind === "app" ? "Change…" : "Choose…"}
            </button>
          )}
        </span>
      }
    />
  );
}

/** The files among these paths that are being written right now (empty when following is off). */
function useGrowing(paths: string[], on: boolean): LiveFile[] {
  const key = useLive((st) => (on ? liveKey(st.files, paths) : ""));
  return useMemo(() => {
    if (!key) return [];
    const files = useLive.getState().files;
    return paths.map((p) => files[p]).filter((l): l is LiveFile => !!l && l.growing);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

/** A transfer of this app that is writing into the folder of this file, if any. */
function transferFor(path: string) {
  const dir = parentPath(path);
  return Object.values(useStore.getState().transfers).find((t) => t.phase === "running" && dir != null && t.destDir === dir);
}

/** How a growing file is doing: how much, how fast, for how long. */
function LiveRows({ file, name }: { file: LiveFile; name?: string }) {
  const sum = liveSummary(file, Date.now());
  const t = transferFor(file.path);
  const paceMs = useLive((st) => st.meta.paceMs);
  const budgetLabel = useLive((st) => st.meta.budgetLabel);
  return (
    <dl className="details-list live-rows" data-live>
      {name && <div className="details-row"><dt>File</dt><dd>{name}</dd></div>}
      <Row label="Status" value={t ? "Being copied by this app" : "Being written"} />
      <Row label="Written so far" value={`${formatSize(file.size)}${sum.added > 0 ? ` (+${formatSize(sum.added)} since it was seen)` : ""}`} />
      <Row label="Speed now" value={file.rate > 0 ? `${formatSize(file.rate)}/s` : "paused"} />
      <Row label="Average speed" value={sum.average > 0 ? `${formatSize(sum.average)}/s` : null} />
      <Row label="Fastest" value={file.peak > 0 ? `${formatSize(file.peak)}/s` : null} />
      <Row label="Followed for" value={formatDuration(sum.seconds)} />
      <Row label="Last change" value={sum.sinceChange < 1.5 ? "just now" : `${Math.round(sum.sinceChange)} s ago`} />
      <Row label="Update pace" value={`${paceMs} ms · ${budgetLabel}`} />
      {t && t.bytesTotal > 0 && <Row label="This copy" value={`${Math.min(100, Math.round((t.bytesDone / t.bytesTotal) * 100))}% of ${formatSize(t.bytesTotal)}${t.etaSecs ? `, about ${formatDuration(t.etaSecs)} left` : ""}`} />}
    </dl>
  );
}

/** What a group of selected items adds up to: rich collective stats powered by index/cache + parallel stat. */
function MultiSummary({ paths }: { paths: string[] }) {
  const [multi, setMulti] = useState<MultiStats | null>(null);
  const [remoteItems, setRemoteItems] = useState<Details[] | null>(null);
  const [remoteFolders, setRemoteFolders] = useState<FolderStats | "loading" | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [forceLive, setForceLive] = useState(false);
  const key = paths.join("\n");
  const parentKeysKey = useMemo(
    () => [...new Set(paths.map((p) => dirKey(parentPath(p) ?? "")).filter(Boolean))].sort().join("\n"),
    [key],
  );
  const version = useStore((st) => {
    if (!parentKeysKey) return 0;
    let sum = 0;
    for (const k of parentKeysKey.split("\n")) sum += st.dirVersion[k] ?? 0;
    return sum;
  });
  const seenManualNonce = useRef(0);
  const settings = useStore((st) => st.settings);
  const liveOn = !!settings && adv<boolean>(settings, "live.enabled") && adv<boolean>(settings, "live.details");
  const autoMeasure = !!settings && adv<boolean>(settings, "cache.autoMeasureSelection") && adv<boolean>(settings, "files.folderSizes");
  const growing = useGrowing(paths, liveOn);
  const hasRemote = paths.some((p) => isRemote(p) || isArchiveLoc(p));

  useEffect(() => {
    setForceLive(false);
    setNonce(0);
    seenManualNonce.current = 0;
    setRefreshing(false);
  }, [key]);

  useEffect(() => {
    if (hasRemote) {
      setMulti(null);
      setRemoteItems(null);
      setRemoteFolders(null);
      let alive = true;
      const t = setTimeout(async () => {
        const got: Details[] = [];
        const queue = paths.slice(0, 500);
        await Promise.all(
          Array.from({ length: 6 }, async () => {
            for (let p = queue.shift(); p !== undefined && alive; p = queue.shift()) {
              const d = await api.getDetails(p).catch(() => null);
              if (d) got.push(d);
            }
          }),
        );
        if (alive) setRemoteItems(got);
      }, 120);
      return () => {
        alive = false;
        clearTimeout(t);
      };
    }

    let alive = true;
    const isManual = nonce > seenManualNonce.current;
    seenManualNonce.current = nonce;
    const t = setTimeout(() => {
      if (isManual) setRefreshing(true);
      void api
        .multiSelectionStats(paths, autoMeasure || forceLive, isManual && forceLive)
        .then((res) => {
          if (alive) {
            setMulti(res);
            setRefreshing(false);
          }
        })
        .catch(() => alive && setRefreshing(false));
    }, 90);
    return () => {
      alive = false;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, autoMeasure, hasRemote, nonce, forceLive, version]);

  const title = (
    <div className="details-title">
      <div className="multi-head-row">
        <strong>{paths.length.toLocaleString()} items selected</strong>
        {multi && multi.foldersFromCache > 0 && (
          <span className="pill multi-cache-pill" title="Folder totals loaded instantaneously from cache and drive index">
            Cached
          </span>
        )}
        {!hasRemote && multi && (
          <button
            className="link-button"
            disabled={refreshing}
            onClick={() => {
              setForceLive(true);
              setNonce((n) => n + 1);
            }}
          >
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
        )}
      </div>
    </div>
  );

  if (!hasRemote) {
    if (!multi) {
      return (
        <>
          {title}
          <div className="loading-bar" />
          <p className="muted">Analyzing selection…</p>
        </>
      );
    }
    const maxCat = Math.max(1, ...multi.categories.map((c) => c.bytes));
    const maxExt = Math.max(1, ...multi.byType.map((t) => t.bytes));
    const unmeasuredFolders = multi.folderCount - multi.foldersMeasured;
    const directLabel = [
      multi.fileCount ? `${formatCount(multi.fileCount)} file${multi.fileCount === 1 ? "" : "s"}` : "",
      multi.folderCount ? `${formatCount(multi.folderCount)} folder${multi.folderCount === 1 ? "" : "s"}` : "",
      multi.symlinkCount ? `${formatCount(multi.symlinkCount)} link${multi.symlinkCount === 1 ? "" : "s"}` : "",
    ]
      .filter(Boolean)
      .join(", ");
    const slackBytes = multi.totalSizeOnDisk > multi.totalBytes ? multi.totalSizeOnDisk - multi.totalBytes : 0;

    return (
      <div className="multi-summary">
        {title}
        <dl className="details-list">
          <Row label="Selected items" value={directLabel || formatCount(multi.totalItems)} />
          <Row
            label="Total size"
            value={`${formatSize(multi.totalBytes)} (${formatCount(multi.totalBytes)} bytes)${multi.complete ? "" : " · partial"}`}
          />
          {multi.totalSizeOnDisk !== multi.totalBytes && (
            <Row
              label="Size on disk"
              value={`${formatSize(multi.totalSizeOnDisk)}${slackBytes > 0 ? ` (+${formatSize(slackBytes)} slack)` : ""}`}
            />
          )}
          {multi.folderCount > 0 && multi.foldersMeasured > 0 && (
            <Row
              label="Nested contents"
              value={`${formatCount(multi.nestedFiles)} files, ${formatCount(multi.nestedFolders)} folders${multi.emptyFolders ? `, ${formatCount(multi.emptyFolders)} empty` : ""}`}
            />
          )}
          {multi.maxDepth > 0 && <Row label="Max depth" value={`${multi.maxDepth} level${multi.maxDepth === 1 ? "" : "s"}`} />}
          <Row
            label="Location"
            value={multi.commonParent ? maskAddresses(multi.commonParent) : `${formatCount(multi.uniqueParents)} folders`}
            mono
          />
          <Row label="Distinct types" value={multi.uniqueExtensions ? `${formatCount(multi.uniqueExtensions)} extensions` : undefined} />
          {paths.length > multi.totalItems && (
            <Row label="Coverage" value={`Includes the first ${formatCount(multi.totalItems)} selected items.`} />
          )}
        </dl>

        {unmeasuredFolders > 0 && (
          <div className="details-section">
            <button
              className="secondary"
              disabled={refreshing}
              onClick={() => {
                setForceLive(true);
                setNonce((n) => n + 1);
              }}
            >
              {refreshing ? "Measuring folders…" : `Measure ${unmeasuredFolders === 1 ? "1 uncached folder" : `${unmeasuredFolders} uncached folders`}`}
            </button>
          </div>
        )}

        {multi.fileCount > 0 && multi.minSize != null && multi.maxSize != null && (
          <div className="details-section">
            <strong>Size distribution</strong>
            <dl className="details-list">
              <Row label="Average file" value={multi.averageSize != null ? formatSize(multi.averageSize) : undefined} />
              <Row label="Median file" value={multi.medianSize != null ? formatSize(multi.medianSize) : undefined} />
              <Row label="Smallest file" value={formatSize(multi.minSize)} />
              <Row label="Largest file" value={formatSize(multi.maxSize)} />
              <Row label="Empty files" value={multi.zeroByteCount ? `${formatCount(multi.zeroByteCount)} (0 B)` : undefined} />
            </dl>
          </div>
        )}

        {(multi.newestModified || multi.oldestModified || multi.newestCreated || multi.oldestCreated) && (
          <div className="details-section">
            <strong>Timeline</strong>
            <dl className="details-list">
              <Row label="Newest change" value={multi.newestModified ? `${baseName(multi.newestModified.path)} · ${formatDate(multi.newestModified.value)}` : undefined} />
              <Row label="Oldest change" value={multi.oldestModified ? `${baseName(multi.oldestModified.path)} · ${formatDate(multi.oldestModified.value)}` : undefined} />
              <Row
                label="Created span"
                value={
                  multi.oldestCreated && multi.newestCreated
                    ? `${formatDate(multi.oldestCreated.value)} — ${formatDate(multi.newestCreated.value)}`
                    : undefined
                }
              />
            </dl>
          </div>
        )}

        {(multi.hiddenCount > 0 || multi.readonlyCount > 0 || multi.attributes.length > 0) && (
          <div className="details-section">
            <strong>Attributes</strong>
            <dl className="details-list">
              <Row label="Hidden" value={multi.hiddenCount ? `${formatCount(multi.hiddenCount)} of ${formatCount(multi.totalItems)}` : undefined} />
              <Row label="Read-only" value={multi.readonlyCount ? `${formatCount(multi.readonlyCount)} of ${formatCount(multi.totalItems)}` : undefined} />
              {multi.attributes.slice(0, 6).map((a) => (
                <Row key={a.name} label={a.name} value={`${formatCount(a.count)} item${a.count === 1 ? "" : "s"}`} />
              ))}
            </dl>
          </div>
        )}

        {growing.length > 0 && (
          <div className="details-section" data-live>
            <strong>Being written now ({growing.length})</strong>
            <dl className="details-list live-rows">
              <Row label="Total speed" value={`${formatSize(growing.reduce((n, l) => n + l.rate, 0))}/s`} />
            </dl>
            {growing.map((l) => (
              <LiveRows key={l.path} file={l} name={baseName(l.path)} />
            ))}
          </div>
        )}

        {multi.categories.length > 0 && (
          <div className="details-section">
            <strong>Space by category</strong>
            {multi.categories.map((c) => (
              <div key={c.category} className="type-row" title={`${formatCount(c.count)} items · ${formatSize(c.bytes)}`}>
                <span className="type-name">{c.category}</span>
                <div className="meter">
                  <div className="meter-fill" style={{ width: `${(c.bytes / maxCat) * 100}%` }} />
                </div>
                <span className="type-size">{formatSize(c.bytes)}</span>
              </div>
            ))}
          </div>
        )}

        {multi.byType.length > 0 && (
          <div className="details-section">
            <strong>Space by type</strong>
            {multi.byType.map((t) => (
              <div key={t.extension} className="type-row" title={`${formatCount(t.count)} files`}>
                <span className="type-name">{t.extension === "(none)" ? t.extension : `.${t.extension}`}</span>
                <div className="meter">
                  <div className="meter-fill" style={{ width: `${(t.bytes / maxExt) * 100}%` }} />
                </div>
                <span className="type-size">{formatSize(t.bytes)}</span>
              </div>
            ))}
          </div>
        )}

        {multi.largest.length > 0 && (
          <div className="details-section">
            <strong>Largest in selection</strong>
            {multi.largest.slice(0, 6).map((f) => (
              <div key={f.path} className="type-row" title={f.path}>
                <FileIcon kind={kindOf(f.path, false)} size={14} />
                <span className="grow file-name">{baseName(f.path)}</span>
                <span className="type-size">{formatSize(f.value)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Fallback for mixed remote / archive selections.
  if (!remoteItems) return <>{title}<p className="muted">Adding up…</p></>;
  const dirs = remoteItems.filter((d) => d.kind === "folder");
  const files = remoteItems.filter((d) => d.kind !== "folder");
  const liveSize = (d: Details) => growing.find((l) => l.path === d.path)?.size ?? d.size;
  const fileBytes = files.reduce((n, d) => n + liveSize(d), 0);
  const parents = new Set(remoteItems.map((d) => d.parent));
  const stats = remoteFolders && remoteFolders !== "loading" ? remoteFolders : null;

  return (
    <div className="multi-summary">
      {title}
      <dl className="details-list">
        <Row label="Contains" value={[files.length && `${formatCount(files.length)} files`, dirs.length && `${formatCount(dirs.length)} folders`].filter(Boolean).join(" and ")} />
        <Row label="Size" value={files.length ? `${formatSize(fileBytes)}${dirs.length ? " in the files" : ""}` : undefined} />
        <Row label="Location" value={parents.size === 1 ? maskAddresses([...parents][0] ?? "") : `${parents.size} folders`} mono />
      </dl>
      {stats && (
        <div className="details-section">
          <dl className="details-list">
            <Row label="Inside folders" value={`${formatCount(stats.files)} files, ${formatCount(stats.folders)} folders`} />
            <Row label="Everything" value={formatSize(stats.totalBytes + fileBytes)} />
          </dl>
        </div>
      )}
    </div>
  );
}

/** True when an error means the inspected item no longer exists on disk or inside the archive/remote store. */
function looksLikeRemovedError(msg: string): boolean {
  return /\b(not found|no such file|cannot find|does not exist|enoent|os error 2\b|os error 3\b|path does not exist)\b/i.test(msg);
}

export function DetailsPane({ paths, embedded }: { paths?: string[]; embedded?: boolean } = {}) {
  const liveSelection = useStore((s) => s.selection);
  const selection = paths ?? liveSelection;
  const location = useStore((s) => (paths ? "" : (s.tabs.find((t) => t.id === s.activeTab)?.location ?? "")));
  const loc = parseLocation(location);
  // One selected item, or the folder being viewed when nothing is selected.
  const target = selection.length === 1 ? selection[0] : selection.length === 0 && loc.kind === "folder" ? loc.path : null;
  const targetKey = target ? dirKey(target) : "";
  const parentKey = target ? dirKey(parentPath(target) ?? "") : "";

  // Refetch silently when the item's folder (or the folder itself) changes on disk.
  const version = useStore((s) => (targetKey ? s.dirVersion[targetKey] ?? 0 : 0) + (parentKey ? s.dirVersion[parentKey] ?? 0 : 0));
  const [details, setDetails] = useState<Details | null>(null);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [missingTarget, setMissingTarget] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const [manualNonce, setManualNonce] = useState(0);
  const [manualRefreshing, setManualRefreshing] = useState(false);
  const seenManualNonce = useRef(0);
  const [stats, setStats] = useState<FolderStats | "loading" | null>(null);
  const statsRef = useRef<FolderStats | "loading" | null>(null);
  statsRef.current = stats;
  const [hash, setHash] = useState<string | "loading" | null>(null);
  const devices = useStore((s) => s.devices);
  const drives = useStore((s) => s.drives);
  const os = useStore((s) => s.info?.os);
  const devicesLoaded = useStore((s) => s.devicesLoaded);
  const drivesLoaded = useStore((s) => s.drivesLoaded);
  const deviceSnap = { devices, drives, os, devicesLoaded, drivesLoaded };
  const targetDisconnected = disconnectedDeviceForPath(target, deviceSnap);
  const multiSummaryBanner = useMemo(() => {
    for (const p of selection) {
      const d = disconnectedDeviceForPath(p, deviceSnap);
      if (d) return disconnectedBannerCopy(d);
    }
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selection.join("\n"), devices, drives, os, devicesLoaded, drivesLoaded]);

  // A different item: start clean. The same item changing on disk: keep showing it and swap the numbers in place.
  useEffect(() => {
    setDetails(null);
    setDetailsError(null);
    setMissingTarget(null);
    setStats(null);
    setHash(null);
    setManualNonce(0);
    seenManualNonce.current = 0;
    setManualRefreshing(false);
  }, [target]);

  const settings = useStore((st) => st.settings);
  // With folder sizes switched on (the performance presets do that), a folder's size and contents are measured as
  // soon as its details arrive; with it off, the button below still does it on request.
  const autoSizes = !!settings && adv<boolean>(settings, "files.folderSizes");
  const autoKind = details?.kind;
  const autoPath = details?.path;
  useEffect(() => {
    if (!autoSizes || !target || autoPath !== target || autoKind !== "folder" || isRemote(target) || isArchiveLoc(target)) return;
    if (statsRef.current !== null) return;
    let alive = true;
    setStats("loading");
    api
      .folderStats(target, true)
      .then((r) => alive && setStats(r))
      .catch(() => alive && setStats(null));
    return () => {
      alive = false;
    };
  }, [autoSizes, target, autoPath, autoKind]);
  const liveOn = !!settings && adv<boolean>(settings, "live.enabled") && adv<boolean>(settings, "live.details");
  const growing = useGrowing(target ? [target] : [], liveOn);
  const live = growing[0];
  const blockHash = !!settings && adv<boolean>(settings, "live.blockHash") && !!target && (!!live || isLiveAt(target));
  const isFolderTarget = liveOn && autoKind === "folder" && !!target && autoPath === target && !isRemote(target) && !isArchiveLoc(target);
  useEffect(() => {
    setInspectedFolder(isFolderTarget ? target : null);
    return () => setInspectedFolder(null);
  }, [isFolderTarget, target]);
  const folderKey = useLive((st) => (isFolderTarget && target ? folderLiveKey(st.files, target) : ""));
  const folderActivity = useMemo(
    () => (folderKey && target ? folderLiveSummary(useLive.getState().files, target, Date.now()) : null),
    [folderKey, target],
  );
  const paceMs = useLive((st) => st.meta.paceMs);
  const budgetLabel = useLive((st) => st.meta.budgetLabel);

  useEffect(() => {
    if (!target) return;
    if (targetDisconnected) {
      setDetailsError(attributeDeviceError("The device is disconnected.", [target], deviceSnap, "read details"));
      setManualRefreshing(false);
      return;
    }
    let alive = true;
    const isManual = manualNonce > seenManualNonce.current;
    seenManualNonce.current = manualNonce;
    setDetailsError(null);
    if (isManual) setManualRefreshing(true);
    // Brief delay on non-manual changes so arrowing quickly through a list does not stat every row.
    const delay = isManual ? 0 : 60;
    const t = setTimeout(() => {
      api
        .getDetails(target)
        .then((d) => {
          if (!alive) return;
          setDetails(d);
          setDetailsError(null);
          setMissingTarget(null);
          if (d.kind === "folder" && !isRemote(d.path) && !isArchiveLoc(d.path) && (isManual || autoSizes || (statsRef.current && statsRef.current !== "loading"))) {
            void api
              .folderStats(d.path, !isManual && autoSizes, isManual)
              .then((r) => {
                if (alive) {
                  setStats(r);
                  if (isManual) setManualRefreshing(false);
                }
              })
              .catch(() => {
                if (alive && isManual) setManualRefreshing(false);
              });
          } else {
            if (isManual) setManualRefreshing(false);
          }
        })
        .catch((e) => {
          if (!alive) return;
          const msg = String(e);
          if (looksLikeRemovedError(msg)) {
            setDetails(null);
            setStats(null);
            setHash(null);
            setDetailsError(null);
            setMissingTarget(target);
            setManualRefreshing(false);
            if (selection.length === 1 && dirKey(selection[0]) === dirKey(target)) {
              useStore.getState().pruneSelection([target]);
            }
            return;
          }
          if (looksLikeDisconnectErrorText(msg)) useStore.getState().refreshDrives();
          setDetailsError(attributeDeviceError(msg, [target], deviceSnap, "read details"));
          setManualRefreshing(false);
        });
    }, delay);
    return () => {
      alive = false;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, version, manualNonce, retryTick, targetDisconnected?.root]);

  if (selection.length > 1) {
    return (
      <aside className="details-pane" data-embedded={embedded || undefined}>
        {multiSummaryBanner && (
          <div className="analysis-banner device-disconnected-banner" role="alert">
            <Icon name="warning" size={14} />
            <div className="dir-loading-copy">
              <strong>{multiSummaryBanner.title}</strong>
              <span>{multiSummaryBanner.detail}</span>
            </div>
          </div>
        )}
        <MultiSummary paths={selection} />
      </aside>
    );
  }
  if (!target || missingTarget === target || !details || dirKey(details.path) !== targetKey) {
    const disBanner = targetDisconnected ? disconnectedBannerCopy(targetDisconnected) : null;
    return (
      <aside className="details-pane" data-embedded={embedded || undefined}>
        {disBanner && (
          <div className="analysis-banner device-disconnected-banner" role="alert">
            <Icon name="warning" size={14} />
            <div className="dir-loading-copy">
              <strong>{disBanner.title}</strong>
              <span>{disBanner.detail}</span>
            </div>
          </div>
        )}
        {!target || missingTarget === target ? (
          <p className="muted">Select a file or folder to see its details.</p>
        ) : detailsError ? (
          <div className="details-title">
            <strong>{baseName(target) || target}</strong>
            <span className="muted">{detailsError}</span>
            <button className="secondary" onClick={() => setRetryTick((n) => n + 1)}>Retry</button>
          </div>
        ) : (
          <div className="details-title">
            <strong>{baseName(target) || target}</strong>
            <span className="muted">Loading details…</span>
          </div>
        )}
      </aside>
    );
  }

  const d = details;
  const isDir = d.kind === "folder";
  const calcStats = () => {
    setStats("loading");
    api.folderStats(d.path).then(setStats).catch(() => setStats(null));
  };
  const calcHash = () => {
    setHash("loading");
    api.hashFile(d.path).then(setHash).catch(() => setHash(null));
  };
  const max = stats && stats !== "loading" ? Math.max(1, ...stats.byType.map((t) => t.bytes)) : 1;

  return (
    <aside className="details-pane" data-embedded={embedded || undefined}>
      {targetDisconnected && (
        <div className="analysis-banner device-disconnected-banner" role="alert">
          <Icon name="warning" size={14} />
          <div className="dir-loading-copy">
            <strong>{disconnectedBannerCopy(targetDisconnected).title}</strong>
            <span>{disconnectedBannerCopy(targetDisconnected).detail}</span>
          </div>
        </div>
      )}
      <div className="details-preview">
        <Thumb path={d.path} name={d.name} isDir={isDir} modified={d.modified} size={160} iconSize={72} view="pane" />
      </div>
      <div className="details-title">
        <div className="multi-head-row">
          <strong>{d.name}</strong>
          <button
            className="link-button"
            disabled={manualRefreshing}
            onClick={() => setManualNonce((n) => n + 1)}
          >
            {manualRefreshing ? "Refreshing…" : "Refresh"}
          </button>
        </div>
        <span className="muted">{isDir ? "File folder" : typeLabel(d.name, false)}</span>
      </div>

      <dl className="details-list">
        <Row label="Location" value={d.parent ? maskAddresses(d.parent) : d.parent} mono />
        {!isDir && <Row label="Size" value={`${formatSize(live?.size ?? d.size)} (${formatCount(live?.size ?? d.size)} bytes)`} />}
        {!isDir && d.sizeOnDisk != null && <Row label="Size on disk" value={formatSize(d.sizeOnDisk)} />}
        {isDir && <Row label="Contains" value={d.itemCount != null ? `${formatCount(d.itemCount)} ${d.itemCount === 1 ? "item" : "items"}` : null} />}
        <Row label="Modified" value={formatDate(live?.modified ?? d.modified)} />
        <Row label="Created" value={formatDate(d.created)} />
        <Row label="Accessed" value={formatDate(d.accessed)} />
        <Row label="Content type" value={d.mime} />
        {showOpener(settings) && openerApplies(d.path) && <OpensWith path={d.path} isDir={isDir} />}
        <Row label="Dimensions" value={d.image ? `${d.image[0]} × ${d.image[1]} px` : null} />
        {d.media.map((f) => (
          <Row key={f.label} label={f.label} value={f.value} />
        ))}
        <Row label="Link target" value={d.symlinkTarget} mono />
        <Row label="Read-only" value={d.readonly ? "Yes" : null} />
        <Row label="Hidden" value={d.hidden ? "Yes" : null} />
        <Row label="Attributes" value={d.attributes.join(", ")} />
        {d.unix && (
          <>
            <Row label="Permissions" value={`${d.unix.mode} (${d.unix.octal})`} mono />
            <Row label="Owner / group" value={`${d.unix.uid} / ${d.unix.gid}`} />
            <Row label="Hard links" value={!isDir && d.unix.hardLinks > 1 ? d.unix.hardLinks : null} />
            <Row label="Inode" value={d.unix.inode} />
          </>
        )}
        {d.volume && (
          <>
            <Row label="Drive" value={`${d.volume.name} (${d.volume.fs.toUpperCase() || "unknown"})`} />
            <Row label="Free on drive" value={`${formatSize(d.volume.available)} of ${formatSize(d.volume.total)}`} />
          </>
        )}
      </dl>

      {live && (
        <div className="details-section" data-live>
          <strong>Being written now</strong>
          <LiveRows file={live} />
        </div>
      )}

      {isDir && liveOn && folderActivity && folderActivity.activeCount > 0 && (
        <div className="details-section" data-live>
          <strong>Folder activity now</strong>
          <dl className="details-list live-rows">
            <Row label="Files modifying" value={`${formatCount(folderActivity.activeCount)} (${paceMs} ms · ${budgetLabel})`} />
            <Row label="Write speed now" value={folderActivity.totalRate > 0 ? `${formatSize(folderActivity.totalRate)}/s` : "paused"} />
            <Row label="Peak write speed" value={folderActivity.totalPeak > 0 ? `${formatSize(folderActivity.totalPeak)}/s` : null} />
            <Row label="Written in burst" value={folderActivity.totalWritten > 0 ? `+${formatSize(folderActivity.totalWritten)}` : null} />
          </dl>
          <ul className="live-folder-files">
            {folderActivity.activeFiles.slice(0, 6).map((f) => {
              const written = Math.max(0, f.size - f.startSize);
              return (
                <li key={f.path} className="live-file-row" title={f.path}>
                  <span className="live-file-name">{baseName(f.path)}</span>
                  <span className="live-file-stat">
                    {f.rate > 0 ? `${formatSize(f.rate)}/s` : "paused"}
                    {written > 0 ? ` (+${formatSize(written)})` : ""}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {!isDir && !isRemote(d.path) && !isArchiveLoc(d.path) && (
        <div className="details-section">
          {hash === null ? (
            <button className="secondary" disabled={blockHash} title={blockHash ? "The file is still being written. This works once it stops growing." : undefined} onClick={calcHash}>
              {blockHash ? "Compute SHA-256 (file still being written)" : "Compute SHA-256"}
            </button>
          ) : hash === "loading" ? (
            <span className="muted">Hashing…</span>
          ) : (
            <dl className="details-list">
              <Row label="SHA-256" value={hash} mono />
            </dl>
          )}
        </div>
      )}

      {isDir && !isRemote(d.path) && !isArchiveLoc(d.path) && (
        <div className="details-section">
          {stats === null ? (
            <button className="secondary" onClick={calcStats}>
              Calculate folder size and contents
            </button>
          ) : stats === "loading" ? (
            <>
              <div className="loading-bar" />
              <span className="muted">Measuring folder…</span>
            </>
          ) : (
            <>
              <dl className="details-list">
                <Row label="Total size" value={`${formatSize(stats.totalBytes)}${stats.complete ? "" : " (partial)"}`} />
                <Row label="Files" value={formatCount(stats.files)} />
                <Row label="Folders" value={formatCount(stats.folders)} />
                <Row label="Empty folders" value={stats.emptyFolders ? formatCount(stats.emptyFolders) : null} />
                <Row label="Deepest level" value={stats.maxDepth} />
                <Row label="Newest file" value={stats.newest ? `${baseName(stats.newest.path)} · ${formatDate(stats.newest.value)}` : null} />
                <Row label="Oldest file" value={stats.oldest ? `${baseName(stats.oldest.path)} · ${formatDate(stats.oldest.value)}` : null} />
              </dl>
              {stats.byType.length > 0 && <h4>Space by type</h4>}
              {stats.byType.map((t) => (
                <div key={t.extension} className="type-row" title={`${formatCount(t.count)} files`}>
                  <span className="type-name">.{t.extension}</span>
                  <div className="meter">
                    <div className="meter-fill" style={{ width: `${(t.bytes / max) * 100}%` }} />
                  </div>
                  <span className="type-size">{formatSize(t.bytes)}</span>
                </div>
              ))}
              {stats.largest.length > 0 && <h4>Largest files</h4>}
              {stats.largest.slice(0, 5).map((f) => (
                <div key={f.path} className="type-row" title={f.path}>
                  <FileIcon kind={kindOf(f.path, false)} size={14} />
                  <span className="grow file-name">{baseName(f.path)}</span>
                  <span className="type-size">{formatSize(f.value)}</span>
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </aside>
  );
}
