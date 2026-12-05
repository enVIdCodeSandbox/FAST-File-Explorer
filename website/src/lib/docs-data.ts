export interface PerfTierRow {
  id: string;
  name: string;
  threads: string;
  ramCacheMb: string;
  thumbPx: string;
  overscan: number;
  cpuCap: string;
  memCap: string;
  indexing: string;
  gpuFlags: string;
  recommendedFor: string;
}

export const DESKTOP_PERF_TIERS: PerfTierRow[] = [
  { id: "barebones", name: "Barebones", threads: "1", ramCacheMb: "8 MB", thumbPx: "Off (48px)", overscan: 2, cpuCap: "5%", memCap: "1%", indexing: "Off", gpuFlags: "Software, No HW Accel", recommendedFor: "Pi Zero, <=2 GB RAM, thin clients" },
  { id: "feather", name: "Feather", threads: "1", ramCacheMb: "16 MB", thumbPx: "Off (48px)", overscan: 3, cpuCap: "10%", memCap: "2%", indexing: "Off", gpuFlags: "HW Accel, No GPU Raster", recommendedFor: "Netbooks, Pi 3, 2-3 GB RAM" },
  { id: "reduced", name: "Reduced", threads: "2", ramCacheMb: "48 MB", thumbPx: "64px", overscan: 4, cpuCap: "20%", memCap: "4%", indexing: "Off", gpuFlags: "GPU Raster, VSync", recommendedFor: "Quiet 3-4 GB dual-core PCs" },
  { id: "acceptable", name: "Acceptable", threads: "2", ramCacheMb: "128 MB", thumbPx: "64px", overscan: 6, cpuCap: "35%", memCap: "8%", indexing: "Home folder", gpuFlags: "GPU Raster, VSync", recommendedFor: "4 GB basic laptops / mini PCs" },
  { id: "average", name: "Average", threads: "4", ramCacheMb: "256 MB", thumbPx: "96px", overscan: 8, cpuCap: "50%", memCap: "10%", indexing: "Home + Prefetch", gpuFlags: "GPU Raster + Zero-Copy", recommendedFor: "Office laptops, 4-8 GB RAM" },
  { id: "satisfactory", name: "Satisfactory", threads: "4", ramCacheMb: "384 MB", thumbPx: "96px", overscan: 10, cpuCap: "50%", memCap: "12%", indexing: "Home + Prefetch", gpuFlags: "GPU Raster + Zero-Copy", recommendedFor: "Mainstream 8 GB ultrabooks" },
  { id: "decent", name: "Decent", threads: "6", ramCacheMb: "512 MB", thumbPx: "128px", overscan: 12, cpuCap: "60%", memCap: "15%", indexing: "All local drives", gpuFlags: "GPU Raster + Zero-Copy", recommendedFor: "6-core systems, multi-drive PCs" },
  { id: "performance", name: "Performance", threads: "8", ramCacheMb: "1024 MB", thumbPx: "128px", overscan: 16, cpuCap: "70%", memCap: "20%", indexing: "All drives + Prewarm", gpuFlags: "Zero-Copy + Auto Prio", recommendedFor: "16 GB 8-core desktops/laptops" },
  { id: "power", name: "Power", threads: "12", ramCacheMb: "2048 MB", thumbPx: "160px", overscan: 20, cpuCap: "80%", memCap: "25%", indexing: "All + Gallery Prewarm", gpuFlags: "High Prio + Sharp Thumbs", recommendedFor: "16-32 GB 12-thread workstations" },
  { id: "excelling", name: "Excelling", threads: "16", ramCacheMb: "3072 MB", thumbPx: "192px", overscan: 30, cpuCap: "85%", memCap: "30%", indexing: "Aggressive", gpuFlags: "High Prio + 15ms Poll", recommendedFor: "32 GB Ryzen 9 / Core i9 rigs" },
  { id: "exceptional", name: "Exceptional", threads: "24", ramCacheMb: "4096 MB", thumbPx: "224px", overscan: 48, cpuCap: "90%", memCap: "40%", indexing: "Full-folder pre-decode", gpuFlags: "VSync Off + Uncapped Image", recommendedFor: "48+ GB 24-thread workstations" },
  { id: "godlike", name: "God-like", threads: "All cores (0)", ramCacheMb: "Uncapped (0)", thumbPx: "256px", overscan: 80, cpuCap: "Uncapped", memCap: "Uncapped", indexing: "Max Speed + 0ms Delay", gpuFlags: "VSync Off + High OS Prio", recommendedFor: "64+ GB servers & render nodes" },
];

