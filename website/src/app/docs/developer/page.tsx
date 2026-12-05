import type { Metadata } from "next";
import { DocsShell } from "@/components/DocsShell";
import { CodeBlock } from "@/components/CodeBlock";
import { CORE_MODULES, DESKTOP_PERF_TIERS, IPC_COMMANDS } from "@/lib/docs-data";
import { absoluteUrl, SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Developer & Architecture Documentation",
  description:
    "Significantly in-depth engineering reference for FAST File Explorer: 56 fast-core Rust modules, WorkerPools, 40-byte SIMD index, adaptive transfer engine & EWLS ETA, Tauri 2 IPC commands & events, React/Zustand internals, security, CLI flags, and benchmarks.",
  alternates: { canonical: absoluteUrl("/docs/developer") },
};

const SECTIONS = [
  { id: "architecture", label: "3-Layer Engine / Shell / UI Split" },
  { id: "core-modules", label: "56 fast-core Rust Modules" },
  { id: "worker-pools", label: "WorkerPools & 12-Tier Budget" },
  { id: "indexing", label: "Two-Tier Cache & 40-Byte SIMD Index" },
  { id: "transfers", label: "Transfer Engine, Strategy & EWLS ETA" },
  { id: "ipc-reference", label: "Tauri IPC Commands & Events" },
  { id: "frontend-internals", label: "Frontend: Zustand, DnD & Virtualization" },
  { id: "remote-and-vfs", label: "Remote Protocols, MTP & Archive VFS" },
  { id: "security-terminal", label: "PTY Host, Locks, Elevation & Crash Watchdog" },
  { id: "cli-and-building", label: "CLI Flags, Benchmarks, Mobile & CI" },
];

