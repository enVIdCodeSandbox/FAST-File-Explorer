# FAST File Explorer

A high-performance, multi-threaded cross-platform file manager built on a pure Rust storage engine (`crates/fast-core`), a thin Tauri 2 native host (`src-tauri`), and a virtualized React + TypeScript interface (`src/`).

FAST File Explorer pairs familiar Windows, macOS, and Linux workflows with isolated I/O thread pools, persistent multi-tier caching, adaptive transfers, live telemetry, and OS-native styling across desktop and mobile targets.

---

## Key Capabilities

### Architecture, Threading & Resource Management
- **Isolated Worker Pools (`WorkerPools`)**: Separate thread pools for active interactive browsing (`active_io`), background indexing/prefetching (`background_io`), visible viewport thumbnail decoding (`thumb_fast`), and background prewarming (`thumb_bg`) so heavy background work never freezes the UI thread.
- **12-Step Performance Presets**: From **Barebones** through **God-like** (plus mobile presets on Android/iOS), dynamically scaling worker threads, RAM limits, index depth, thumbnail concurrency, and GPU compositor options (`renderBackend`, hardware acceleration, GPU rasterization, zero-copy textures, VSync, and OS process priority), with per-setting preset locks.
- **Adaptive Power & Clean Lifecycle**: Automatic battery throttling (`reduceOnBattery`), background resource dimming when minimized/unfocused, and **clean default shutdown** that stops all background workers and flushes caches immediately on close. An optional opt-in tray mode (`keepRunningInBackground`, off across all presets) lets desktop users keep warm caches running in the tray with explicit battery-drain warnings.

### Two-Tier Caching & Instant Search
- **Persistent Multi-Tier Folder Cache**: Fast RAM LRU paired with Tier 2 bincode disk storage (`cache/listings/`) supporting local drives, network shares, remote servers, and explicitly consented mobile devices (`mtp://`).
- **Parallel File Index (`IndexSet`)**: Multi-root parallel scanner (`ext:`, `type:`, `size:`, wildcards, incremental folder watch updates) powering instant search, pre-cached folder statistics/sizes (`sizecache`), and instant index-backed Disk Usage treemaps.
- **Live Per-Cell Storage Telemetry**: **Settings -> Storage** monitors active cache buckets on demand (`cache_usage_active`) and updates only the changing cells (`On disk`, `In memory`, `Items`) alongside expandable sparklines and write-rate readouts (`B/s`–`MB/s`, `items/s`).

### Browsing, Details & Media Thumbnails
- **Virtualized High-Density Views**: Details, List, and Small/Medium/Large/XL icon grid views (`@tanstack/react-virtual`) with scroll-velocity-adaptive overscan and column detail fetching.
- **Viewport-First Parallel Thumbnails**: Non-sequential center-of-viewport-first scheduler, immediate multi-core burst parallelism, bucketed disk cache (`64 | 128 | 256 | 512`), remote/device URI caching, EXIF auto-orientation, and cross-navigation blob persistence (up to 25,000 entries on high tiers).
- **Rich Multi-Selection & Live File Tracking**: Collective multi-selection metrics (cached/indexed folder totals with live refresh, size/type distribution, attribute breakdown, timeline, and largest items) alongside lightweight filesystem change listeners displaying active write throughput for growing files.
- **Tabs, Panes & Archives**: Drag-and-drop tab groups, detachable/mergeable windows, split/panes, batch rename (`F2` with template/regex & live preview), built-in viewer, full undo/redo stack, and transparent browsing inside `.zip`, `.tar`, `.tar.gz`, `.7z`, `.bz2`, `.xz`, and `.rar` archives.

### Transfers, Remote Protocols & Utilities
- **Adaptive Transfer Engine**: Pause, resume, cancel, force-stop, global/per-transfer bandwidth limits, time limits, priority queues, same-disk turn serialization, and history-learned copy method selection (built-in engine, Robocopy, rsync, rclone, SMB/NFS tuned). See [docs/TRANSFERS.md](docs/TRANSFERS.md).
- **Remote Servers & Devices**: First-class browsing and file operations over **SFTP/SSH** (with integrated `@xterm/xterm` terminal), **FTP**, and **WebDAV**, LAN HTTP file sharing links, and USB/MTP phones and cameras (with per-device explicit read consent).
- **Built-in Utilities**: Disk Usage analyzer (treemap, largest files, snapshots, and live drive I/O activity), Smart Clear cleanup tool, Automated Tasks scheduler, Passcode Folder/Drive Locks & Delete Guard, Live App & System Metrics window (with optional elevated kernel/SMART telemetry), Activity & Crash Logs, and in-app GitHub Releases updater.

