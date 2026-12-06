// Shared headless feature-request form used across Updates, Documentation, and About.
// Enforces a 1-per-day submission cooldown and makes system telemetry strictly opt-in
// with per-metric opt-out toggles persisted in settings.

import { useEffect, useState } from "react";
import { api, type FeatureRequestStatus } from "../api";
import { useStore } from "../store";
import { formatDate } from "../util/format";
import { Icon } from "./Icons";

const INCLUDE_KEY = "feedback.featureIncludeMetrics";
const EXCLUDED_KEY = "feedback.featureExcludedMetrics";

function formatRemaining(nextUnixSecs: number): string {
  const diffSecs = Math.max(60, nextUnixSecs - Math.floor(Date.now() / 1000));
  const hours = Math.floor(diffSecs / 3600);
  const mins = Math.ceil((diffSecs % 3600) / 60);
  return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
}

export function FeatureRequestBox() {
  const settings = useStore((s) => s.settings);
  const { updateSettings, showToast } = useStore.getState();
  const [status, setStatus] = useState<FeatureRequestStatus | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [showMetrics, setShowMetrics] = useState(false);

  const includeMetrics = settings?.advanced[INCLUDE_KEY] === true;
  const rawExcluded = settings?.advanced[EXCLUDED_KEY];
  const excludedSet = new Set(Array.isArray(rawExcluded) ? rawExcluded.filter((x): x is string => typeof x === "string") : []);

  useEffect(() => {
    let alive = true;
    void api
      .featureRequestStatus()
      .then((s) => alive && setStatus(s))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const setInclude = (on: boolean) => {
    updateSettings((s) => {
      s.advanced = { ...s.advanced, [INCLUDE_KEY]: on };
    });
    if (on) setShowMetrics(true);
  };

  const toggleMetric = (id: string, keep: boolean) => {
    const next = new Set(excludedSet);
    if (keep) next.delete(id);
    else next.add(id);
    updateSettings((s) => {
      s.advanced = { ...s.advanced, [EXCLUDED_KEY]: [...next] };
    });
  };

  const submit = async () => {
    const clean = text.trim();
    if (!clean || busy || status?.canSend === false) return;
    setBusy(true);
    try {
      const next = await api.featureRequestSend(clean, includeMetrics, [...excludedSet]);
      setStatus(next);
      setText("");
      showToast("Feature request sent. Thank you!");
    } catch (e) {
      showToast(String(e));
    } finally {
      setBusy(false);
    }
  };

  const limited = status?.canSend === false;
  const canSubmit = !busy && !limited && text.trim().length > 0;
  const includedCount = (status?.metrics.length ?? 0) - [...excludedSet].filter((id) => status?.metrics.some((m) => m.id === id)).length;

  return (
    <div className="feature-request-box" aria-label="Feature request form">
      <div className="feature-request-head">
        <div>
          <strong>Send a feature request</strong>
          <p className="muted feature-request-sub">
            Requests go straight to the developer&apos;s feedback form without leaving the app (limited to 1 request per day).
          </p>
        </div>
        {status?.lastSentAt && (
          <span className="muted feature-request-last">
            Last sent {formatDate(status.lastSentAt * 1000)}
          </span>
        )}
      </div>

      <textarea
        className="feature-request-textarea"
        rows={4}
        maxLength={8000}
        disabled={limited || busy}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={
          limited && status?.nextAllowedAt
            ? `Daily limit reached (1 per day). Available again in about ${formatRemaining(status.nextAllowedAt)}.`
            : "Describe the feature you would like to see, how it helps your workflow, or how it should behave…"
        }
        aria-label="Feature request description"
      />

      <div className="telemetry-box" data-opt-in={includeMetrics || undefined}>
        <label className="telemetry-main-check">
          <input
            type="checkbox"
            checked={includeMetrics}
            disabled={limited || busy}
            onChange={(e) => setInclude(e.target.checked)}
          />
          <span>
            <strong>Optionally include anonymous system metrics</strong> (off by default / opt-in) to help understand the hardware and runtime your request targets
          </span>
        </label>
        <p className="muted telemetry-privacy-note">
          Sending system data is <strong>completely optional</strong>. Submitted headlessly to a public Google Form that requires no sign-in and records <strong>no personal information</strong> (no username, computer name, email, or file paths).
        </p>

        <div className="telemetry-disclosure-row">
          <button type="button" className="secondary" onClick={() => setShowMetrics((v) => !v)}>
            {showMetrics ? "Hide requested system metrics" : `View or choose system metrics (${status?.metrics.length ?? 7})`}
          </button>
          <span className="muted telemetry-count">
            {includeMetrics
              ? `${Math.max(0, includedCount)} of ${status?.metrics.length ?? 7} metric(s) will be attached`
              : "0 metrics will be sent"}
          </span>
        </div>

        {(showMetrics || includeMetrics) && status && (
          <div className="telemetry-metrics-list" role="group" aria-label="Requested system metrics">
            {status.metrics.map((m) => {
              const checked = !excludedSet.has(m.id);
              return (
                <label key={m.id} className="telemetry-metric-item" data-off={!checked || !includeMetrics || undefined}>
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={!includeMetrics || limited || busy}
                    onChange={(e) => toggleMetric(m.id, e.target.checked)}
                  />
                  <span className="telemetry-metric-label">{m.label}</span>
                  <code className="telemetry-metric-val">{m.value}</code>
                </label>
              );
            })}
          </div>
        )}
      </div>

      <div className="feature-request-footer">
        {limited && status?.nextAllowedAt ? (
          <span className="muted">You can send 1 feature request per day. Next request available in ~{formatRemaining(status.nextAllowedAt)}.</span>
        ) : (
          <span className="muted">{text.trim().length}/8000 characters</span>
        )}
        <button type="button" className="primary" disabled={!canSubmit} onClick={() => void submit()}>
          <Icon name="send" size={13} /> {busy ? "Sending…" : "Send feature request"}
        </button>
      </div>
    </div>
  );
}