export default function DeveloperDocsPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: `${SITE.name} Developer & Architecture Reference`,
    description: metadata.description,
    url: absoluteUrl("/docs/developer"),
    author: { "@type": "Person", name: SITE.authorName },
  };

  return (
    <DocsShell trackTitle="Developer Docs (Track B)" sections={SECTIONS}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="border-b border-line pb-8">
        <p className="hud-label text-accent-ink">Track B // Deep Engineering Reference</p>
        <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-ink-strong sm:text-5xl">
          Developer &amp; <span className="text-accent-ink">Architecture Docs</span>
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted">
          Complete technical breakdown of every subsystem across{" "}
          <code className="font-mono text-ink">crates/fast-core</code>,{" "}
          <code className="font-mono text-ink">src-tauri</code>, and{" "}
          <code className="font-mono text-ink">src/</code>—from memory layout and scheduling invariants
          to IPC contracts, EWLS transfer modeling, and headless CI verification.
        </p>
      </div>

      <div className="fast-doc-prose mt-10 space-y-16">
        {/* 01 ARCHITECTURE */}
        <section id="architecture">
          <h2 className="font-display text-2xl font-bold text-ink-strong">
            1. Three-Layer Decoupled Architecture &amp; Core Invariants
          </h2>
          <p className="mt-3">
            FAST File Explorer strictly isolates pure-Rust filesystem and algorithmic logic from the
            Tauri 2 native host and the React 19 webview UI:
          </p>
          <CodeBlock
            language="text"
            title="Layer boundary & data flow"
            code={`┌─────────────────────────────────────────────────────────────────────────┐
│ src/               React 19 + TypeScript 7 + Zustand 5 + Vite 8         │
│                    Virtualization (@tanstack/react-virtual), pointer DnD │
├──────────────────── invoke() commands ▲ ▼ Tauri events ─────────────────┤
│ src-tauri/         Tauri 2 Shell: AppState, WorkerPools, IPC handlers,  │
│                    native clipboard/drag-out, tray, detached windows    │
├─────────────────────────────────────────────────────────────────────────┤
│ crates/fast-core/  56 Pure-Rust modules: listing, 40B SIMD index, cache,│
│                    transfers, archives, remote, MTP, treemap, locks     │
│                    (ZERO dependency on Tauri, WebView, or UI)           │
└─────────────────────────────────────────────────────────────────────────┘`}
          />
          <div className="mt-4 grid grid-cols-1 gap-px border border-line bg-line md:grid-cols-2">
            <div className="bg-bg-raised p-4">
              <p className="font-mono text-xs font-bold text-ink">1. Zero Disk I/O on UI Thread</p>
              <p className="mt-1 text-xs">
                Every Tauri command touching disk or network delegates to{" "}
                <code className="font-mono">tokio::task::spawn_blocking</code> or dedicated pools.
                Long jobs stream progress via events.
              </p>
            </div>
            <div className="bg-bg-raised p-4">
              <p className="font-mono text-xs font-bold text-ink">2. Answer From Memory, Verify After</p>
              <p className="mt-1 text-xs">
                Cached folder listings and saved drive lists paint immediately at launch/navigation;
                background re-reads emit <code className="font-mono">dir-updated</code> only on diff.
              </p>
            </div>
            <div className="bg-bg-raised p-4">
              <p className="font-mono text-xs font-bold text-ink">3. Render &amp; Decode Only Viewport</p>
              <p className="mt-1 text-xs">
                Lists virtualize via <code className="font-mono">@tanstack/react-virtual</code>.
                Thumbnails and <code className="font-mono">column_values</code> wait for scroll
                settle so fast scrolling queues zero wasted I/O.
              </p>
            </div>
            <div className="bg-bg-raised p-4">
              <p className="font-mono text-xs font-bold text-ink">4. Unprivileged-First Elevation</p>
              <p className="mt-1 text-xs">
                Main process never runs elevated. Permission failures trigger{" "}
                <code className="font-mono">elevated_start</code>, spawning{" "}
                <code className="font-mono">fast-file-explorer --job &lt;file&gt;</code> via UAC /
                polkit / osascript.
              </p>
            </div>
          </div>
        </section>

        {/* 02 ALL 56 MODULES */}
        <section id="core-modules">
          <h2 className="font-display text-2xl font-bold text-ink-strong">
            2. Complete <code className="font-mono">crates/fast-core</code> Module Map (56 Modules)
          </h2>
          <p className="mt-2">
            Every capability lives in <code className="font-mono text-ink">crates/fast-core/src/</code>{" "}
            so engine behavior can be benchmarked and unit-tested independently of Tauri:
          </p>
          <div className="mt-5 space-y-6">
            {CORE_MODULES.map((group) => (
              <div key={group.group} className="border border-line">
                <div className="border-b border-line bg-bg-sunken px-4 py-2.5">
                  <span className="hud-label text-ink">{group.group}</span>
                </div>
                <div className="divide-y divide-line">
                  {group.modules.map((m) => (
                    <div
                      key={m.name}
                      className="grid grid-cols-1 gap-2 px-4 py-2.5 sm:grid-cols-12"
                    >
                      <code className="font-mono text-xs font-bold text-accent-ink sm:col-span-4">
                        {m.name}
                      </code>
                      <span className="text-xs text-muted sm:col-span-8">{m.role}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 03 WORKER POOLS & BUDGET */}
        <section id="worker-pools">
          <h2 className="font-display text-2xl font-bold text-ink-strong">
            3. Isolated <code className="font-mono">WorkerPools</code> &amp; 12-Tier{" "}
            <code className="font-mono">Budget</code>
          </h2>
          <p className="mt-3">
            Instead of sharing one global Rayon or Tokio blocking pool where heavy indexing or video
            thumbnailing can starve directory navigation, <code className="font-mono text-ink">pools.rs</code>{" "}
            partitions execution across four isolated pools:
          </p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>
              <code className="font-mono text-ink">active_io</code> — Interactive folder listings,
              details, rename/create, and user-initiated file opens.
            </li>
            <li>
              <code className="font-mono text-ink">background_io</code> — Volume indexing, predictive
              prefetching, folder-size scans, and cache persistence.
            </li>
            <li>
              <code className="font-mono text-ink">thumb_fast</code> — Center-of-viewport-first image
              decoding (<code className="font-mono">thumbThreads + 1</code> in flight, 16 ms pacing).
            </li>
            <li>
              <code className="font-mono text-ink">thumb_bg</code> — Background prewarming of video
              frames (<code className="font-mono">ffmpeg</code>/Explorer/QuickLook) and PDF pages
              (<code className="font-mono">pdftoppm</code>).
            </li>
          </ul>
          <p className="mt-3">
            <code className="font-mono text-ink">resources::compute(settings, snapshot)</code>{" "}
            re-evaluates every 30 seconds (and on battery/minimize transitions, emitting{" "}
            <code className="font-mono text-ink">budget-changed</code>). Desktop offers 12 presets
            from <strong>Barebones</strong> to <strong>God-like</strong> (plus 6 ultra-light mobile
            presets: <em>Essential, Light, Balanced, Smooth, Fast, Maximum</em>). Any individual
            setting can be pinned via <code className="font-mono text-ink">lockedKeys</code> or{" "}
            <code className="font-mono text-ink">renderingLocked</code>:
          </p>

          <div className="mt-4 overflow-x-auto border border-line">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-line bg-bg-sunken font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                  <th className="px-3 py-2.5">Preset</th>
                  <th className="px-3 py-2.5">Threads</th>
                  <th className="px-3 py-2.5">RAM Cache</th>
                  <th className="px-3 py-2.5">Thumb px</th>
                  <th className="px-3 py-2.5">Overscan</th>
                  <th className="px-3 py-2.5">CPU / RAM Cap</th>
                  <th className="px-3 py-2.5">Indexing &amp; GPU</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line font-mono">
                {DESKTOP_PERF_TIERS.map((t) => (
                  <tr key={t.id} className="hover:bg-bg-raised">
                    <td className="px-3 py-2 font-bold text-ink">{t.name}</td>
                    <td className="px-3 py-2">{t.threads}</td>
                    <td className="px-3 py-2">{t.ramCacheMb}</td>
                    <td className="px-3 py-2">{t.thumbPx}</td>
                    <td className="px-3 py-2">{t.overscan}</td>
                    <td className="px-3 py-2">
                      {t.cpuCap} / {t.memCap}
                    </td>
                    <td className="px-3 py-2 text-muted">
                      {t.indexing} • {t.gpuFlags}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 04 TWO-TIER CACHE & 40-BYTE SIMD INDEX */}
        <section id="indexing">
          <h2 className="font-display text-2xl font-bold text-ink-strong">
            4. Two-Tier Caching &amp; 40-Byte Depth-First SIMD Search Index
          </h2>
          <p className="mt-3">
            FAST File Explorer avoids SQLite overhead for hot-path file lookups by using custom
            compact binary structures in <code className="font-mono text-ink">index.rs</code> and{" "}
            <code className="font-mono text-ink">foldercache.rs</code>:
          </p>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            <li>
              <strong className="text-ink">40-Byte Depth-First Node Arena:</strong> Nodes are stored
              parent-before-child in a flat <code className="font-mono">Vec&lt;Node&gt;</code>.
              Because every subtree occupies a contiguous range of node IDs,{" "}
              <code className="font-mono">subtree_sizes</code> computes folder totals across the
              entire drive in a single linear reverse pass.
            </li>
            <li>
              <strong className="text-ink">Contiguous Lowercase Name Arena + SIMD Scan:</strong>{" "}
              All filenames sit in one packed lowercase byte buffer. Queries execute a single SIMD{" "}
              <code className="font-mono">memmem</code> pass over the arena, then binary-search
              node byte-offsets to map hits back to paths, apply{" "}
              <code className="font-mono">ext:</code>/<code className="font-mono">type:</code>/
              <code className="font-mono">size:</code> filters, and rank results.
            </li>
            <li>
              <strong className="text-ink">Benchmark Baseline (2-core VM):</strong> 100,000 files
              scanned in ~0.13 s, searched in 3–5 ms, held in ~7 MB RAM. Saved to disk so search is
              instant immediately on cold launch while background verification runs.
            </li>
            <li>
              <strong className="text-ink">Two-Tier Folder Cache:</strong> Tier-1 RAM LRU backed by
              Tier-2 bincode files under <code className="font-mono">cache/listings/</code>,{" "}
              governed by per-path opt-out exclusions (<code className="font-mono">cachepolicy.rs</code>)
              and monitored live in <strong>Settings &rarr; Storage</strong> via{" "}
              <code className="font-mono">cache_usage</code>.
            </li>
          </ul>
        </section>

        {/* 05 ADAPTIVE TRANSFER ENGINE */}
        <section id="transfers">
          <h2 className="font-display text-2xl font-bold text-ink-strong">
            5. Adaptive Transfer Engine, Strategy Selection &amp; EWLS ETA Model
          </h2>
          <p className="mt-3">
            Every copy, move, or delete follows a 7-stage pipeline:{" "}
            <code className="font-mono text-ink">
              Spec &rarr; Scan &rarr; Plan &rarr; Method &rarr; Estimate &rarr; Run &rarr; Finish
            </code>.
          </p>
          <CodeBlock
            language="rust"
            title="Transfer strategy matrix (crates/fast-core/src/transfer/strategy.rs)"
            code={`// Plan selection based on route, media type, and file-size distribution:
// 1. Same-volume move     -> instant OS rename (0 bytes copied)
// 2. Same-volume copy     -> CoW clone first (APFS clonefile, Btrfs/XFS FICLONE, ReFS)
// 3. Mostly large files   -> narrow stream count, chunked overlapped I/O (copy_file_range on Linux)
// 4. Many small files     -> wide parallel worker lane; each file = one fast-path call
// 5. Mixed job            -> dedicated small-file lane + large-file lane (large workers join small once drained)
// 6. Spinning HDD route   -> capped at <=2 small workers, 1 large stream + turn-based queue serialization
// 7. Network share route  -> up to 16 small workers, 2 large streams, 1 MB buffers`}
          />
          <h3 className="mt-6 font-display text-lg font-bold text-ink-strong">
            Early Start (<code className="font-mono">earlyStartMs = 500</code>) &amp; Conflict Gate
          </h3>
          <p className="mt-2">
            <code className="font-mono text-ink">phase1</code> streams <code className="font-mono">Found</code>{" "}
            messages (<code className="font-mono">Tops</code>, 512-item <code className="font-mono">Items</code>{" "}
            batches, <code className="font-mono">Dirs</code>, <code className="font-mono">Done</code>).
            If scanning exceeds 500 ms and at least one file is known,{" "}
            <code className="font-mono text-ink">go_early</code> begins copying immediately with{" "}
            <code className="font-mono text-ink">lazy_dirs</code> creating parent directories on
            demand while <code className="font-mono text-ink">Progress::counting = true</code>. When{" "}
            <code className="font-mono text-ink">Conflict::Ask</code> hits a duplicate,{" "}
            <code className="font-mono text-ink">Shared::resolve</code> locks the single{" "}
            <code className="font-mono text-ink">ask_gate</code> so only one dialog prompts at a
            time while non-clashing workers continue at full speed.
          </p>

          <h3 className="mt-6 font-display text-lg font-bold text-ink-strong">
            History-Learned External Method Delegation &amp; EWLS ETA
          </h3>
          <p className="mt-2">
            Stable method codes (<code className="font-mono text-ink">0</code> Built-in,{" "}
            <code className="font-mono text-ink">1</code> Robocopy,{" "}
            <code className="font-mono text-ink">2</code> rsync,{" "}
            <code className="font-mono text-ink">3</code> rclone,{" "}
            <code className="font-mono text-ink">4</code> SMB-tuned,{" "}
            <code className="font-mono text-ink">5</code> NFS-tuned) are evaluated by{" "}
            <code className="font-mono text-ink">History::choose_method</code> using route/shape
            distance (&lt; 2.2), 45-day exponential decay, at least 2 trusted samples, and a 10%
            hysteresis threshold before beating the built-in engine. Time remaining fits{" "}
            <code className="font-mono text-ink">time = a + b &times; size</code> via exponentially
            weighted least squares:
          </p>
          <CodeBlock
            language="text"
            title="EWLS remaining-time equation & confidence pipeline"
            code={`remaining = (files_left * a + bytes_left * b) / active_workers

Head start priors (EtaTracker::with_head_start):
  1. Same-route history (History::predict)         -> confidence 0.70 .. 0.90
  2. Speed probe (probe.rs: 8 MiB R/W + 24 files)  -> confidence 0.45 (runs if >=48 MiB or >=300 files & >10s est)
  3. Per-device static priors                      -> confidence < 0.30
Live takeover after >=3 samples spanning >=0.8s (5s confidence window).`}
          />
        </section>

        {/* 06 IPC COMMANDS & EVENTS */}
        <section id="ipc-reference">
          <h2 className="font-display text-2xl font-bold text-ink-strong">
            6. Complete Tauri 2 IPC Command &amp; Event Reference
          </h2>
          <p className="mt-2">
            Frontend calls in <code className="font-mono text-ink">src/api.ts</code> invoke Rust
            handlers registered in <code className="font-mono text-ink">src-tauri/src/commands.rs</code>{" "}
            with camelCase payloads:
          </p>

          <div className="mt-5 space-y-6">
            {IPC_COMMANDS.map((grp) => (
              <div key={grp.group} className="overflow-x-auto border border-line">
                <div className="border-b border-line bg-bg-sunken px-4 py-2.5">
                  <span className="hud-label text-ink">{grp.group}</span>
                </div>
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-line bg-bg-raised font-mono text-[10px] uppercase tracking-[0.08em] text-faint">
                      <th className="px-3 py-2">Rust Command</th>
                      <th className="px-3 py-2">TS Wrapper</th>
                      <th className="px-3 py-2">Arguments</th>
                      <th className="px-3 py-2">Returns</th>
                      <th className="px-3 py-2">Behavior</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {grp.rows.map((r) => (
                      <tr key={r.cmd} className="align-top">
                        <td className="px-3 py-2 font-mono font-bold text-accent-ink">{r.cmd}</td>
                        <td className="px-3 py-2 font-mono text-ink">{r.api}</td>
                        <td className="px-3 py-2 font-mono text-muted">{r.args}</td>
                        <td className="px-3 py-2 font-mono text-ink">{r.returns}</td>
                        <td className="px-3 py-2 text-muted">{r.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>

          <h3 className="mt-6 font-display text-lg font-bold text-ink-strong">
            Backend &rarr; Frontend Event Stream
          </h3>
          <p className="mt-2 font-mono text-xs leading-relaxed text-ink">
            transfer-progress • delete-progress • job-finished • dir-chunk • dir-updated • fs-changed •
            folder-size • search-hits • index-status • drives-changed • budget-changed •
            settings-changed • detached • tab-drop • tab-hover • reattach • term-out •
            analysis-partial / analysis-done / analysis-failed • smart-clear-progress •
            task-started / task-progress / task-finished • update-available / update-ready
          </p>
        </section>

        {/* 07 FRONTEND INTERNALS */}
        <section id="frontend-internals">
          <h2 className="font-display text-2xl font-bold text-ink-strong">
            7. Frontend Internals: Zustand Store, Pointer DnD &amp; Virtualization
          </h2>
          <div className="mt-3 space-y-3">
            <p>
              <strong className="text-ink">Pointer-Based Drag &amp; Drop (<code className="font-mono">src/dnd.ts</code>):</strong>{" "}
              All in-app drags use pointer events rather than HTML5 Drag and Drop so Tauri&rsquo;s
              native <code className="font-mono">onDragDropEvent</code> remains free for external OS
              drops (<code className="font-mono">src/externalDrop.ts</code>). While dragging,{" "}
              <code className="font-mono">elementsFromPoint</code> locates the nearest{" "}
              <code className="font-mono">[data-drop="folder|pinitem|pins|section|tab"]</code>{" "}
              ancestor and mutates <code className="font-mono">data-drop-over</code> /{" "}
              <code className="font-mono">data-insert</code> directly on the DOM—guaranteeing zero
              React re-renders per mouse move. Leaving the window hands off to native OS drag-out via{" "}
              <code className="font-mono">native_dnd.rs</code> (<code className="font-mono">clipboard-rs</code>{" "}
              and <code className="font-mono">drag</code> crates) with{" "}
              <code className="font-mono">noteOwnDrag</code> preventing self-drop loops.
            </p>
            <p>
              <strong className="text-ink">Spreadsheet Selection &amp; Undo Engine:</strong>{" "}
              <code className="font-mono">FileView.tsx</code> tracks{" "}
              <code className="font-mono">anchor</code> and <code className="font-mono">base</code>{" "}
              sets so <code className="font-mono">Ctrl+Click</code> followed by{" "}
              <code className="font-mono">Shift+Click</code> preserves earlier non-contiguous blocks.
              Meanwhile <code className="font-mono">store.ts</code> maintains dual{" "}
              <code className="font-mono">undo</code>/<code className="font-mono">redo</code> stacks
              of <code className="font-mono">UndoAction</code> records inverted symmetrically by{" "}
              <code className="font-mono">reverse(action, dir)</code>.
            </p>
            <p>
              <strong className="text-ink">Batch Rename Planner (<code className="font-mono">src/util/batchRename.ts</code>):</strong>{" "}
              <code className="font-mono">planRenames</code> computes conflict/validity diagnostics,
              then <code className="font-mono">orderRenames</code> topologically splits overlapping
              cycles (e.g., <code className="font-mono">1&rarr;2, 2&rarr;3</code>) into collision-free
              temporary rounds.
            </p>
          </div>
        </section>

        {/* 08 REMOTE & VFS */}
        <section id="remote-and-vfs">
          <h2 className="font-display text-2xl font-bold text-ink-strong">
            8. Virtual Locations, Remote Protocols &amp; Archive Verification
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            <li>
              <strong className="text-ink">URI Routing:</strong> Locations are strings routed across{" "}
              local OS paths, <code className="font-mono text-ink">fast://home|thispc|trash|search|analyze</code>,{" "}
              <code className="font-mono text-ink">archive://&lt;file&gt;!/&lt;inside&gt;</code>,{" "}
              <code className="font-mono text-ink">sftp://</code>,{" "}
              <code className="font-mono text-ink">ftp://</code>,{" "}
              <code className="font-mono text-ink">http(s)://</code> (WebDAV), and{" "}
              <code className="font-mono text-ink">mtp://&lt;key&gt;/&lt;storage&gt;/&lt;path&gt;</code>.
            </li>
            <li>
              <strong className="text-ink">Zip Cloaking &amp; Traversal Defense:</strong>{" "}
              <code className="font-mono text-ink">browse.rs</code> cross-checks central-directory
              headers against local file headers before extraction, refuses entries escaping the
              destination via <code className="font-mono text-ink">safe_relative</code>, and strips
              symlinks.
            </li>
            <li>
              <strong className="text-ink">Pure-Rust Remote Stack:</strong> Zero OpenSSL or C
              toolchain dependencies—uses <code className="font-mono text-ink">russh</code> +{" "}
              <code className="font-mono text-ink">russh-sftp</code>,{" "}
              <code className="font-mono text-ink">suppaftp</code>,{" "}
              <code className="font-mono text-ink">rustls</code> +{" "}
              <code className="font-mono text-ink">quick-xml</code>, and{" "}
              <code className="font-mono text-ink">mtp-rs</code>.
            </li>
          </ul>
        </section>

        {/* 09 SECURITY & TERMINAL */}
        <section id="security-terminal">
          <h2 className="font-display text-2xl font-bold text-ink-strong">
            9. Detached PTY Host, Argon2id Locks, CSP &amp; Crash Watchdog
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            <li>
              <strong className="text-ink">Terminal Host Daemon:</strong> Spawned via{" "}
              <code className="font-mono text-ink">--terminal-host</code>, keeping shells alive
              across main-window closes and exiting cleanly 20 seconds after all shells finish and
              clients disconnect.
            </li>
            <li>
              <strong className="text-ink">Argon2id Path Guard:</strong>{" "}
              <code className="font-mono text-ink">locks.rs</code> stores Argon2id hashes in{" "}
              <code className="font-mono text-ink">locks.json</code>;{" "}
              <code className="font-mono text-ink">commands::guard</code> wraps every path-reading
              and path-mutating command, returning <code className="font-mono text-ink">locked:&lt;path&gt;</code>{" "}
              until unlocked in memory.
            </li>
            <li>
              <strong className="text-ink">Content Security Policy (<code className="font-mono">tauri.conf.json</code>):</strong>{" "}
              <code className="font-mono text-ink">
                default-src &apos;self&apos;; img-src &apos;self&apos; blob: data:; style-src &apos;self&apos; &apos;unsafe-inline&apos;; connect-src ipc: http://ipc.localhost
              </code>{" "}
              guarantees custom user CSS cannot exfiltrate data or load remote assets.
            </li>
            <li>
              <strong className="text-ink">Crash Watchdog (<code className="font-mono">crashlog.rs</code>):</strong>{" "}
              Tracks a ~250-event ring buffer, intercepts panics and Windows SEH faults, and closes
              a hung webview after 15 s of silent heartbeat while writing a PII-scrubbed report.
            </li>
          </ul>
        </section>

        {/* 10 CLI FLAGS, BENCHMARKS & CI */}
        <section id="cli-and-building">
          <h2 className="font-display text-2xl font-bold text-ink-strong">
            10. CLI Flags, Microbenchmarks, Mobile Builds &amp; CI
          </h2>
          <CodeBlock
            language="bash"
            title="Development, tests & Rust engine benchmarks"
            code={`# Desktop dev & build
npm install
npm run app:dev                           # Vite HMR + Tauri Rust rebuilds
npm run app:build                         # Native NSIS/MSI/DMG/AppImage/DEB/RPM bundle

# Verification suite
cargo test --workspace                    # fast-core + src-tauri unit & integration tests
npm test                                  # Vitest suite (formatting, DnD, presets, treemap, keys)
npm run build                             # tsc --noEmit + Vite bundle

# Engine microbenchmarks (crates/fast-core/examples/)
cargo run --release -p fast-core --example bench -- ~
cargo run --release -p fast-core --example transfer_bench -- SRC_DIR DEST_DIR
cargo run --release -p fast-core --example usage_bench -- ~
cargo run --release -p fast-core --example searchbench -- ~
cargo run --release -p fast-core --example startup_probe

# Mobile & version bump
npm run bump -- patch                     # Syncs Cargo.toml, tauri.conf.json, package.json, locks
npm run android:init && npm run android:build
npm run ios:init && npm run ios:build:unsigned`}
          />
          <p className="mt-4">
            <strong className="text-ink">Internal Helper CLI Flags (<code className="font-mono">src-tauri/src/lib.rs</code>):</strong>{" "}
            <code className="font-mono">--minimized</code>,{" "}
            <code className="font-mono">--job &lt;file&gt;</code>,{" "}
            <code className="font-mono">--run-task &lt;task.json&gt; --result &lt;f&gt; --cancel &lt;f&gt;</code>,{" "}
            <code className="font-mono">--terminal-host</code>,{" "}
            <code className="font-mono">--terminal-attach</code>,{" "}
            <code className="font-mono">--restore-file-manager</code>, and{" "}
            <code className="font-mono">--admin-metrics</code>.
          </p>
        </section>
      </div>
    </DocsShell>
  );
}
