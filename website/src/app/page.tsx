import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  Download,
  FileCode2,
  FolderOpen,
  HardDrive,
  Layers,
  Palette,
  Search,
  Server,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { fetchReleases } from "@/lib/releases";
import { ExplorerShowcase } from "@/components/ExplorerShowcase";
import { LiveVersionBadge } from "@/components/LiveVersionBadge";

const EVERYDAY_FEATURES = [
  {
    num: "01",
    tag: "Speed",
    title: "Never Freezes or Lags",
    summary:
      "Opens massive folders immediately and keeps scrolling smooth—even when you are searching drives or copying thousands of files in the background.",
    highlights: ["Instant Folder Open", "Smooth Scrolling", "12 Speed Presets"],
    href: "/docs/user#getting-around",
    icon: Sparkles,
  },
  {
    num: "02",
    tag: "Transfers",
    title: "Smarter File Copies & Moves",
    summary:
      "Pause and resume anytime, limit transfer speeds so other apps stay fast, and handle duplicate files cleanly without restarting the whole copy.",
    highlights: ["Pause & Resume", "Speed Limits", "Conflict Preview"],
    href: "/docs/user#transfers",
    icon: Zap,
  },
  {
    num: "03",
    tag: "Search & Cleanup",
    title: "Find Anything & Free Up Space",
    summary:
      "Search across your computer as you type, spot what is filling your drive with a visual disk map, and safely remove leftover clutter with Smart Clear.",
    highlights: ["Search as You Type", "Disk Usage Map", "Smart Clear"],
    href: "/docs/user#disk-usage-smart-clear",
    icon: Search,
  },
  {
    num: "04",
    tag: "Devices & Cloud",
    title: "Archives, Phones & Servers",
    summary:
      "Open .zip, .7z, and .rar files just like regular folders, browse photos on your phone over USB, and connect to remote servers in the same window.",
    highlights: ["Edit ZIPs in Place", "USB Phone Access", "SFTP / FTP / WebDAV"],
    href: "/docs/user#remote-and-devices",
    icon: Server,
  },
  {
    num: "05",
    tag: "Organization",
    title: "Tabs, Split Panes & Previews",
    summary:
      "Group tabs by project, drag tabs into up to 8 side-by-side panes, rename dozens of files at once with live preview, and quick-look files with Spacebar.",
    highlights: ["Up to 8 Split Panes", "Batch Rename (F2)", "Instant Quick Look"],
    href: "/docs/user#split-and-miller",
    icon: FolderOpen,
  },
  {
    num: "06",
    tag: "Personalize",
    title: "Make It Look Like Home",
    summary:
      "Pick a classic Windows, modern Mac, or Linux look in one click—or change colors, fonts, icons, and panel layouts to match your exact setup.",
    highlights: ["40+ Themes", "OS Style Presets", "Custom CSS & Icons"],
    href: "/docs/styling",
    icon: Palette,
  },
];

const DOC_TRACKS = [
  {
    badge: "For Everyday Users",
    title: "User Guide",
    subtitle: "Simple walkthroughs for every feature.",
    description:
      "Learn tabs, split view, copying & conflict prompts, search filters, archive editing, batch rename, Smart Clear, automated tasks, and keyboard shortcuts.",
    href: "/docs/user",
    cta: "Read User Guide",
    icon: BookOpen,
  },
  {
    badge: "For Theme Creators",
    title: "Element & Styling Guide",
    subtitle: "Customize every button, panel, color, and font.",
    description:
      "Browse all 40 built-in themes, learn what CSS classes control each part of the window, and test colors live with our interactive theme builder.",
    href: "/docs/styling",
    cta: "Open Styling Guide",
    icon: Layers,
  },
  {
    badge: "For Developers",
    title: "Developer Documentation",
    subtitle: "Deep architectural & API reference.",
    description:
      "Detailed internals for contributors: the Rust core modules, background worker pools, transfer algorithms, IPC commands, and build/benchmark instructions.",
    href: "/docs/developer",
    cta: "Explore Developer Docs",
    icon: FileCode2,
  },
];

