"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  ChevronRight,
  Clipboard,
  Clock,
  Copy,
  Download,
  FileArchive,
  FileCode2,
  FileText,
  Filter,
  Folder,
  HardDrive,
  Home,
  Image as ImageIcon,
  LayoutGrid,
  ListTree,
  Minus,
  MoreHorizontal,
  PanelRight,
  Pencil,
  PieChart,
  Plus,
  RotateCw,
  Scissors,
  Search,
  Server,
  Settings,
  Share2,
  Square,
  Terminal,
  Trash2,
  X,
} from "lucide-react";

type ChromeKind = "windows" | "mac-glass" | "linux" | "kde" | "win95";

interface PresetTheme {
  id: string;
  chrome: ChromeKind;
  label: string;
  bg: string;
  surface: string;
  raised: string;
  hover: string;
  active: string;
  border: string;
  borderStrong: string;
  text: string;
  muted: string;
  accent: string;
  folder: string;
  radius: string;
  sidebarNames: { pinned: string; drives: string; servers: string };
}

const PRESETS: PresetTheme[] = [
  {
    id: "windows11",
    chrome: "windows",
    label: "Windows 11",
    bg: "#202020",
    surface: "#2b2b2b",
    raised: "#323232",
    hover: "rgba(255,255,255,0.06)",
    active: "rgba(255,255,255,0.1)",
    border: "rgba(255,255,255,0.08)",
    borderStrong: "rgba(255,255,255,0.16)",
    text: "#ffffff",
    muted: "rgba(255,255,255,0.72)",
    accent: "#4cc2ff",
    folder: "#ffb900",
    radius: "6px",
    sidebarNames: { pinned: "PINNED", drives: "DRIVES", servers: "SERVERS" },
  },
  {
    id: "win11-light",
    chrome: "windows",
    label: "Windows 11 Light",
    bg: "#f3f3f3",
    surface: "#fbfbfb",
    raised: "#ffffff",
    hover: "rgba(0,0,0,0.045)",
    active: "rgba(0,0,0,0.08)",
    border: "rgba(0,0,0,0.08)",
    borderStrong: "rgba(0,0,0,0.18)",
    text: "#1a1a1a",
    muted: "rgba(0,0,0,0.6)",
    accent: "#005fb8",
    folder: "#ffb900",
    radius: "6px",
    sidebarNames: { pinned: "PINNED", drives: "DRIVES", servers: "SERVERS" },
  },
  {
    id: "mac-glass",
    chrome: "mac-glass",
    label: "macOS Liquid Glass",
    bg: "#141820",
    surface: "#1c222e",
    raised: "#232b3a",
    hover: "rgba(255,255,255,0.09)",
    active: "rgba(82,168,255,0.22)",
    border: "rgba(255,255,255,0.12)",
    borderStrong: "rgba(255,255,255,0.24)",
    text: "#f5f7fb",
    muted: "#a6b2c9",
    accent: "#52a8ff",
    folder: "#4db8ff",
    radius: "12px",
    sidebarNames: { pinned: "Favorites", drives: "Locations", servers: "Shared" },
  },
  {
    id: "gnome",
    chrome: "linux",
    label: "GNOME (Linux)",
    bg: "#1e1e1e",
    surface: "#2e2e32",
    raised: "#38383c",
    hover: "rgba(255,255,255,0.07)",
    active: "rgba(255,255,255,0.13)",
    border: "rgba(255,255,255,0.1)",
    borderStrong: "rgba(255,255,255,0.2)",
    text: "#ffffff",
    muted: "rgba(255,255,255,0.65)",
    accent: "#78aeed",
    folder: "#62a0ea",
    radius: "9px",
    sidebarNames: { pinned: "Starred", drives: "Devices", servers: "Network" },
  },
  {
    id: "kde",
    chrome: "kde",
    label: "KDE Plasma (Dolphin)",
    bg: "#232629",
    surface: "#1b1e20",
    raised: "#2a2e32",
    hover: "rgba(61,174,233,0.12)",
    active: "rgba(61,174,233,0.22)",
    border: "rgba(239,240,241,0.12)",
    borderStrong: "rgba(61,174,233,0.42)",
    text: "#eff0f1",
    muted: "#a5aeb6",
    accent: "#3daee9",
    folder: "#3daee9",
    radius: "5px",
    sidebarNames: { pinned: "Places", drives: "Devices", servers: "Remote" },
  },
  {
    id: "win95",
    chrome: "win95",
    label: "Windows 95",
    bg: "#c0c0c0",
    surface: "#ffffff",
    raised: "#d4d0c8",
    hover: "rgba(0,0,0,0.06)",
    active: "rgba(0,0,128,0.18)",
    border: "#808080",
    borderStrong: "#404040",
    text: "#000000",
    muted: "#3d3d3d",
    accent: "#000080",
    folder: "#f2cb2f",
    radius: "0px",
    sidebarNames: { pinned: "PINNED", drives: "DRIVES", servers: "SERVERS" },
  },
];

