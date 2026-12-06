// Settings > Updates: which build this is, whether a newer one is out, and the buttons to get it.

import { useEffect, useState } from "react";
import { api, on, type UpdateInfo } from "../api";
import { useStore } from "../store";
import { formatDate, formatSize, shortVersion } from "../util/format";
import { usePulse } from "../util/pulse";
import { Icon } from "./Icons";

/** "37.13 (release)" or "f6e5d4c (build)". */
export const latestLabel = (l: UpdateInfo["latest"]) => (!l ? "" : l.source === "release" ? `${l.version ? shortVersion(l.version) : l.sha.slice(0, 7)} (release)` : `${l.sha.slice(0, 7)} (build)`);

function statusSummary(info: UpdateInfo, enabled: boolean | undefined): { tone: "ok" | "accent" | "warn" | "muted"; label: string } {
  if (info.ready) return { tone: "accent", label: "Ready to install" };
  if (info.failed) return { tone: "warn", label: "Install failed" };
  if (info.status === "error") return { tone: "warn", label: "Check failed" };
  if (info.status === "available") return { tone: "accent", label: "Update available" };
  if (info.status === "unknown") return { tone: "muted", label: "Build status unknown" };
  if (enabled === false) return { tone: "muted", label: "Checks turned off" };
  return { tone: "ok", label: "Up to date" };
}

export function UpdatesPanel() {
  const [info, setInfo] = useState<UpdateInfo | null>(null);
  const [busy, setBusy] = useState<"check" | "download" | "install" | null>(null);
  const [checkAt, setCheckAt] = useState(0);
  const checkSpin = usePulse(checkAt, 850);
  const [error, setError] = useState("");
  const enabled = useStore((s) => s.settings?.updates.enabled);

  useEffect(() => {
    void api.updateStatus().then(setInfo).catch(() => {});
    const offs = [on("update-ready", setInfo), on("update-available", setInfo), on("update-failed", setInfo)];
    return () => offs.forEach((o) => void Promise.resolve(o).then((f) => f?.()));
  }, []);

  const run = async (kind: "check" | "download" | "install", job: () => Promise<unknown>) => {
    setBusy(kind);
    if (kind === "check") setCheckAt(Date.now());
    setError("");
    try {
      const r = await job();
      if (kind === "check") setInfo(r as UpdateInfo);
      else setInfo(await api.updateStatus());
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(null);
    }
  };

  if (!info) return <p className="muted">Checking update state…</p>;
  const latest = info.latest;
  const when = info.lastCheck ? formatDate(info.lastCheck * 1000) : "Never";
  const newer = info.status === "available" || info.status === "unknown";
  const badge = statusSummary(info, enabled);
  const statusNote =
    info.status === "available"
      ? "A newer build is ready to download."
      : info.message || (enabled === false ? "Automatic update checks are turned off." : "You are running the latest known build.");

  return (
    <div className="updates-panel">
      <div className="updates-hero">
        <div className="updates-hero-id">
          <div className="updates-version-row">
            <span className="updates-version-badge">v{shortVersion(info.version)}</span>
            <code className="updates-sha">{info.sha ? info.sha.slice(0, 7) : "local build"}</code>
            <span className="updates-status-pill" data-tone={badge.tone}>
              {badge.label}
            </span>
          </div>
          <p className={info.status === "error" ? "error-text updates-note" : "muted updates-note"}>{statusNote}</p>
        </div>
        <div className="updates-actions row-buttons">
          <button className="secondary reload-btn" data-spinning={busy === "check" ? "loop" : checkSpin} disabled={busy != null || enabled === false} onClick={() => void run("check", api.updateCheck)}>
            <Icon name="refresh" size={13} /> {busy === "check" ? "Checking…" : "Check now"}
          </button>
          {newer && !info.ready && !info.failed && (
            <button className="primary" disabled={busy != null} onClick={() => void run("download", api.updateDownload)}>
              <Icon name="download" size={13} /> {busy === "download" ? "Starting…" : info.status === "unknown" ? "Install newest build" : "Update now"}
            </button>
          )}
          {info.ready && (
            <>
              <button className="primary" disabled={busy != null} onClick={() => void run("install", api.updateInstall)}>
                Restart to finish updating
              </button>
              <button className="secondary" disabled={busy != null} onClick={() => void run("check", async () => { await api.updateDiscard(); return api.updateStatus(); })}>
                Discard download
              </button>
            </>
          )}
        </div>
      </div>

      <div className="updates-meta-grid">
        <div className="updates-stat">
          <span className="updates-stat-label">Installed build</span>
          <strong className="updates-stat-val">
            {shortVersion(info.version)} {info.sha ? `(${info.sha.slice(0, 7)})` : "(custom)"}
          </strong>
        </div>
        {latest && (
          <div className="updates-stat">
            <span className="updates-stat-label">Newest build</span>
            <strong className="updates-stat-val">{latestLabel(latest)}</strong>
            <span className="muted updates-stat-sub">
              {formatDate(Date.parse(latest.createdAt))} · {formatSize(latest.size)}
            </span>
          </div>
        )}
        <div className="updates-stat">
          <span className="updates-stat-label">Last checked</span>
          <strong className="updates-stat-val">{when}</strong>
        </div>
      </div>

      {info.failed && (
        <div className="update-failed" role="alert">
          <strong>The last update did not install.</strong>
          <p>{info.failed.note}</p>
          <p className="muted">It is not downloaded again by itself. You can run the installer yourself and watch where it installs, or try the automatic update once more.</p>
          <div className="row-buttons">
            <button className="primary" disabled={busy != null} onClick={() => void run("install", api.updateInstallManual)}>
              Run the installer myself
            </button>
            <button className="secondary" disabled={busy != null} onClick={() => void run("check", async () => { await api.updateForgetFailure(); return api.updateStatus(); })}>
              Try the automatic update again
            </button>
          </div>
        </div>
      )}
      {error && <p className="error-text">{error}</p>}
      {newer && !info.ready && <p className="muted">The download appears with your other transfers. When it is done you choose whether to restart now or later.</p>}
    </div>
  );
}