export const CORE_MODULES: { group: string; modules: { name: string; role: string }[] }[] = [
  {
    group: "Filesystem, Browsing & Indexing",
    modules: [
      { name: "entry.rs", role: "Directory listing (parallel stat metadata for large folders), create, rename, and delete." },
      { name: "foldercache.rs", role: "Two-tier listing cache: fast RAM LRU backed by Tier-2 bincode files in cache/listings/." },
      { name: "index.rs", role: "Compact 40-byte depth-first node arena + contiguous lowercase name buffer for SIMD memmem search." },
      { name: "indexset.rs", role: "Multi-root parallel scanner managing per-volume indexes and incremental watch updates." },
      { name: "search.rs", role: "Query parser (ext:, type:, size:, wildcards), SIMD substring pass, filtering, and ranking." },
      { name: "sizecache.rs", role: "Persistent folder size & item-count cache feeding Details pane and folder columns." },
      { name: "watch.rs", role: "Non-recursive open-folder watcher using notify (200ms quiet merge, 2s max, 48-folder cap)." },
      { name: "predict.rs", role: "Markov-style transition model learning which folders you open next for predictive prefetching." },
      { name: "fill.rs", role: "Fast folder-fill inspector (empty / onlyFolders / files) up to 96 folders per batch." },
    ],
  },
  {
    group: "Adaptive Transfer Engine",
    modules: [
      { name: "transfer/engine.rs", role: "Multi-lane worker engine: earlyStartMs streaming, lazy_dirs, Linux copy_file_range, conflict ask gate." },
      { name: "transfer/strategy.rs", role: "Chooses rename, CoW clone (APFS/Btrfs/XFS/ReFS), small/large lanes, HDD 2+1 cap, or net 16+2." },
      { name: "transfer/method.rs", role: "NetMap mount detection + Robocopy (/COMPRESS), rsync (--out-format), and rclone JSON stderr parser." },
      { name: "transfer/eta.rs", role: "EWLS regression (time = a + b * size) with confidence staging (Rough -> Getting accurate -> Settled)." },
      { name: "transfer/probe.rs", role: "Bounded 1.5s drive probe (8 MiB read/write + 24 tiny files) in .fast-probe-* when history is absent." },
      { name: "transfer/throttle.rs", role: "Per-job and global token-bucket bandwidth pacing (KB/s) + time-limit pause/stop enforcement." },
      { name: "transfer/careful.rs", role: "Safe atomic write-to-temp & verify primitives for sensitive operations." },
      { name: "history.rs", role: "Persisted transfer telemetry (45-day half-life, 2.2 route distance, 10% switch margin, stable codes 0..5)." },
    ],
  },
  {
    group: "Archives, Preview & File Tools",
    modules: [
      { name: "archive.rs", role: "Pure-Rust ZIP creation and ZIP/TAR/TAR.GZ extraction with safe_relative traversal & symlink guards." },
      { name: "browse.rs", role: "Virtual archive://file!/inside browsing, central-directory vs local-header zip-cloaking check, 7z/bsdtar bridge." },
      { name: "edit.rs", role: "In-place archive mutation (add, move, rename, delete, mkdir) via atomic temp rewrite and swap." },
      { name: "thumbs.rs", role: "Bucketed disk thumbnail cache (64/128/256/512), EXIF orientation, Explorer/QuickLook/ffmpeg/pdftoppm." },
      { name: "sniff.rs", role: "Magic-byte content sniffer disambiguating .ts, .mod, .key, .pub, .db and detecting text/encoding." },
      { name: "columns.rs / columns_extra.rs", role: "140+ lazy metadata extractors: permissions, SHA-256/MD5/CRC32, Office/PDF, PE/ELF/Mach-O, EXIF, audio tags." },
      { name: "filetools.rs", role: "Side-by-side diff, folder/archive sync, SHA-256 duplicates, split/combine (.crc), UUE/XXE/MIME, image convert, grep." },
    ],
  },
  {
    group: "Remote Protocols, Devices & Sharing",
    modules: [
      { name: "remote/mod.rs", role: "Unified Session trait + protocol-independent tree helpers (download_tree_as, upload_tree_as, measure_tree)." },
      { name: "remote/sftp.rs", role: "Pure-Rust SSH/SFTP via russh + russh-sftp on dedicated single-thread tokio runtime with TOFU known_hosts." },
      { name: "remote/ftp.rs", role: "suppaftp MLSD/LIST client with .fastpart partial-download resume." },
      { name: "remote/webdav.rs / http.rs", role: "Custom HTTP/1.1 + rustls + quick-xml WebDAV client supporting PROPFIND, MKCOL, MOVE, DELETE." },
      { name: "remote/mtp.rs & devices.rs", role: "Direct mtp://<key>/<storage>/<path> phone/camera sessions via mtp-rs + Windows/macOS/GVFS discovery." },
      { name: "remote/proxy.rs", role: "SOCKS4, SOCKS5 (with auth), and HTTP CONNECT proxy routing for FTP and SFTP." },
      { name: "share.rs", role: "128-bit getrandom token LAN HTTP file server (max 8 conns) + cloudflared HTTPS quick tunnel wrapper." },
    ],
  },
  {
    group: "Terminal, Tasks, Security & Telemetry",
    modules: [
      { name: "terminal/", role: "Detached background PTY host (host.rs, attach.rs, popout.rs, proto.rs) surviving main window exit." },
      { name: "tasks.rs", role: "Cron, interval, startup, folder-quiet, and drive-arrival job runner with missed-run catchup & stats." },
      { name: "locks.rs & access.rs", role: "Argon2id passcode folder/drive privacy locks + pre-flight permission checker for UAC/polkit/osascript." },
      { name: "treemap.rs & usage.rs", role: "WinDirStat nested layout tree + snapshot persistence + live drive I/O throughput." },
      { name: "smartclear.rs", role: "11-category cleanup scanner (temp, caches, trash, old build folders, SHA-256 dupes) with safety exclusions." },
      { name: "pools.rs & resources.rs", role: "Isolated WorkerPools (active_io, background_io, thumb_fast, thumb_bg) + 30s Budget evaluator." },
      { name: "crashlog.rs & activity.rs", role: "250-event ring buffer, panic/SEH hooks, 15s UI freeze watchdog, and PII-scrubbed crash reports." },
      { name: "sysreport.rs & telemetry.rs", role: "Off-thread hardware/SMART collector (CIM, /sys, diskutil, smartctl) and live per-cell cache metrics." },
    ],
  },
];