interface DemoFile {
  name: string;
  kind: "folder" | "archive" | "image" | "doc" | "code";
  modified: string;
  type: string;
  size: string;
  location: string;
  contains?: string;
}

interface DemoFolder {
  id: string;
  tabLabel: string;
  breadcrumbs: string[];
  files: DemoFile[];
  totalSize: string;
  breakdown: { label: string; pct: number; size: string }[];
}

const DEMO_FOLDERS: Record<string, DemoFolder> = {
  projects: {
    id: "projects",
    tabLabel: "Projects",
    breadcrumbs: ["This PC", "Main Drive (A:)", "Projects", "Website"],
    totalSize: "148 MB",
    files: [
      { name: "Assets", kind: "folder", modified: "12/4/2026, 4:10 PM", type: "File folder", size: "124 MB", location: "A:\\Projects\\Website\\Assets", contains: "42 files, 4 folders" },
      { name: "Mockups", kind: "folder", modified: "12/3/2026, 11:20 AM", type: "File folder", size: "18.4 MB", location: "A:\\Projects\\Website\\Mockups", contains: "9 files" },
      { name: "Release-v39.zip", kind: "archive", modified: "12/4/2026, 2:05 PM", type: "ZIP Archive", size: "4.82 MB", location: "A:\\Projects\\Website\\Release-v39.zip" },
      { name: "Hero-Banner.png", kind: "image", modified: "12/2/2026, 6:44 PM", type: "PNG Image", size: "1.12 MB", location: "A:\\Projects\\Website\\Hero-Banner.png" },
      { name: "Notes.md", kind: "doc", modified: "12/1/2026, 9:15 AM", type: "Markdown Document", size: "14.2 KB", location: "A:\\Projects\\Website\\Notes.md" },
    ],
    breakdown: [
      { label: ".png / .webp", pct: 72, size: "106 MB" },
      { label: ".zip", pct: 20, size: "30 MB" },
      { label: ".md", pct: 8, size: "12 MB" },
    ],
  },
  downloads: {
    id: "downloads",
    tabLabel: "Downloads",
    breadcrumbs: ["Home", "Downloads"],
    totalSize: "2.34 GB",
    files: [
      { name: "Vacation-2026", kind: "folder", modified: "12/4/2026, 1:18 PM", type: "File folder", size: "1.62 GB", location: "~/Downloads/Vacation-2026", contains: "312 photos, 8 videos" },
      { name: "Photos-Backup.zip", kind: "archive", modified: "12/3/2026, 8:50 PM", type: "ZIP Archive", size: "684 MB", location: "~/Downloads/Photos-Backup.zip" },
      { name: "Boarding-Pass.pdf", kind: "doc", modified: "12/2/2026, 5:12 PM", type: "PDF Document", size: "420 KB", location: "~/Downloads/Boarding-Pass.pdf" },
      { name: "Wallpaper-4K.jpg", kind: "image", modified: "11/29/2026, 10:02 AM", type: "JPEG Image", size: "8.45 MB", location: "~/Downloads/Wallpaper-4K.jpg" },
    ],
    breakdown: [
      { label: ".jpg / .mp4", pct: 68, size: "1.62 GB" },
      { label: ".zip", pct: 29, size: "684 MB" },
      { label: ".pdf", pct: 3, size: "36 MB" },
    ],
  },
  archive: {
    id: "archive",
    tabLabel: "Photos-Backup.zip",
    breadcrumbs: ["Downloads", "Photos-Backup.zip", "Summer"],
    totalSize: "684 MB",
    files: [
      { name: "Coastline", kind: "folder", modified: "11/14/2026, 3:30 PM", type: "Archive folder", size: "412 MB", location: "archive://Photos-Backup.zip!/Summer/Coastline", contains: "128 items" },
      { name: "IMG_4021.jpg", kind: "image", modified: "11/14/2026, 2:10 PM", type: "JPEG Image", size: "6.4 MB", location: "archive://Photos-Backup.zip!/Summer/IMG_4021.jpg" },
      { name: "IMG_4022.jpg", kind: "image", modified: "11/14/2026, 2:11 PM", type: "JPEG Image", size: "7.1 MB", location: "archive://Photos-Backup.zip!/Summer/IMG_4022.jpg" },
      { name: "Trip-Plan.txt", kind: "doc", modified: "11/12/2026, 9:00 AM", type: "Text Document", size: "4.8 KB", location: "archive://Photos-Backup.zip!/Summer/Trip-Plan.txt" },
    ],
    breakdown: [
      { label: ".jpg", pct: 95, size: "650 MB" },
      { label: ".txt", pct: 5, size: "34 MB" },
    ],
  },
};

