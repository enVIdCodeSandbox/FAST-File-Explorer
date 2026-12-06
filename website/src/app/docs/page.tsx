import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, BookOpen, FileCode2, Palette } from "lucide-react";
import { DocsShell } from "@/components/DocsShell";
import { absoluteUrl, SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Documentation — User Manual, Developer Reference & Styling Guide",
  description:
    "Complete documentation for FAST File Explorer: simple user workflows, deep Rust/Tauri/React developer internals, IPC reference, and CSS element styling guide.",
  alternates: { canonical: absoluteUrl("/docs") },
};

const SECTIONS = [
  { id: "tracks", label: "Documentation Tracks" },
  { id: "quick-facts", label: "Platform & Architecture Summary" },
  { id: "in-app", label: "Built-in Help & Config Paths" },
];

export default function DocsIndexPage() {
  return (
    <DocsShell trackTitle="Documentation Portal" sections={SECTIONS}>
      <div className="border-b border-line pb-8">
        <p className="hud-label text-accent-ink">FAST File Explorer // Knowledge Base</p>
        <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-ink-strong sm:text-5xl">
          Documentation <span className="text-accent-ink">Hub</span>
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted">
          Whether you just installed {SITE.name} and want to master tabs, split panes, and
          batch rename—or you are contributing to <code className="font-mono text-ink">fast-core</code>{" "}
          or writing a custom theme—choose the track below.
        </p>
      </div>

      <section id="tracks" className="mt-8 grid grid-cols-1 gap-4">
        <Link
          href="/docs/user"
          className="fast-card group flex flex-col justify-between p-6 sm:flex-row sm:items-center sm:p-7"
        >
          <div className="max-w-xl">
            <div className="flex items-center gap-2 text-accent-ink">
              <BookOpen className="h-4 w-4" />
              <span className="hud-label">01 • Simple User Documentation</span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold text-ink-strong">
              User Guide
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Plain-English manual for daily use: tabs &amp; tab groups, up to 8 split panes,
              Miller columns, spreadsheet selection, transfers &amp; conflict prompts, instant search,
              archive editing, F3 viewer, Smart Clear, Tasks, servers, phones, and shortcuts.
            </p>
          </div>
          <span className="mt-4 inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-invert-bg px-4 py-2.5 text-xs font-semibold text-invert-fg sm:mt-0">
            <span>Open User Guide</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        <Link
          href="/docs/developer"
          className="fast-card group flex flex-col justify-between p-6 sm:flex-row sm:items-center sm:p-7"
        >
          <div className="max-w-xl">
            <div className="flex items-center gap-2 text-accent-ink">
              <FileCode2 className="h-4 w-4" />
              <span className="hud-label">02 • Deep Engineering Reference</span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold text-ink-strong">
              Developer &amp; Architecture Documentation
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Exhaustive technical specification: 56 <code className="font-mono">fast-core</code>{" "}
              Rust modules, <code className="font-mono">WorkerPools</code> &amp; 12+6{" "}
              <code className="font-mono">Budget</code> presets, 40-byte SIMD index, adaptive transfer
              strategy &amp; EWLS ETA math, complete Tauri IPC command/event reference, pointer DnD,
              detached PTY host, Argon2id locks, CLI flags, and benchmarks.
            </p>
          </div>
          <span className="mt-4 inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-invert-bg px-4 py-2.5 text-xs font-semibold text-invert-fg sm:mt-0">
            <span>Open Developer Docs</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        <Link
          href="/docs/styling"
          className="fast-card group flex flex-col justify-between p-6 sm:flex-row sm:items-center sm:p-7"
        >
          <div className="max-w-xl">
            <div className="flex items-center gap-2 text-accent-ink">
              <Palette className="h-4 w-4" />
              <span className="hud-label">03 • Theme &amp; CSS Anatomy</span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold text-ink-strong">
              Element &amp; Styling Guide
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Every visual element, CSS custom property, <code className="font-mono">data-*</code>{" "}
              attribute hook, DOM hierarchy tree, 40 built-in theme palettes, per-area font variables,
              GPU-only animation tiers, plus an interactive live CSS generator.
            </p>
          </div>
          <span className="mt-4 inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-invert-bg px-4 py-2.5 text-xs font-semibold text-invert-fg sm:mt-0">
            <span>Open Styling Guide</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
        </Link>
      </section>

      <section id="quick-facts" className="mt-12">
        <h2 className="font-display text-2xl font-bold text-ink-strong">
          Architecture &amp; Platform Summary
        </h2>
        <div className="mt-4 overflow-x-auto border border-line">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-bg-sunken font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                <th className="px-4 py-3">Layer / Target</th>
                <th className="px-4 py-3">Technology</th>
                <th className="px-4 py-3">Responsibility</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              <tr>
                <td className="px-4 py-3 font-mono text-xs font-bold text-ink">crates/fast-core</td>
                <td className="px-4 py-3 font-mono text-xs text-muted">Pure Rust (56 modules)</td>
                <td className="px-4 py-3 text-muted">Directory listing, SIMD search index, adaptive transfer engine, caches, archives, remote SFTP/FTP/WebDAV/MTP, treemap, Smart Clear.</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono text-xs font-bold text-ink">src-tauri/</td>
                <td className="px-4 py-3 font-mono text-xs text-muted">Tauri 2 Native Shell</td>
                <td className="px-4 py-3 text-muted">IPC command handlers on spawn_blocking, WorkerPools, detached windows, system clipboard/drag-out, tray, and elevated --job helper.</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono text-xs font-bold text-ink">src/</td>
                <td className="px-4 py-3 font-mono text-xs text-muted">React 19 + TS + Zustand 5</td>
                <td className="px-4 py-3 text-muted">Virtualized file views (@tanstack/react-virtual), 8-pane split view, pointer DnD, xterm.js terminal, F3 viewer, schema-driven Settings.</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono text-xs font-bold text-ink">Targets</td>
                <td className="px-4 py-3 font-mono text-xs text-muted">Win / macOS / Linux / Mobile</td>
                <td className="px-4 py-3 text-muted">x64 &amp; ARM64 installers, Apple Silicon &amp; Intel DMGs, AppImage/DEB/RPM, Android APK, and unsigned iOS IPA.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section id="in-app" className="mt-12 border border-line bg-bg-raised p-6">
        <h2 className="font-display text-xl font-bold text-ink-strong">
          Settings &amp; Configuration Directories
        </h2>
        <p className="mt-2 text-sm text-muted">
          Every setting, imported font/CSS/image asset, session, task list, and crash log is stored locally
          under <code className="font-mono text-ink">dev.envid.fastfileexplorer</code>:
        </p>
        <ul className="mt-4 space-y-2 font-mono text-xs text-ink">
          <li>• Windows: <code>%APPDATA%\dev.envid.fastfileexplorer\</code></li>
          <li>• macOS: <code>~/Library/Application Support/dev.envid.fastfileexplorer/</code></li>
          <li>• Linux: <code>~/.config/dev.envid.fastfileexplorer/</code></li>
        </ul>
      </section>
    </DocsShell>
  );
}