export const IPC_COMMANDS: { group: string; rows: { cmd: string; api: string; args: string; returns: string; notes: string }[] }[] = [
  {
    group: "Browsing, Search & Metadata",
    rows: [
      { cmd: "list_dir", api: "listDir", args: "path: String, ticket?: u64", returns: "Listing", notes: "Returns cached listing immediately, streams dir-chunk events, verifies in background (dir-updated)." },
      { cmd: "record_visit", api: "recordVisit", args: "from: Option<String>, to: String", returns: "Vec<String>", notes: "Records navigation transition and warms predicted next folders." },
      { cmd: "search", api: "search", args: "query: String, scope?: String, id: u64", returns: "SearchResponse", notes: "Immediate SIMD index hits + streaming search-hits events for unindexed/live roots." },
      { cmd: "column_values", api: "columnValues", args: "dir: String, names: Vec<String>, keys: Vec<String>", returns: "Vec<ColumnRow>", notes: "Lazy viewport-only extraction for 140+ disk/content/media/checksum columns." },
      { cmd: "folder_sizes_start", api: "folderSizesStart", args: "dir: String, names: Vec<String>, refresh: bool", returns: "()", notes: "Background subfolder sizing emitting folder-size events; cancels on navigation." },
      { cmd: "thumbnail", api: "thumbnail", args: "path: String, size: u32", returns: "tauri::ipc::Response", notes: "Decoded binary image bytes; supports local, archive, remote, and mtp:// previews." },
      { cmd: "watch_dirs", api: "watchDirs", args: "dirs: Vec<String>", returns: "()", notes: "Non-recursive watch set per window; emits fs-changed after 200ms quiet period." },
    ],
  },
  {
    group: "Transfers, Deletes & Elevation",
    rows: [
      { cmd: "transfer_start", api: "transferStart", args: "spec: TransferSpec", returns: "u64", notes: "Starts copy/move job with strategy learning; emits transfer-progress & job-finished." },
      { cmd: "transfer_adjust", api: "transferAdjust", args: "id: u64, what: String, value?, stop?", returns: "()", notes: "Live updates speed (KB/s), priority, time limit, startNow, or skipFolder." },
      { cmd: "transfer_resolve", api: "transferResolve", args: "id: u64, answer: String, all: bool", returns: "()", notes: "Resolves conflict gate (skip | replace | keepBoth) with optional sticky 'all'." },
      { cmd: "transfer_force_stop", api: "transferForceStop", args: "id: u64", returns: "()", notes: "Abandons hung OS/SMB calls immediately, kills external tool, frees queue slot." },
      { cmd: "delete_start", api: "deleteStart", args: "paths: Vec<String>, permanent: bool", returns: "u64", notes: "Background trash or permanent delete emitting delete-progress." },
      { cmd: "check_access / elevated_start", api: "checkAccess / elevatedStart", args: "job: Job", returns: "AccessCheck / u64", notes: "Pre-flights permissions; launches self with --job <file> via UAC/polkit/osascript." },
    ],
  },
  {
    group: "Archives, Remote & MTP",
    rows: [
      { cmd: "archive_start", api: "archiveStart", args: "action: 'compress'|'extract', paths, here", returns: "u64", notes: "Pure-Rust zip/tar/7z or external 7-Zip/bsdtar unpack with zip-cloaking checks." },
      { cmd: "archive_paste_start / delete / rename", api: "archivePasteStart ...", args: "archive target + entries", returns: "u64 | ()", notes: "Modifies zip/tar/tar.gz/7z via atomic temp archive rewrite and swap." },
      { cmd: "remote_connect / disconnect", api: "remoteConnect / remoteDisconnect", args: "server: Server, path?", returns: "String / ()", notes: "Connects SFTP/FTP/WebDAV; handles untrusted-host:<fp> / changed-host:<fp>." },
      { cmd: "remote_copy_start / remove_start", api: "remoteCopyStart / remoteRemoveStart", args: "sources, dest, mv, open", returns: "u64", notes: "Streams uploads, downloads, and server-to-server transfers via pooled connections." },
      { cmd: "share_start / share_stop", api: "shareStart / shareStop", args: "path, minutes, max_downloads, lan, internet", returns: "ShareInfo", notes: "128-bit token LAN HTTP server + optional cloudflared quick tunnel." },
    ],
  },
  {
    group: "Terminal, Tasks, Locks & Diagnostics",
    rows: [
      { cmd: "term_spawn / attach / input / popout", api: "termSpawn ...", args: "cwd, cols, rows, sid, data", returns: "String / ()", notes: "Controls detached PTY host; preserves shells across app restarts." },
      { cmd: "tasks_list / save / run / preview", api: "tasksList / tasksSave ...", args: "task: TaskDef", returns: "TaskState / Preview", notes: "Cron, interval, startup, watch, and drive-connect job automation." },
      { cmd: "lock_add / unlock / remove / relock", api: "lockAdd / lockUnlock ...", args: "path, passcode, main_password?", returns: "LocksState / bool", notes: "Argon2id passcode guard enforced in commands::guard across all path commands." },
      { cmd: "smart_clear_scan / analyze_start", api: "smartClearScan / analyzeStart", args: "drive / path", returns: "Report / ()", notes: "11-category cleanup report & WinDirStat treemap analyzer with live drive I/O." },
      { cmd: "system_report / cache_usage / compact_memory", api: "systemReport / cacheUsage / compactMemory", args: "refresh?", returns: "FullReport / Vec / (u64, u64)", notes: "Hardware/SMART telemetry, live per-cell cache stats, and glibc malloc_trim." },
    ],
  },
];