function FileGlyph({
  kind,
  folderColor,
  accent,
  size = 16,
}: {
  kind: DemoFile["kind"];
  folderColor: string;
  accent: string;
  size?: number;
}) {
  const style = { width: size, height: size };
  switch (kind) {
    case "folder":
      return <Folder className="shrink-0" style={{ ...style, color: folderColor, fill: folderColor }} />;
    case "archive":
      return <FileArchive className="shrink-0" style={{ ...style, color: accent }} />;
    case "image":
      return <ImageIcon className="shrink-0" style={{ ...style, color: "#34d399" }} />;
    case "code":
      return <FileCode2 className="shrink-0" style={{ ...style, color: accent }} />;
    default:
      return <FileText className="shrink-0 opacity-80" style={style} />;
  }
}

export function ExplorerShowcase() {
  const [presetId, setPresetId] = useState("windows11");
  const [folderId, setFolderId] = useState("projects");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [showDetails, setShowDetails] = useState(true);

  const theme = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];
  const folder = DEMO_FOLDERS[folderId] ?? DEMO_FOLDERS.projects;
  const selectedFile = folder.files[selectedIdx] ?? folder.files[0];

  const isMacGlass = theme.chrome === "mac-glass";
  const isGnome = theme.chrome === "linux";
  const isWin95 = theme.chrome === "win95";
  const isIconGridView = isMacGlass || isGnome;
  const effectiveDetails = isMacGlass || isGnome ? false : showDetails;

  const switchFolder = (id: string) => {
    setFolderId(id);
    setSelectedIdx(0);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-bg-raised shadow-2xl">
      {/* Interactive Preset Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-bg-sunken/80 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
          <span className="text-xs font-medium text-ink">
            Interactive Preview — Switch OS layout &amp; click folders:
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => {
            const active = p.id === theme.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setPresetId(p.id)}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? "border-accent bg-accent-soft text-accent-ink"
                    : "border-line bg-bg text-muted hover:border-line-strong hover:text-ink-strong"
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Window Shell */}
      <div
        className="flex flex-col text-[12px] select-none transition-colors duration-200"
        style={{
          backgroundColor: theme.bg,
          color: theme.text,
          fontFamily: "var(--font-sans)",
        }}
      >
        {/* ======================== MACOS LIQUID GLASS TOP HEADERBAR ======================== */}
        {isMacGlass && (
          <>
            <div
              className="flex min-h-[52px] items-center justify-between gap-3 border-b px-3.5"
              style={{
                background: `linear-gradient(180deg, color-mix(in srgb, ${theme.surface} 72%, transparent), color-mix(in srgb, ${theme.surface} 52%, transparent))`,
                backdropFilter: "blur(28px) saturate(1.4)",
                borderColor: theme.borderStrong,
              }}
            >
              <div className="flex items-center gap-3">
                {/* Traffic Lights */}
                <div className="flex items-center gap-2 pr-2">
                  <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
                  <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
                  <span className="h-3 w-3 rounded-full bg-[#28c840]" />
                </div>
                {/* Finder back/forward + folder title (no address bar in top row!) */}
                <div className="flex items-center gap-1 opacity-85">
                  <span className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-white/10">
                    <ArrowLeft className="h-4 w-4" />
                  </span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-md opacity-40">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
                <span className="text-[15px] font-semibold tracking-tight">
                  {folder.tabLabel}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {/* Segmented glass header-actions pill (View, Sort, Share, More) */}
                <div
                  className="hidden items-center gap-0.5 rounded-lg p-0.5 sm:flex"
                  style={{ backgroundColor: theme.hover }}
                >
                  <span className="flex h-[26px] w-[30px] items-center justify-center rounded-md">
                    <LayoutGrid className="h-3.5 w-3.5" />
                  </span>
                  <span className="flex h-[26px] w-[30px] items-center justify-center rounded-md">
                    <ArrowUpDown className="h-3.5 w-3.5" />
                  </span>
                  <span className="flex h-[26px] w-[30px] items-center justify-center rounded-md">
                    <Share2 className="h-3.5 w-3.5" />
                  </span>
                  <span className="flex h-[26px] w-[30px] items-center justify-center rounded-md">
                    <MoreHorizontal className="h-3.5 w-3.5" />
                  </span>
                </div>

                {/* Compact Finder Search pill */}
                <div
                  className="flex h-7 w-[170px] items-center gap-2 rounded-lg px-2.5 text-[11.5px]"
                  style={{ backgroundColor: theme.hover, color: theme.muted }}
                >
                  <Search className="h-3.5 w-3.5" />
                  <span>Search</span>
                </div>
              </div>
            </div>

            {/* Centered macOS tab strip below headerbar */}
            <div
              className="flex items-center justify-center gap-1 border-b px-3 py-1"
              style={{
                backgroundColor: `color-mix(in srgb, ${theme.bg} 80%, transparent)`,
                borderColor: theme.border,
              }}
            >
              {Object.values(DEMO_FOLDERS).map((f) => {
                const isActive = f.id === folder.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => switchFolder(f.id)}
                    className="flex h-7 min-w-[130px] items-center justify-between gap-2 rounded-lg px-3 text-[11.5px] transition-colors"
                    style={{
                      backgroundColor: isActive ? theme.surface : "transparent",
                      color: isActive ? theme.text : theme.muted,
                      border: isActive ? `1px solid ${theme.border}` : "1px solid transparent",
                    }}
                  >
                    <span className="truncate font-medium">{f.tabLabel}</span>
                    <X className="h-3 w-3 opacity-55" />
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* ======================== GNOME (LINUX) ADWAITA HEADERBAR ======================== */}
        {isGnome && (
          <>
            <div
              className="flex min-h-[50px] items-center justify-between gap-2.5 border-b px-3"
              style={{ backgroundColor: theme.surface, borderColor: theme.border }}
            >
              {/* Linked pill nav buttons */}
              <div
                className="flex items-center rounded-[9px] p-0.5"
                style={{ backgroundColor: theme.hover }}
              >
                <span className="flex h-7 w-8 items-center justify-center rounded-[7px]">
                  <ArrowLeft className="h-3.5 w-3.5" />
                </span>
                <span className="flex h-7 w-8 items-center justify-center rounded-[7px] opacity-40">
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>

              {/* Centered GNOME pill path bar (no outer border, soft pill bg) */}
              <div
                className="flex h-[34px] max-w-[540px] flex-1 items-center gap-1 overflow-hidden rounded-[9px] px-2.5 text-[12px]"
                style={{ backgroundColor: theme.hover }}
              >
                <HardDrive className="h-3.5 w-3.5 shrink-0 opacity-75" />
                {folder.breadcrumbs.map((crumb, i) => (
                  <span key={crumb} className="flex items-center gap-1 whitespace-nowrap">
                    {i > 0 && <ChevronRight className="h-3 w-3 opacity-45" />}
                    <span className={i === folder.breadcrumbs.length - 1 ? "font-semibold" : "opacity-85"}>
                      {crumb}
                    </span>
                  </span>
                ))}
              </div>

              {/* Right GNOME Search pill + icon actions + circular window controls */}
              <div className="flex items-center gap-2">
                <div
                  className="hidden h-[34px] w-[150px] items-center gap-2 rounded-[9px] px-2.5 text-[12px] sm:flex"
                  style={{ backgroundColor: theme.hover, color: theme.muted }}
                >
                  <Search className="h-3.5 w-3.5" />
                  <span>Search…</span>
                </div>
                <div className="hidden items-center gap-1 md:flex">
                  <span className="flex h-[34px] w-9 items-center justify-center rounded-[9px]" style={{ backgroundColor: theme.hover }}>
                    <LayoutGrid className="h-3.5 w-3.5" />
                  </span>
                  <span className="flex h-[34px] w-9 items-center justify-center rounded-[9px]">
                    <MoreHorizontal className="h-3.5 w-3.5" />
                  </span>
                </div>
                {/* Circular Adwaita window buttons */}
                <div className="flex items-center gap-1.5 pl-1">
                  <span className="flex h-[26px] w-[26px] items-center justify-center rounded-full" style={{ backgroundColor: theme.hover }}>
                    <Minus className="h-3 w-3" />
                  </span>
                  <span className="flex h-[26px] w-[26px] items-center justify-center rounded-full" style={{ backgroundColor: theme.hover }}>
                    <Square className="h-2.5 w-2.5" />
                  </span>
                  <span className="flex h-[26px] w-[26px] items-center justify-center rounded-full" style={{ backgroundColor: theme.hover }}>
                    <X className="h-3 w-3" />
                  </span>
                </div>
              </div>
            </div>

            {/* Centered GNOME tabs row below headerbar */}
            <div
              className="flex items-center justify-center gap-1.5 border-b px-3 py-1"
              style={{ backgroundColor: theme.bg, borderColor: theme.border }}
            >
              {Object.values(DEMO_FOLDERS).map((f) => {
                const isActive = f.id === folder.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => switchFolder(f.id)}
                    className="flex h-7 min-w-[130px] items-center justify-between gap-2 rounded-lg px-3 text-[11.5px] transition-colors"
                    style={{
                      backgroundColor: isActive ? theme.surface : "transparent",
                      color: isActive ? theme.text : theme.muted,
                    }}
                  >
                    <span className="truncate font-medium">{f.tabLabel}</span>
                    <X className="h-3 w-3 opacity-55" />
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* ======================== WINDOWS 11 / KDE / WIN95 CHROME ======================== */}
        {!isMacGlass && !isGnome && (
          <>
            {/* 1. TAB BAR */}
            <div
              className="flex items-end justify-between border-b px-2 pt-1.5"
              style={{ backgroundColor: theme.bg, borderColor: theme.border }}
            >
              <div className="flex min-w-0 flex-1 items-end gap-1 overflow-x-auto">
                {Object.values(DEMO_FOLDERS).map((f) => {
                  const isActive = f.id === folder.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => switchFolder(f.id)}
                      className="flex h-8 min-w-[120px] max-w-[190px] flex-1 items-center justify-between gap-2 px-3 text-left text-[11.5px] transition-colors"
                      style={{
                        backgroundColor: isActive ? theme.surface : "transparent",
                        color: isActive ? theme.text : theme.muted,
                        borderTopLeftRadius: theme.radius,
                        borderTopRightRadius: theme.radius,
                        border: isWin95 && isActive ? `1px solid ${theme.borderStrong}` : undefined,
                      }}
                    >
                      <span className="flex items-center gap-2 truncate">
                        {f.id === "archive" ? (
                          <FileArchive className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accent }} />
                        ) : (
                          <Folder className="h-3.5 w-3.5 shrink-0" style={{ color: theme.folder, fill: theme.folder }} />
                        )}
                        <span className="truncate font-medium">{f.tabLabel}</span>
                      </span>
                      <X className="h-3 w-3 shrink-0 opacity-60" />
                    </button>
                  );
                })}
                <span className="mb-1 flex h-6 w-6 shrink-0 items-center justify-center opacity-75">
                  <Plus className="h-3.5 w-3.5" />
                </span>
              </div>

              <div className="hidden items-center gap-3 px-2.5 pb-2 opacity-75 sm:flex">
                <Minus className="h-3.5 w-3.5" />
                <Square className="h-3 w-3" />
                <X className="h-3.5 w-3.5" />
              </div>
            </div>

            {/* Classic Win95 puts Commands BEFORE Address; Modern puts Address BEFORE Commands */}
            {!isWin95 && (
              <div
                className="flex flex-wrap items-center gap-2 border-b px-2.5 py-1.5"
                style={{ backgroundColor: theme.surface, borderColor: theme.border }}
              >
                <div className="flex items-center gap-0.5 opacity-80">
                  <span className="flex h-7 w-7 items-center justify-center"><ArrowLeft className="h-3.5 w-3.5" /></span>
                  <span className="flex h-7 w-7 items-center justify-center opacity-45"><ArrowRight className="h-3.5 w-3.5" /></span>
                  <span className="flex h-7 w-7 items-center justify-center"><ArrowUp className="h-3.5 w-3.5" /></span>
                  <span className="flex h-7 w-7 items-center justify-center"><RotateCw className="h-3.5 w-3.5" /></span>
                </div>

                <div
                  className="flex h-7 min-w-[200px] flex-1 items-center gap-1 overflow-hidden border px-2 text-[11.5px]"
                  style={{ backgroundColor: theme.bg, borderColor: theme.borderStrong, borderRadius: theme.radius }}
                >
                  <HardDrive className="h-3.5 w-3.5 shrink-0 opacity-75" />
                  {folder.breadcrumbs.map((crumb, i) => (
                    <span key={crumb} className="flex items-center gap-1 whitespace-nowrap">
                      {i > 0 && <ChevronRight className="h-3 w-3 opacity-45" />}
                      <span className={i === folder.breadcrumbs.length - 1 ? "font-medium" : "opacity-85"}>
                        {crumb}
                      </span>
                    </span>
                  ))}
                </div>

                <div
                  className="flex h-7 items-center gap-2 border px-2.5 text-[11.5px]"
                  style={{ backgroundColor: theme.bg, borderColor: theme.borderStrong, borderRadius: theme.radius, color: theme.muted }}
                >
                  <Search className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Search {folder.tabLabel}…</span>
                </div>
              </div>
            )}

            {/* Command Bar */}
            <div
              className="flex flex-wrap items-center justify-between gap-2 border-b px-2.5 py-1.5 text-[11.5px]"
              style={{
                backgroundColor: isWin95 ? theme.raised : theme.surface,
                borderColor: theme.border,
                boxShadow: isWin95
                  ? "inset 1px 1px 0 rgba(255,255,255,0.45), inset -1px -1px 0 #808080"
                  : undefined,
              }}
            >
              <div className="flex flex-wrap items-center gap-1">
                <span className="inline-flex h-7 items-center gap-1.5 px-2 font-medium" style={{ backgroundColor: theme.hover, borderRadius: theme.radius }}>
                  <Plus className="h-3.5 w-3.5" style={{ color: theme.accent }} /> New
                </span>
                <span className="inline-flex h-7 items-center gap-1.5 px-2 opacity-80"><Scissors className="h-3.5 w-3.5" /> Cut</span>
                <span className="inline-flex h-7 items-center gap-1.5 px-2 opacity-80"><Copy className="h-3.5 w-3.5" /> Copy</span>
                <span className="hidden h-7 items-center gap-1.5 px-2 opacity-50 sm:inline-flex"><Clipboard className="h-3.5 w-3.5" /> Paste</span>
                <span className="hidden h-7 items-center gap-1.5 px-2 opacity-80 md:inline-flex"><Pencil className="h-3.5 w-3.5" /> Rename</span>
                <span className="hidden h-7 items-center gap-1.5 px-2 opacity-80 md:inline-flex"><Share2 className="h-3.5 w-3.5" /> Share</span>
                <span className="hidden h-7 items-center gap-1.5 px-2 opacity-80 lg:inline-flex"><Clock className="h-3.5 w-3.5" /> Tasks</span>
                <span className="hidden h-7 items-center gap-1.5 px-2 opacity-80 lg:inline-flex"><Trash2 className="h-3.5 w-3.5" /> Delete</span>
                <span className="hidden h-7 items-center gap-1 px-2 opacity-85 sm:inline-flex"><ArrowUpDown className="h-3.5 w-3.5" /> Sort</span>
                <span className="hidden h-7 items-center gap-1 px-2 opacity-85 sm:inline-flex"><LayoutGrid className="h-3.5 w-3.5" /> View</span>
                <span className="hidden h-7 items-center gap-1 px-2 opacity-85 md:inline-flex"><Filter className="h-3.5 w-3.5" /> Filter</span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowDetails((v) => !v)}
                  className="inline-flex h-7 items-center gap-1.5 px-2.5 text-[11.5px] font-medium"
                  style={{
                    backgroundColor: showDetails ? theme.active : "transparent",
                    border: `1px solid ${showDetails ? theme.borderStrong : "transparent"}`,
                    borderRadius: theme.radius,
                  }}
                >
                  <PanelRight className="h-3.5 w-3.5" />
                  <span>Details</span>
                </button>
                <span
                  className="inline-flex h-7 items-center gap-1.5 border px-2.5 text-[11.5px]"
                  style={{ borderColor: theme.borderStrong, borderRadius: theme.radius }}
                >
                  <Settings className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Settings</span>
                </span>
              </div>
            </div>

            {isWin95 && (
              <div
                className="flex flex-wrap items-center gap-2 border-b px-2.5 py-1.5"
                style={{ backgroundColor: theme.raised, borderColor: theme.borderStrong }}
              >
                <span className="text-[11px] font-medium">Address</span>
                <div
                  className="flex h-6 flex-1 items-center gap-1 border bg-white px-2 text-[11.5px] text-black"
                  style={{ borderColor: theme.borderStrong }}
                >
                  <HardDrive className="h-3.5 w-3.5 shrink-0" />
                  <span>{folder.breadcrumbs.join("\\")}</span>
                </div>
              </div>
            )}
          </>
        )}

        {/* ======================== WORKSPACE BODY ======================== */}
        <div
          className="grid min-h-[340px] grid-cols-1 md:grid-cols-12"
          style={{ backgroundColor: theme.surface }}
        >
          {/* Left Navigation Sidebar */}
          <aside
            className="hidden border-r p-2 text-[11.5px] md:col-span-3 lg:col-span-2 md:block"
            style={{
              borderColor: theme.border,
              background: isMacGlass
                ? `color-mix(in srgb, ${theme.surface} 48%, transparent)`
                : isWin95
                  ? theme.raised
                  : undefined,
              backdropFilter: isMacGlass ? "blur(28px) saturate(1.4)" : undefined,
            }}
          >
            {/* Windows/KDE show top system entries; macOS/GNOME omit sidebar top Navigation toggle */}
            {!isMacGlass && !isGnome && (
              <div className="space-y-0.5 pb-2">
                <div className="flex items-center gap-2 px-2 py-1 opacity-85">
                  <Home className="h-3.5 w-3.5" /> <span>Home</span>
                </div>
                <div className="flex items-center gap-2 px-2 py-1 opacity-85">
                  <Trash2 className="h-3.5 w-3.5" /> <span>Recycle Bin</span>
                </div>
                <div className="flex items-center gap-2 px-2 py-1 opacity-85">
                  <PieChart className="h-3.5 w-3.5" /> <span>Disk usage</span>
                </div>
              </div>
            )}

            <p
              className={`px-2 pb-1 pt-2 text-[11px] font-semibold ${
                isMacGlass || isGnome ? "" : "uppercase tracking-[0.06em]"
              }`}
              style={{ color: theme.muted }}
            >
              {theme.sidebarNames.pinned}
            </p>
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => switchFolder("downloads")}
                className="flex w-full items-center gap-2 px-2.5 py-1.5 text-left transition-colors"
                style={{
                  borderRadius: isMacGlass || isGnome ? theme.radius : "4px",
                  backgroundColor: folderId === "downloads" ? theme.active : "transparent",
                  borderLeft:
                    !isMacGlass && !isGnome && folderId === "downloads"
                      ? `3px solid ${theme.accent}`
                      : undefined,
                }}
              >
                <Download className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accent }} />
                <span className="truncate">Downloads</span>
              </button>
              <button
                type="button"
                onClick={() => switchFolder("projects")}
                className="flex w-full items-center gap-2 px-2.5 py-1.5 text-left transition-colors"
                style={{
                  borderRadius: isMacGlass || isGnome ? theme.radius : "4px",
                  backgroundColor: folderId === "projects" ? theme.active : "transparent",
                  borderLeft:
                    !isMacGlass && !isGnome && folderId === "projects"
                      ? `3px solid ${theme.accent}`
                      : undefined,
                }}
              >
                <Folder className="h-3.5 w-3.5 shrink-0" style={{ color: theme.folder, fill: theme.folder }} />
                <span className="truncate">Projects</span>
              </button>
              <div className="flex items-center gap-2 px-2.5 py-1.5 opacity-85">
                <Folder className="h-3.5 w-3.5 shrink-0" style={{ color: theme.folder, fill: theme.folder }} />
                <span className="truncate">Documents</span>
              </div>
              <div className="flex items-center gap-2 px-2.5 py-1.5 opacity-85">
                <Folder className="h-3.5 w-3.5 shrink-0" style={{ color: theme.folder, fill: theme.folder }} />
                <span className="truncate">Pictures</span>
              </div>
            </div>

            <p
              className={`px-2 pb-1 pt-3 text-[11px] font-semibold ${
                isMacGlass || isGnome ? "" : "uppercase tracking-[0.06em]"
              }`}
              style={{ color: theme.muted }}
            >
              {theme.sidebarNames.drives}
            </p>
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 px-2.5 py-1.5 opacity-85">
                <HardDrive className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Main Drive (A:)</span>
              </div>
              <div className="flex items-center gap-2 px-2.5 py-1.5 opacity-85">
                <HardDrive className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Macintosh / Root</span>
              </div>
            </div>

            <p
              className={`px-2 pb-1 pt-3 text-[11px] font-semibold ${
                isMacGlass || isGnome ? "" : "uppercase tracking-[0.06em]"
              }`}
              style={{ color: theme.muted }}
            >
              {theme.sidebarNames.servers}
            </p>
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 px-2.5 py-1.5 opacity-85">
                <Server className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Home NAS</span>
              </div>
              <div className="flex items-center gap-2 px-2.5 py-1.5 opacity-85">
                <Terminal className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Terminal</span>
              </div>
            </div>
          </aside>

          {/* Center File Area: Icon Grid for macOS/GNOME, Details Table for Windows/KDE */}
          <div
            className={`flex flex-col justify-between ${
              effectiveDetails ? "md:col-span-9 lg:col-span-7" : "md:col-span-9 lg:col-span-10"
            }`}
          >
            {isIconGridView ? (
              <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-4 lg:grid-cols-5">
                {folder.files.map((file, i) => {
                  const isSelected = i === selectedIdx;
                  return (
                    <button
                      key={file.name}
                      type="button"
                      onClick={() => setSelectedIdx(i)}
                      onDoubleClick={() => {
                        if (file.kind === "archive") switchFolder("archive");
                      }}
                      className="flex flex-col items-center gap-2 p-3 text-center transition-colors"
                      style={{
                        borderRadius: theme.radius,
                        backgroundColor: isSelected ? `${theme.accent}28` : "transparent",
                        outline: isSelected ? `1px solid ${theme.accent}88` : "1px solid transparent",
                      }}
                    >
                      <FileGlyph
                        kind={file.kind}
                        folderColor={theme.folder}
                        accent={theme.accent}
                        size={isGnome ? 52 : 44}
                      />
                      <span className="w-full truncate text-[12px] font-medium">
                        {file.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[12px]">
                  <thead>
                    <tr
                      className="border-b text-[11px]"
                      style={{ borderColor: theme.border, color: theme.muted }}
                    >
                      <th className="px-3 py-1.5 font-medium">Name</th>
                      <th className="hidden px-3 py-1.5 font-medium sm:table-cell">Date modified</th>
                      <th className="px-3 py-1.5 font-medium">Type</th>
                      <th className="px-3 py-1.5 text-right font-medium">Size</th>
                    </tr>
                  </thead>
                  <tbody>
                    {folder.files.map((file, i) => {
                      const isSelected = i === selectedIdx;
                      return (
                        <tr
                          key={file.name}
                          onClick={() => setSelectedIdx(i)}
                          onDoubleClick={() => {
                            if (file.kind === "archive") switchFolder("archive");
                          }}
                          className="cursor-pointer transition-colors"
                          style={{
                            backgroundColor: isSelected
                              ? isWin95
                                ? theme.accent
                                : `${theme.accent}28`
                              : "transparent",
                            color: isSelected && isWin95 ? "#ffffff" : undefined,
                            outline: isSelected && !isWin95 ? `1px solid ${theme.accent}88` : "none",
                          }}
                        >
                          <td className="flex items-center gap-2.5 px-3 py-1.5 font-medium">
                            <FileGlyph kind={file.kind} folderColor={theme.folder} accent={theme.accent} />
                            <span className="truncate">{file.name}</span>
                          </td>
                          <td
                            className="hidden px-3 py-1.5 sm:table-cell"
                            style={{ color: isSelected && isWin95 ? "#e5e5e5" : theme.muted }}
                          >
                            {file.modified}
                          </td>
                          <td
                            className="px-3 py-1.5"
                            style={{ color: isSelected && isWin95 ? "#e5e5e5" : theme.muted }}
                          >
                            {file.type}
                          </td>
                          <td
                            className="px-3 py-1.5 text-right"
                            style={{ color: isSelected && isWin95 ? "#e5e5e5" : theme.muted }}
                          >
                            {file.size}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Bottom Bars:
                - macOS Liquid Glass: Path bar at bottom + centered Status Bar
                - GNOME (Linux): NO status bar at all (ui.statusBar: false)
                - Windows / KDE: Standard left-aligned Status Bar */}
            {isMacGlass && (
              <div>
                <div
                  className="flex min-h-[28px] items-center gap-1.5 border-t px-3 text-[11.5px]"
                  style={{ borderColor: theme.border, color: theme.muted }}
                >
                  <HardDrive className="h-3 w-3 shrink-0" />
                  {folder.breadcrumbs.map((c, i) => (
                    <span key={c} className="flex items-center gap-1">
                      {i > 0 && <ChevronRight className="h-3 w-3 opacity-50" />}
                      <span className={i === folder.breadcrumbs.length - 1 ? "text-white font-medium" : ""}>
                        {c}
                      </span>
                    </span>
                  ))}
                </div>
                <div
                  className="flex h-[22px] items-center justify-center gap-3 text-[11.5px]"
                  style={{ color: theme.muted }}
                >
                  <span>{folder.files.length} items</span>
                  <span>•</span>
                  <span>{folder.totalSize}</span>
                </div>
              </div>
            )}

            {!isMacGlass && !isGnome && (
              <div
                className="flex items-center justify-between border-t px-3.5 py-1 text-[11px]"
                style={{
                  borderColor: theme.border,
                  color: theme.muted,
                  backgroundColor: isWin95 ? theme.raised : undefined,
                }}
              >
                <div className="flex items-center gap-4">
                  <span>{folder.files.length} items</span>
                  <span>{folder.totalSize} in total</span>
                </div>
                <span className="hidden items-center gap-1.5 sm:inline-flex">
                  <ListTree className="h-3 w-3" />
                  Click any item to inspect
                </span>
              </div>
            )}
          </div>

          {/* Right Details Pane (Windows & KDE) */}
          {effectiveDetails && (
            <aside
              className="hidden border-l p-4 text-[11.5px] lg:col-span-3 lg:block"
              style={{
                borderColor: theme.border,
                backgroundColor: isWin95 ? theme.raised : undefined,
              }}
            >
              <div className="flex flex-col items-center py-3">
                <FileGlyph
                  kind={selectedFile.kind}
                  folderColor={theme.folder}
                  accent={theme.accent}
                  size={56}
                />
              </div>

              <div className="mt-1">
                <p className="truncate text-sm font-semibold">{selectedFile.name}</p>
                <p className="text-[11px]" style={{ color: theme.muted }}>
                  {selectedFile.type}
                </p>
              </div>

              <dl className="mt-4 space-y-1.5 border-t pt-3 text-[11px]" style={{ borderColor: theme.border }}>
                <div className="flex justify-between gap-2">
                  <dt style={{ color: theme.muted }}>Location</dt>
                  <dd className="truncate text-right">{selectedFile.location}</dd>
                </div>
                {selectedFile.contains && (
                  <div className="flex justify-between gap-2">
                    <dt style={{ color: theme.muted }}>Contains</dt>
                    <dd className="text-right">{selectedFile.contains}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-2">
                  <dt style={{ color: theme.muted }}>Modified</dt>
                  <dd className="text-right">{selectedFile.modified}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt style={{ color: theme.muted }}>Size</dt>
                  <dd className="text-right font-medium">{selectedFile.size}</dd>
                </div>
              </dl>

              <div className="mt-4 border-t pt-3" style={{ borderColor: theme.border }}>
                <p className="text-[11px] font-semibold">Space by type</p>
                <div className="mt-2 space-y-1.5 text-[10.5px]">
                  {folder.breakdown.map((b) => (
                    <div key={b.label} className="grid grid-cols-12 items-center gap-1.5">
                      <span className="col-span-4 truncate" style={{ color: theme.muted }}>
                        {b.label}
                      </span>
                      <div className="col-span-5 h-1.5 overflow-hidden rounded-full" style={{ backgroundColor: theme.active }}>
                        <div className="h-full rounded-full" style={{ width: `${b.pct}%`, backgroundColor: theme.accent }} />
                      </div>
                      <span className="col-span-3 text-right" style={{ color: theme.muted }}>
                        {b.size}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