export default async function HomePage() {
  const releases = await fetchReleases({ limit: 4 });
  const latest = releases.find((r) => !r.prerelease) ?? releases[0] ?? null;

  return (
    <div>
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-line">
        <div
          aria-hidden="true"
          className="blueprint-dots pointer-events-none absolute inset-0 opacity-50"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-[420px] max-w-4xl rounded-full blur-3xl"
          style={{
            background:
              "radial-gradient(closest-side, var(--accent-soft), transparent 75%)",
          }}
        />

        <div className="relative z-10 mx-auto max-w-[1280px] px-5 pt-16 pb-18 sm:pt-24 sm:pb-24 md:px-8">
          <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
            <div className="fast-fade-up mb-5 inline-flex items-center gap-2.5 rounded-full border border-line bg-bg-raised/90 px-3.5 py-1.5 backdrop-blur-sm transition-colors duration-200 hover:border-line-strong">
              <span className="h-2 w-2 rounded-full bg-accent fast-pulse-dot" aria-hidden="true" />
              <span className="text-xs font-medium text-muted">
                Free &amp; Open Source • Windows, macOS, Linux &amp; Mobile
              </span>
              <LiveVersionBadge fallbackTag={latest?.tagName ?? null} />
            </div>

            <h1 className="fast-fade-up-1 font-display text-4xl font-extrabold tracking-tight text-ink-strong sm:text-6xl md:text-[62px] md:leading-[1.06]">
              <span className="text-accent-ink">FAST</span> File Explorer
            </h1>

            <p className="fast-fade-up-2 mt-5 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
              A clean, responsive file manager built for everyday speed. Open huge folders
              instantly, pause and resume file copies, browse archives and phones without extra
              tools, and style every part of the window to your liking.
            </p>

            {/* Primary CTA leading to Downloads + User Guide */}
            <div className="fast-fade-up-3 mt-8 flex flex-col items-center gap-3.5 sm:flex-row">
              <Link
                href="/downloads"
                className="inline-flex h-11 items-center justify-center gap-2.5 rounded-lg bg-invert-bg px-6 text-sm font-semibold text-invert-fg shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:opacity-95 hover:shadow-md active:translate-y-0 active:scale-[0.98]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download FAST File Explorer</span>
              </Link>

              <Link
                href="/docs/user"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-line-strong bg-bg-raised px-5 text-sm font-semibold text-ink transition-all duration-200 hover:-translate-y-0.5 hover:border-accent hover:bg-accent-soft active:translate-y-0 active:scale-[0.98]"
              >
                <BookOpen className="h-4 w-4 text-accent-ink" aria-hidden="true" />
                <span>Read User Guide</span>
              </Link>
            </div>
          </div>

          {/* Interactive Replica of the Real FAST File Explorer UI */}
          <div className="fast-fade-up-4 mt-20 sm:mt-28 lg:mt-32">
            <ExplorerShowcase />
          </div>

          {/* Friendly Key Highlights Strip */}
          <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
            <div className="fast-card p-4 sm:p-5">
              <p className="text-xs font-semibold text-accent-ink">Instant Search</p>
              <p className="mt-1 font-display text-xl font-bold text-ink-strong">
                Find As You Type
              </p>
              <p className="mt-1 text-xs text-muted">
                Search across drives or inside folders without waiting for results.
              </p>
            </div>
            <div className="fast-card p-4 sm:p-5">
              <p className="text-xs font-semibold text-accent-ink">File Transfers</p>
              <p className="mt-1 font-display text-xl font-bold text-ink-strong">
                Pause &amp; Resume
              </p>
              <p className="mt-1 text-xs text-muted">
                Full speed graphs, time estimates, and safe conflict handling.
              </p>
            </div>
            <div className="fast-card p-4 sm:p-5">
              <p className="text-xs font-semibold text-accent-ink">Customization</p>
              <p className="mt-1 font-display text-xl font-bold text-ink-strong">
                40+ Built-in Looks
              </p>
              <p className="mt-1 text-xs text-muted">
                Switch between Windows, macOS, and Linux styles or add your own CSS.
              </p>
            </div>
            <div className="fast-card p-4 sm:p-5">
              <p className="text-xs font-semibold text-accent-ink">Latest Release</p>
              <p className="mt-1 font-display text-xl font-bold text-ink-strong">
                {latest ? latest.tagName : "Always Fresh"}
              </p>
              <p className="mt-1 text-xs text-muted">
                Synced directly from GitHub Releases for instant one-click download.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES GRID */}
      <section className="border-b border-line bg-bg py-16 md:py-22">
        <div className="mx-auto max-w-[1280px] px-5 md:px-8">
          <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="hud-label text-accent-ink">What It Does</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink-strong sm:text-4xl">
                Everything you expect from a modern file manager
              </h2>
            </div>
            <Link
              href="/docs/user"
              className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-bg-raised px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-accent hover:bg-accent-soft"
            >
              <span>Browse User Guide</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {EVERYDAY_FEATURES.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.num}
                  href={item.href}
                  className="fast-card group relative flex h-full flex-col overflow-hidden p-6"
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-accent transition-transform duration-300 group-hover:scale-x-100"
                  />

                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-accent-soft text-accent-ink">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-[11px] font-medium text-faint">
                      {item.num} • {item.tag}
                    </span>
                  </div>

                  <h3 className="mt-5 font-display text-xl font-bold tracking-tight text-ink-strong">
                    {item.title}
                  </h3>

                  <p className="mt-2.5 text-sm leading-relaxed text-muted">
                    {item.summary}
                  </p>

                  <div className="mt-5 flex flex-wrap gap-1.5">
                    {item.highlights.map((tag) => (
                      <span
                        key={tag}
                        className="rounded border border-line bg-bg-sunken px-2 py-0.5 text-[11px] font-medium text-muted"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  <span className="mt-auto flex items-center gap-1.5 pt-6 text-xs font-semibold text-accent-ink group-hover:underline">
                    <span>Learn More</span>
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* THREE DOCUMENTATION TRACKS */}
      <section className="border-b border-line bg-bg-sunken/40 py-16 md:py-22">
        <div className="mx-auto max-w-[1280px] px-5 md:px-8">
          <div className="mb-10">
            <p className="hud-label text-accent-ink">Documentation</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink-strong sm:text-4xl">
              Guides for everyone—from first launch to deep internals
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {DOC_TRACKS.map((track) => {
              const Icon = track.icon;
              return (
                <div key={track.href} className="fast-card flex flex-col p-6 md:p-7">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-accent-ink">
                      {track.badge}
                    </span>
                    <Icon className="h-4 w-4 text-muted" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 font-display text-2xl font-bold tracking-tight text-ink-strong">
                    {track.title}
                  </h3>
                  <p className="mt-1.5 text-sm font-medium text-ink">{track.subtitle}</p>
                  <p className="mt-3 text-sm leading-relaxed text-muted">{track.description}</p>
                  <div className="mt-auto pt-7">
                    <Link
                      href={track.href}
                      className="group inline-flex items-center gap-2 rounded-lg bg-invert-bg px-4 py-2 text-xs font-semibold text-invert-fg transition-all duration-200 hover:-translate-y-0.5 hover:opacity-95 active:translate-y-0 active:scale-[0.98]"
                    >
                      <span>{track.cta}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* EXTRA EVERYDAY CONVENIENCES */}
      <section className="bg-bg py-14">
        <div className="mx-auto max-w-[1280px] px-5 md:px-8">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="fast-card p-6">
              <div className="flex items-center gap-2.5 text-ink-strong">
                <ShieldCheck className="h-4 w-4 text-accent-ink" />
                <h3 className="font-display text-sm font-bold">Passcode Locks &amp; Undo</h3>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-muted">
                Lock private folders with a passcode, guard permanent deletes, and undo accidental
                renames, moves, or deletions with <code className="font-mono">Ctrl+Z</code>.
              </p>
            </div>
            <div className="fast-card p-6">
              <div className="flex items-center gap-2.5 text-ink-strong">
                <HardDrive className="h-4 w-4 text-accent-ink" />
                <h3 className="font-display text-sm font-bold">Automated Backups &amp; Cleanup</h3>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-muted">
                Set up scheduled folder syncs, automatic Downloads cleanup, or camera card imports
                that run quietly in the background.
              </p>
            </div>
            <div className="fast-card p-6">
              <div className="flex items-center gap-2.5 text-ink-strong">
                <Download className="h-4 w-4 text-accent-ink" />
                <h3 className="font-display text-sm font-bold">Direct, Hassle-Free Downloads</h3>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-muted">
                No accounts, subscriptions, or redirect hoops—download the latest release for your
                device directly from this site.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