export const BUILTIN_THEMES: { id: string; name: string; dark: boolean; swatch: [string, string, string, string] }[] = [
  { id: "dark", name: "Glass Dark", dark: true, swatch: ["#1c1c1c", "#272727", "#f2f2f2", "#4cc2ff"] },
  { id: "light", name: "Glass Light", dark: false, swatch: ["#eef1f5", "#ffffff", "#1b1b1b", "#0067c0"] },
  { id: "midnight", name: "Midnight", dark: true, swatch: ["#0b1220", "#111a2e", "#e6edf7", "#5aa9ff"] },
  { id: "graphite", name: "Graphite", dark: true, swatch: ["#121212", "#1b1b1b", "#e8e8e8", "#b8b8b8"] },
  { id: "nord", name: "Nord", dark: true, swatch: ["#2e3440", "#3b4252", "#eceff4", "#88c0d0"] },
  { id: "dracula", name: "Dracula", dark: true, swatch: ["#21222c", "#282a36", "#f8f8f2", "#bd93f9"] },
  { id: "solarized-dark", name: "Solarized Dark", dark: true, swatch: ["#002b36", "#073642", "#eee8d5", "#2aa198"] },
  { id: "solarized-light", name: "Solarized Light", dark: false, swatch: ["#eee8d5", "#fdf6e3", "#073642", "#1d78bd"] },
  { id: "forest", name: "Forest", dark: true, swatch: ["#10190f", "#182518", "#e3efe0", "#6fcf7a"] },
  { id: "sepia", name: "Sepia", dark: false, swatch: ["#e9dfcc", "#f6efe0", "#3b2f1e", "#a8631a"] },
  { id: "rose", name: "Rose", dark: false, swatch: ["#f6e8ee", "#fff7fa", "#3a1d2a", "#d6334c"] },
  { id: "win11-dark", name: "Windows 11 Dark", dark: true, swatch: ["#202020", "#2b2b2b", "#ffffff", "#4cc2ff"] },
  { id: "win11-light", name: "Windows 11 Light", dark: false, swatch: ["#f3f3f3", "#fbfbfb", "#1a1a1a", "#005fb8"] },
  { id: "win10-dark", name: "Windows 10 Dark", dark: true, swatch: ["#191919", "#202020", "#ffffff", "#0074d1"] },
  { id: "win10-light", name: "Windows 10 Light", dark: false, swatch: ["#f0f0f0", "#ffffff", "#000000", "#0074d1"] },
  { id: "win10-slate", name: "Windows 10 Slate", dark: true, swatch: ["#141a21", "#1b232c", "#eef3f8", "#2899f5"] },
  { id: "winxp-light", name: "Windows XP Light", dark: false, swatch: ["#ece9d8", "#ffffff", "#111111", "#0054e3"] },
  { id: "winxp-dark", name: "Windows XP Slate Dark", dark: true, swatch: ["#1e2636", "#252f42", "#f3f6fc", "#4c9dff"] },
  { id: "win95-light", name: "Windows 95 Classic", dark: false, swatch: ["#c0c0c0", "#ffffff", "#000000", "#000080"] },
  { id: "win95-dark", name: "Windows 95 Dark", dark: true, swatch: ["#262626", "#1e1e1e", "#f5f5f5", "#5cb8ff"] },
  { id: "mac-glass-dark", name: "macOS Liquid Glass Dark", dark: true, swatch: ["#141820", "#1c222e", "#f5f7fb", "#52a8ff"] },
  { id: "mac-glass-light", name: "macOS Liquid Glass Light", dark: false, swatch: ["#e8eef6", "#f8fbff", "#101620", "#0066d6"] },
  { id: "mac-dark", name: "macOS Dark", dark: true, swatch: ["#1e1e1e", "#2a2a2c", "#f5f5f7", "#0071e3"] },
  { id: "mac-light", name: "macOS Light", dark: false, swatch: ["#ececec", "#ffffff", "#1d1d1f", "#0066d6"] },
  { id: "mac-classic-light", name: "Classic Mac OS", dark: false, swatch: ["#dddddd", "#ffffff", "#000000", "#3355aa"] },
  { id: "mac-classic-dark", name: "Classic Mac OS Dark", dark: true, swatch: ["#242428", "#1c1c20", "#f4f4f6", "#7ea6ff"] },
  { id: "adwaita-dark", name: "GNOME Dark", dark: true, swatch: ["#1e1e1e", "#2e2e32", "#ffffff", "#78aeed"] },
  { id: "adwaita-light", name: "GNOME Light", dark: false, swatch: ["#fafafb", "#ffffff", "#2e3436", "#1c71d8"] },
  { id: "breeze-dark", name: "KDE Breeze Dark", dark: true, swatch: ["#232629", "#1b1e20", "#eff0f1", "#3daee9"] },
  { id: "breeze-light", name: "KDE Breeze Light", dark: false, swatch: ["#eff0f1", "#fcfcfc", "#232629", "#166fa3"] },
  { id: "xfce-dark", name: "XFCE Dark", dark: true, swatch: ["#24272b", "#2d3136", "#f1f3f5", "#69a7f5"] },
  { id: "xfce-light", name: "XFCE Light", dark: false, swatch: ["#e8e8e8", "#ffffff", "#1c1e21", "#2d6ec2"] },
  { id: "material-dark", name: "Google Dark", dark: true, swatch: ["#131314", "#1e1f20", "#e3e3e3", "#a8c7fa"] },
  { id: "material-light", name: "Google Light", dark: false, swatch: ["#ffffff", "#f0f4f9", "#1f1f1f", "#0b57d0"] },
  { id: "oneui-dark", name: "Samsung Dark", dark: true, swatch: ["#000000", "#171717", "#fafafa", "#1f6fe0"] },
  { id: "oneui-light", name: "Samsung Light", dark: false, swatch: ["#f2f2f2", "#fcfcfc", "#252525", "#0068d9"] },
  { id: "ios-dark", name: "iOS Dark", dark: true, swatch: ["#000000", "#1c1c1e", "#ffffff", "#0071e3"] },
  { id: "ios-light", name: "iOS Light", dark: false, swatch: ["#f2f2f7", "#ffffff", "#000000", "#0066d6"] },
  { id: "contrast-dark", name: "High Contrast Dark", dark: true, swatch: ["#000000", "#000000", "#ffffff", "#ffff00"] },
  { id: "contrast-light", name: "High Contrast Light", dark: false, swatch: ["#ffffff", "#ffffff", "#000000", "#0000cc"] },
];

