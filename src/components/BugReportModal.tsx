// Pre-send review dialog for bug reports: never sends before the user inspects
// what will be transmitted. Telemetry metrics default on (opt-out) with per-metric
// opt-out toggles saved across sessions.

import { useEffect, useState } from "react";
import { api, type BugReportPreview } from "../api";
import { useStore } from "../store";

const INCLUDE_KEY = "feedback.bugIncludeMetrics";
const EXCLUDED_KEY = "feedback.bugExcludedMetrics";

export function BugReportModal({
  name,
  onClose,
  onSent,
}: {
  name: string;
  onClose: () => void;
  onSent?: () => void;
}) {
  const settings = useStore((s) => s.settings);
  const { updateSettings, showToast } = useStore.getState();
  const [preview, setPreview] = useState<BugReportPreview | null>(null);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const includeMetrics = settings?.advanced[INCLUDE_KEY] !== false;
  const rawExcluded = settings?.advanced[EXCLUDED_KEY];
  const excludedList = Array.isArray(rawExcluded) ? rawExcluded.filter((x): x is string => typeof x === "string") : [];
  const excludedKey = excludedList.join(",");
  const excludedSet = new Set(excludedList);

  useEffect(() => {
    let alive = true;
    void api
      .crashPreview(name, includeMetrics, excludedList)
      .then((p) => {
        if (alive) {
          setPreview(p);
          setError("");
        }
      })
      .catch((e) => {
        if (alive) setError(String(e));
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, includeMetrics, excludedKey]);

  const setInclude = (on: boolean) => {
    updateSettings((s) => {
      s.advanced = { ...s.advanced, [INCLUDE_KEY]: on };
    });
  };

  const toggleMetric = (id: string, keep: boolean) => {
    const next = new Set(excludedSet);
    if (keep) next.delete(id);
    else next.add(id);
    updateSettings((s) => {
      s.advanced = { ...s.advanced, [EXCLUDED_KEY]: [...next] };
    });
  };

  const confirmSend = async () => {
    if (sending) return;
    setSending(true);
    try {
      const msg = await api.crashSend(name, includeMetrics, excludedList);
      showToast(msg);
      onSent?.();
      onClose();
    } catch (e) {
      showToast(String(e));
      setSending(false);
    }
  };

  const totalMetrics = preview?.metrics.length ?? 0;
  const includedCount = preview ? preview.metrics.filter((m) => includeMetrics && !excludedSet.has(m.id)).length : 0;

  return (
    <div className="modal-backdrop bug-report-backdrop" role="presentation" onClick={onClose}>
      <div
        className="dialog bug-report-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Review bug report before sending"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bug-report-head">
          <h3>Review bug report before sending</h3>
          <button type="button" className="icon-button" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </div>

        <p className="muted bug-report-privacy">
          Sending this bug report is <strong>completely optional</strong>. If you confirm below, only what is shown in the preview is submitted headlessly to a Google Form that requires no sign-in and <strong>records no additional data</strong> (names, usernames, emails, and home folder paths are stripped).
        </p>

        <div className="telemetry-box" data-opt-in={includeMetrics || undefined}>
          <label className="telemetry-main-check">
            <input
              type="checkbox"
              checked={includeMetrics}
              disabled={sending}
              onChange={(e) => setInclude(e.target.checked)}
            />
            <span>
              <strong>Include system &amp; diagnostic telemetry metrics</strong> (checked by default — uncheck to opt out of all metrics, or uncheck individual items below; your choices are saved)
            </span>
          </label>
          <span className="muted telemetry-count">
            {includeMetrics
              ? `${includedCount} of ${totalMetrics} telemetry metric(s) will be sent`
              : "All optional telemetry metrics opted out (only the core crash details will be sent)"}
          </span>

          {preview && preview.metrics.length > 0 && (
            <div className="telemetry-metrics-list" role="group" aria-label="Telemetry metrics in bug report">
              {preview.metrics.map((m) => {
                const checked = !excludedSet.has(m.id);
                return (
                  <label key={m.id} className="telemetry-metric-item" data-off={!checked || !includeMetrics || undefined}>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={!includeMetrics || sending}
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

        <div className="bug-report-preview-wrap">
          <strong className="bug-report-preview-label">Exact text that will be sent:</strong>
          {error ? (
            <p className="error-text">{error}</p>
          ) : (
            <pre className="bug-report-pre">{preview ? preview.previewText : "Preparing redacted preview…"}</pre>
          )}
        </div>

        <div className="dialog-buttons">
          <button type="button" className="secondary" disabled={sending} onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="primary" disabled={sending || !preview} onClick={() => void confirmSend()}>
            {sending ? "Sending…" : "Send bug report"}
          </button>
        </div>
      </div>
    </div>
  );
}