### OS-Grouped Styles, Themes & Searchable Settings
- **OS-Grouped Interface Presets**: Choose complete layouts, chrome frames, density, icon styles, and platform shortcuts grouped by operating system:
  - **Windows**: Windows 11, Windows 10 (Classic Ribbon + Quick Access), Windows XP (Luna), Windows 95 Classic (3D bevels)
  - **macOS**: macOS Liquid Glass, macOS (Finder), Classic Mac OS (Platinum)
  - **Linux**: GNOME Files (Adwaita), KDE Plasma (Dolphin / Breeze), XFCE (Thunar)
  - **Mobile**: Google (Files), Samsung (My Files), Apple (Files)
- **Customizability**: 40+ audited themes with contrast verification, per-area font selection, custom CSS (`docs/THEMING.md`), downloadable/importable icon packs, configurable keybindings, and cross-referenced, deduplicated Settings search.

---

## Project Layout

```text
crates/fast-core   Pure-Rust filesystem, indexing, transfer, cache, archive, usage, and preview engine (no Tauri/UI dependency)
src-tauri          Tauri 2 desktop/mobile backend exposing commands, events, worker pools, tray, and OS integrations
src                React 19 + TypeScript + Vite frontend
docs               Architecture, user guide, developer guide, IPC, transfers, theming, mobile, and release documentation
scripts            Build, version management (bump-version.mjs), mobile setup, and iOS packaging scripts
```

All docs are also viewable in-app under **Settings -> Documentation**. For deep dives, see:
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Engine/shell split, worker pools, and state design
- [docs/USER-GUIDE.md](docs/USER-GUIDE.md) — End-user manual and shortcuts
- [docs/DEVELOPER-GUIDE.md](docs/DEVELOPER-GUIDE.md) — Local development, testing, and debugging
- [docs/INTERFACE.md](docs/INTERFACE.md) — Chromes, presets, layout docking, and UI conventions
- [docs/TRANSFERS.md](docs/TRANSFERS.md) — Transfer engine, throttling, and strategy learning
- [docs/THEMING.md](docs/THEMING.md) — CSS tokens, theme audit rules, and custom CSS
- [docs/IPC.md](docs/IPC.md) — Tauri command and event contracts
- [docs/MOBILE.md](docs/MOBILE.md) — Android `.apk` and unsigned iOS `.ipa` builds and desktop phone-layout preview
- [docs/RELEASING.md](docs/RELEASING.md) & [docs/ROADMAP.md](docs/ROADMAP.md)

---

## Development & Verification

Prerequisites: [Rust](https://rustup.rs), Node.js 20+, and the [Tauri system prerequisites](https://tauri.app/start/prerequisites/) for your OS (WebView2 on Windows, Xcode Command Line Tools on macOS, WebKitGTK on Linux).

```sh
npm install
npm run app:dev          # Run desktop app with Vite hot reload
npm run app:build        # Build native installers for the current OS
```

### Tests, Typechecks & Benchmarks

```sh
npm run build            # TypeScript check (tsc --noEmit) + Vite production bundle
npm test                 # Frontend unit test suite (Vitest)
cargo test --workspace   # Rust engine (fast-core) + host (fast-file-explorer) unit tests
cargo check --workspace --all-targets
```

Engine microbenchmarks under `crates/fast-core/examples/`:

```sh
cargo run --release -p fast-core --example bench -- ~
cargo run --release -p fast-core --example transfer_bench -- SRC_DIR DEST_DIR
cargo run --release -p fast-core --example usage_bench -- ~
cargo run --release -p fast-core --example searchbench -- ~
cargo run --release -p fast-core --example startup_probe
```

### Mobile Builds

```sh
npm run android:init && npm run android:build
npm run ios:init && npm run ios:build:unsigned
```

---

## License

GPL-3.0-or-later (see [Cargo.toml](Cargo.toml)).