export const CSS_VARIABLES: { category: string; vars: { name: string; defaultVal: string; purpose: string }[] }[] = [
  {
    category: "Surface & Background Colors",
    vars: [
      { name: "--bg", defaultVal: "#1c1c1c / #eef1f5", purpose: "Window backdrop, tab strip, address bar and search inputs." },
      { name: "--surface", defaultVal: "#272727 / #ffffff", purpose: "Toolbar, active tab, workspace content area." },
      { name: "--surface-raised", defaultVal: "#2d2d2d / #ffffff", purpose: "Context menus, dialogs, cards, popouts." },
      { name: "--surface-hover", defaultVal: "rgba(..., 0.06)", purpose: "Row, tile, sidebar item, and button hover state." },
      { name: "--surface-active", defaultVal: "rgba(..., 0.10)", purpose: "Pressed controls, active sidebar item, segmented buttons." },
      { name: "--border", defaultVal: "rgba(..., 0.08)", purpose: "Hairline dividers between panes, headers, and cards." },
      { name: "--border-strong", defaultVal: "rgba(..., 0.16)", purpose: "Outlines on menus, dialogs, inputs, and buttons." },
      { name: "--shadow", defaultVal: "0 8px 28px rgba(0,0,0,0.45)", purpose: "Drop shadow beneath menus, dialogs, and detached ghosts." },
    ],
  },
  {
    category: "Typography, Accent & Semantic Colors",
    vars: [
      { name: "--text", defaultVal: "#f2f2f2 / #1b1b1b", purpose: "Primary foreground text across lists, panes, and menus." },
      { name: "--text-muted", defaultVal: "#a3a3a3 / #616161", purpose: "Secondary labels, file metadata, shortcut hints, headings." },
      { name: "--accent", defaultVal: "#4cc2ff / #0067c0", purpose: "Focus rings, progress bars, switches, active sidebar bar, filtered headers." },
      { name: "--accent-text", defaultVal: "#00131f / #ffffff", purpose: "Text color rendered on top of solid --accent buttons." },
      { name: "--selection", defaultVal: "color-mix(--accent 24%, transparent)", purpose: "Selected file rows and grid tiles background." },
      { name: "--selection-border", defaultVal: "color-mix(--accent 55%, transparent)", purpose: "Outline border of selected rows and tiles." },
      { name: "--danger", defaultVal: "#ff6b6b / #c42b1c", purpose: "Destructive actions, errors, and >90% full drive meters." },
      { name: "--warning", defaultVal: "#ffb347", purpose: "Warnings, paused transfers, and offline/caution badges." },
    ],
  },
  {
    category: "Icons, Treemap & Rubber-Band Selection",
    vars: [
      { name: "--icon-folder", defaultVal: "#f2c14e / #e6a700", purpose: "Base fill color of folder glyphs (respects data-folder)." },
      { name: "--icon-file", defaultVal: "#9aa0a6 / #6b7280", purpose: "Stroke/outline color for generic file icons." },
      { name: "--icon-page", defaultVal: "#33363b / #f4f5f7", purpose: "Inner document page fill for file icons." },
      { name: "--treemap-text", defaultVal: "#ffffff", purpose: "Labels rendered inside Disk Usage treemap frames." },
      { name: "--band-fill", defaultVal: "color-mix(--accent 18%, transparent)", purpose: "Fill of the marquee/rubber-band selection rectangle." },
      { name: "--band-border / --band-border-width", defaultVal: "var(--accent) / 1px", purpose: "Border color, thickness, and dash style of selection box." },
      { name: "--window-image", defaultVal: "url(...)", purpose: "Custom imported background image applied when data-bg=\"image\"." },
    ],
  },
  {
    category: "Geometry, Sizing & Per-Area Fonts",
    vars: [
      { name: "--font / --font-mono", defaultVal: "Segoe UI Variable / Cascadia Mono", purpose: "Global interface font stack and monospace paths/code stack." },
      { name: "--font-files / --font-sidebar / --font-toolbar", defaultVal: "inherit from --font", purpose: "Independent font stacks for file list, nav pane, and chrome bars." },
      { name: "--font-size / --font-size-small", defaultVal: "13px / 12px", purpose: "Base and secondary text sizes (14px in comfortable density)." },
      { name: "--radius / --radius-small", defaultVal: "8px / 4px", purpose: "Corner roundness of dialogs/cards and rows/buttons/inputs." },
      { name: "--row-height", defaultVal: "26px (34px comfortable)", purpose: "Height of rows in Details, List, and simple lists." },
      { name: "--sidebar-width / --details-width", defaultVal: "220px / 300px", purpose: "Default widths of Navigation and Details panes." },
      { name: "--tab-width / --tab-min-width / --tab-height", defaultVal: "190px / 72px / 34px", purpose: "Tab sizing constraints before horizontal strip scrolling." },
      { name: "--ui-icon-size / --top-bar-scale / --left-bar-scale", defaultVal: "16px / 1 / 1", purpose: "Toolbar glyph size and proportional bar scaling." },
      { name: "--anim-fast / --anim-mid / --anim-slow", defaultVal: "90ms / 140ms / 180ms", purpose: "Motion durations driven by data-anim-tier." },
      { name: "--anim-ease / --anim-spring", defaultVal: "cubic-bezier(...)", purpose: "Easing curves for transitions and popout animations." },
    ],
  },
];

