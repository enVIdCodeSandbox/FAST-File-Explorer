"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, BookOpen, FileCode2, Palette, LayoutGrid } from "lucide-react";

export interface TocSection {
  id: string;
  label: string;
}

const TRACKS = [
  { href: "/docs", label: "Overview", icon: LayoutGrid },
  { href: "/docs/user", label: "User Guide", icon: BookOpen },
  { href: "/docs/developer", label: "Developer Docs", icon: FileCode2 },
  { href: "/docs/styling", label: "Styling Guide", icon: Palette },
];

export function DocsShell({
  trackTitle,
  sections,
  children,
}: {
  trackTitle: string;
  sections: TocSection[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [filter, setFilter] = useState("");

  const filteredSections = sections.filter((s) =>
    s.label.toLowerCase().includes(filter.trim().toLowerCase())
  );

  return (
    <div className="mx-auto max-w-[1280px] px-5 py-6 md:px-8">
      {/* Top Track Switcher Bar */}
      <div className="mb-6 grid grid-cols-2 gap-2 rounded-xl border border-line bg-bg-raised p-1.5 sm:grid-cols-4">
        {TRACKS.map((track) => {
          const active = pathname === track.href;
          const Icon = track.icon;
          return (
            <Link
              key={track.href}
              href={track.href}
              className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all duration-150 active:scale-[0.98] ${
                active
                  ? "bg-accent-soft text-accent-ink"
                  : "text-muted hover:bg-bg hover:text-ink-strong"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{track.label}</span>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sticky Left Sidebar */}
        <aside className="lg:col-span-3">
          <div className="fast-card p-4 lg:sticky lg:top-20">
            <p className="hud-label text-accent-ink">{trackTitle}</p>

            {sections.length > 0 && (
              <>
                <div className="mt-3 flex items-center gap-2 rounded-lg border border-line bg-bg px-2.5 py-1.5 focus-within:border-accent">
                  <Search className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                  <input
                    type="search"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    placeholder="Filter sections..."
                    aria-label="Filter documentation sections"
                    className="w-full bg-transparent font-mono text-xs text-ink outline-none placeholder:text-faint"
                  />
                </div>

                <nav aria-label="On this page" className="mt-4 max-h-[65vh] overflow-y-auto pr-1">
                  <ul className="space-y-1">
                    {filteredSections.map((sec, idx) => (
                      <li key={sec.id}>
                        <a
                          href={`#${sec.id}`}
                          className="group flex items-baseline gap-2 rounded-md px-2.5 py-1.5 text-xs text-muted transition-all duration-150 hover:translate-x-0.5 hover:bg-accent-soft hover:text-ink-strong"
                        >
                          <span className="font-mono text-[10px] text-faint">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <span className="leading-snug">{sec.label}</span>
                        </a>
                      </li>
                    ))}
                    {filteredSections.length === 0 && (
                      <li className="px-2 py-2 font-mono text-[11px] text-faint">
                        No matching sections.
                      </li>
                    )}
                  </ul>
                </nav>
              </>
            )}
          </div>
        </aside>

        {/* Main Documentation Content */}
        <article className="fast-card min-w-0 p-6 sm:p-10 lg:col-span-9">{children}</article>
      </div>
    </div>
  );
}
