"use client";

import { useMemo, useState } from "react";
import { Check, Copy, RotateCcw, Folder, FileText, HardDrive } from "lucide-react";
import { BUILTIN_THEMES } from "@/lib/docs-data";
import { AnimatedSelect } from "./AnimatedSelect";

export function StylingPlayground() {
  const [selectedTheme, setSelectedTheme] = useState("win11-dark");
  const [bg, setBg] = useState("#202020");
  const [surface, setSurface] = useState("#2b2b2b");
  const [surfaceRaised, setSurfaceRaised] = useState("#323232");
  const [text, setText] = useState("#ffffff");
  const [textMuted, setTextMuted] = useState("#a3a3a3");
  const [accent, setAccent] = useState("#4cc2ff");
  const [iconFolder, setIconFolder] = useState("#ffb900");
  const [radius, setRadius] = useState(8);
  const [rowHeight, setRowHeight] = useState(28);
  const [sidebarWidth, setSidebarWidth] = useState(220);
  const [boldFolders, setBoldFolders] = useState(true);
  const [copied, setCopied] = useState(false);

  const applyThemePreset = (id: string) => {
    const t = BUILTIN_THEMES.find((x) => x.id === id);
    if (!t) return;
    setSelectedTheme(id);
    setBg(t.swatch[0]);
    setSurface(t.swatch[1]);
    setSurfaceRaised(t.swatch[1]);
    setText(t.swatch[2]);
    setAccent(t.swatch[3]);
    setTextMuted(t.dark ? "#9ca3af" : "#52525b");
    setIconFolder(t.dark ? "#f2c14e" : "#d99b00");
  };

  const resetDefaults = () => {
    applyThemePreset("win11-dark");
    setRadius(8);
    setRowHeight(28);
    setSidebarWidth(220);
    setBoldFolders(true);
  };

  const generatedCss = useMemo(() => {
    const radiusSmall = radius <= 1 ? radius : Math.max(1, Math.round(radius / 2));
    return `/* Paste into FAST File Explorer -> Settings -> Themes */
:root {
  --bg: ${bg};
  --surface: ${surface};
  --surface-raised: ${surfaceRaised};
  --text: ${text};
  --text-muted: ${textMuted};
  --accent: ${accent};
  --icon-folder: ${iconFolder};
  --selection: color-mix(in srgb, var(--accent) 24%, transparent);
  --selection-border: color-mix(in srgb, var(--accent) 55%, transparent);
  --radius: ${radius}px;
  --radius-small: ${radiusSmall}px;
  --row-height: ${rowHeight}px;
  --sidebar-width: ${sidebarWidth}px;
}
${
  boldFolders
    ? `\n.file-row[data-kind="folder"] .file-name {\n  font-weight: 600;\n}`
    : ""
}`;
  }, [
    bg,
    surface,
    surfaceRaised,
    text,
    textMuted,
    accent,
    iconFolder,
    radius,
    rowHeight,
    sidebarWidth,
    boldFolders,
  ]);

  const copyCss = async () => {
    try {
      await navigator.clipboard.writeText(generatedCss);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="my-6 overflow-hidden rounded-xl border border-line bg-bg-sunken/50">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-bg-raised px-4 py-3">
        <div>
          <span className="hud-label text-accent-ink">Interactive Theme &amp; Element Builder</span>
          <p className="mt-0.5 text-xs text-muted">
            Adjust live tokens, inspect how FAST elements respond, and copy valid CSS for{" "}
            <strong className="text-ink">Settings &rarr; Themes</strong>.
          </p>
        </div>
        <button
          type="button"
          onClick={resetDefaults}
          className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-bg px-3 py-1.5 font-mono text-[10px] font-semibold uppercase text-ink hover:border-accent hover:bg-accent-soft"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Reset</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-px bg-line xl:grid-cols-12">
        {/* Controls Column */}
        <div className="space-y-4 bg-bg p-5 xl:col-span-5">
          <div>
            <label htmlFor="theme-base-select" className="hud-label block text-faint">
              Load Built-in Theme Base
            </label>
            <AnimatedSelect
              id="theme-base-select"
              ariaLabel="Load Built-in Theme Base"
              value={selectedTheme}
              options={BUILTIN_THEMES.map((t) => ({
                value: t.id,
                label: `${t.name} (${t.id})`,
              }))}
              onChange={(val) => applyThemePreset(val)}
              buttonClassName="mt-1.5 w-full rounded-md border border-line-strong bg-bg-raised px-3 py-2 font-mono text-xs text-ink outline-none hover:border-accent"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "--bg", val: bg, set: setBg },
              { label: "--surface", val: surface, set: setSurface },
              { label: "--text", val: text, set: setText },
              { label: "--accent", val: accent, set: setAccent },
              { label: "--icon-folder", val: iconFolder, set: setIconFolder },
              { label: "--text-muted", val: textMuted, set: setTextMuted },
            ].map((item) => (
              <label key={item.label} className="block border border-line bg-bg-raised p-2">
                <span className="font-mono text-[10px] font-bold text-muted">{item.label}</span>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="color"
                    value={item.val.startsWith("#") ? item.val : "#4cc2ff"}
                    onChange={(e) => item.set(e.target.value)}
                    className="h-6 w-8 cursor-pointer border border-line bg-transparent p-0"
                  />
                  <input
                    type="text"
                    value={item.val}
                    onChange={(e) => item.set(e.target.value)}
                    className="w-full bg-transparent font-mono text-[11px] text-ink outline-none"
                  />
                </div>
              </label>
            ))}
          </div>

          <div className="space-y-3 border-t border-line pt-3">
            <label className="block">
              <div className="flex justify-between font-mono text-[11px]">
                <span className="text-muted">--radius</span>
                <span className="font-bold text-ink">{radius}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={20}
                value={radius}
                onChange={(e) => setRadius(Number(e.target.value))}
                className="mt-1 w-full accent-accent"
              />
            </label>

            <label className="block">
              <div className="flex justify-between font-mono text-[11px]">
                <span className="text-muted">--row-height</span>
                <span className="font-bold text-ink">{rowHeight}px</span>
              </div>
              <input
                type="range"
                min={20}
                max={42}
                value={rowHeight}
                onChange={(e) => setRowHeight(Number(e.target.value))}
                className="mt-1 w-full accent-accent"
              />
            </label>

            <label className="block">
              <div className="flex justify-between font-mono text-[11px]">
                <span className="text-muted">--sidebar-width</span>
                <span className="font-bold text-ink">{sidebarWidth}px</span>
              </div>
              <input
                type="range"
                min={150}
                max={320}
                step={10}
                value={sidebarWidth}
                onChange={(e) => setSidebarWidth(Number(e.target.value))}
                className="mt-1 w-full accent-accent"
              />
            </label>

            <label className="flex cursor-pointer items-center gap-2 pt-1 font-mono text-xs text-ink">
              <input
                type="checkbox"
                checked={boldFolders}
                onChange={(e) => setBoldFolders(e.target.checked)}
                className="accent-accent"
              />
              <span>Bold .file-row[data-kind="folder"] .file-name</span>
            </label>
          </div>
        </div>

        {/* Live Preview + Output Column */}
        <div className="flex flex-col justify-between bg-bg p-5 xl:col-span-7">
          {/* Element Preview */}
          <div>
            <span className="hud-label text-faint">Live Element Preview (.app)</span>
            <div
              className="mt-2 overflow-hidden border p-3 transition-all"
              style={{
                backgroundColor: bg,
                borderColor: "rgba(128,128,128,0.28)",
                borderRadius: `${radius}px`,
                color: text,
              }}
            >
              {/* .tab-bar + .toolbar */}
              <div className="flex items-center gap-1.5 pb-2">
                <div
                  className="px-3 py-1 font-mono text-[11px]"
                  style={{
                    backgroundColor: surface,
                    borderRadius: `${Math.max(1, Math.round(radius / 2))}px`,
                  }}
                >
                  .tab[data-active]
                </div>
                <div
                  className="px-3 py-1 font-mono text-[11px]"
                  style={{ color: textMuted }}
                >
                  .tab
                </div>
              </div>

              <div
                className="flex border overflow-hidden"
                style={{
                  backgroundColor: surface,
                  borderColor: "rgba(128,128,128,0.24)",
                  borderRadius: `${Math.max(1, Math.round(radius / 2))}px`,
                }}
              >
                {/* .sidebar */}
                <div
                  className="hidden shrink-0 border-r p-2 sm:block"
                  style={{
                    width: `${Math.min(180, Math.round(sidebarWidth * 0.65))}px`,
                    borderColor: "rgba(128,128,128,0.22)",
                  }}
                >
                  <div className="font-mono text-[9px] uppercase" style={{ color: textMuted }}>
                    .side-heading
                  </div>
                  <div
                    className="mt-1 flex items-center gap-1.5 px-2 py-1 font-mono text-[11px]"
                    style={{
                      backgroundColor: `${accent}22`,
                      borderLeft: `3px solid ${accent}`,
                      borderRadius: `${Math.max(1, Math.round(radius / 2))}px`,
                    }}
                  >
                    <HardDrive className="h-3 w-3" style={{ color: accent }} />
                    <span>.side-item</span>
                  </div>
                </div>

                {/* .file-view */}
                <div className="flex-1 p-2 space-y-1">
                  <div
                    className="flex items-center justify-between px-2 font-mono text-[11px]"
                    style={{ height: `${rowHeight}px` }}
                  >
                    <span className="flex items-center gap-2">
                      <Folder className="h-3.5 w-3.5" style={{ color: iconFolder }} />
                      <span style={{ fontWeight: boldFolders ? 600 : 400 }}>
                        Projects [data-kind="folder"]
                      </span>
                    </span>
                    <span style={{ color: textMuted }}>Folder</span>
                  </div>

                  <div
                    className="flex items-center justify-between border px-2 font-mono text-[11px]"
                    style={{
                      height: `${rowHeight}px`,
                      backgroundColor: `${accent}30`,
                      borderColor: `${accent}88`,
                      borderRadius: `${Math.max(1, Math.round(radius / 2))}px`,
                    }}
                  >
                    <span className="flex items-center gap-2">
                      <FileText className="h-3.5 w-3.5" style={{ color: accent }} />
                      <span>custom-theme.css [data-selected]</span>
                    </span>
                    <span style={{ color: textMuted }}>1.2 KB</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Generated CSS */}
          <div className="mt-5 border border-line bg-bg-raised">
            <div className="flex items-center justify-between border-b border-line bg-bg-sunken px-3 py-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-accent-ink">
                Generated Custom CSS
              </span>
              <button
                type="button"
                onClick={copyCss}
                className="inline-flex items-center gap-1.5 border border-line bg-bg px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-muted hover:bg-invert-bg hover:text-invert-fg"
              >
                {copied ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
                <span>{copied ? "Copied CSS" : "Copy CSS"}</span>
              </button>
            </div>
            <pre className="overflow-x-auto p-3.5 font-mono text-[11px] leading-relaxed text-ink">
              <code>{generatedCss}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