export const DATA_HOOKS: { selector: string; values: string; description: string }[] = [
  { selector: ":root[data-theme]", values: "40 theme IDs (dark, nord, win11-dark, mac-glass-light...)", description: "Active color palette block from tokens.css." },
  { selector: ":root[data-chrome]", values: "windows | windows10 | winxp | win95 | mac-glass | macos | mac-classic | linux | kde | xfce | google | samsung | apple", description: "Controls window frame, titlebar, bevels, and layout geometry." },
  { selector: ":root[data-density]", values: "compact | comfortable", description: "Switches row heights (26px vs 34px) and base font sizing." },
  { selector: ":root[data-menu]", values: "rounded | glass | outlined | floating | flat", description: "Surface treatment for context menus, popouts, and dropdowns." },
  { selector: ":root[data-icons]", values: "fluent | outline | thin | bold", description: "Toolbar and action glyph style pack." },
  { selector: ":root[data-folder]", values: "classic | blue | mono | accent", description: "Folder icon coloring strategy." },
  { selector: ":root[data-bg]", values: "solid | mica | acrylic | image", description: "Window backdrop surface treatment." },
  { selector: ":root[data-motion] / [data-anim-tier]", values: "on | off  //  rough | balanced | smooth | expressive", description: "Master animation switch and performance-scaled timing tier." },
  { selector: ":root[data-background]", values: "present when unfocused", description: "Automatically pauses all CSS animations when window loses focus." },
  { selector: ":root[data-zebra] / [data-gridlines]", values: "boolean attributes", description: "Enables alternating row striping and subtle cell gridlines." },
  { selector: ".app[data-os]", values: "windows | macos | linux", description: "Host OS identifier on the root .app container." },
  { selector: ".file-row[data-kind] / .file-tile[data-kind]", values: "folder | image | video | audio | archive | code | doc | sheet | slides | exe | file", description: "Targets rows or grid tiles by file classification." },
  { selector: ".file-row[data-selected] / [data-cut] / [data-hidden]", values: "boolean attributes", description: "Highlights selected items, dims cut items, or styles hidden dotfiles." },
  { selector: ".tab[data-active] / [data-grouped]", values: "boolean attributes", description: "Styles active tab and grouped tabs (reads --group-color on .tab-slot)." },
  { selector: ".menu-item[data-menu-id][data-danger]", values: "e.g. data-menu-id=\"delete\"", description: "Targets specific right-click menu entries and destructive items." },
  { selector: ".drive-card[data-nearly-full] / [data-offline]", values: "boolean attributes", description: "Triggered when drive usage >90% or drive/share is offline." },
  { selector: ".transfer-card[data-phase] / .transfer-rate[data-display]", values: "counting|running|paused|done  //  bytes|files|mixed", description: "Targets transfer card phase and dominant speed unit display." },
];
