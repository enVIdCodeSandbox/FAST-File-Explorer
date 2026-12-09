"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Download, Menu, X } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { assetPath, SITE } from "@/lib/site";
import { fetchReleasesClient } from "@/lib/releases-client";

const NAV_LINKS = [
  { href: "/", label: "Overview" },
  { href: "/downloads", label: "Downloads" },
  { href: "/docs/user", label: "User Guide" },
  { href: "/docs/developer", label: "Developer Docs" },
  { href: "/docs/styling", label: "Styling Guide" },
  { href: "/docs", label: "All Docs" },
];

export function Navbar({ latestTag }: { latestTag?: string }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [liveTag, setLiveTag] = useState(latestTag);

  useEffect(() => {
    let alive = true;
    void fetchReleasesClient(1)
      .then((list) => {
        if (alive && list[0]?.tagName) setLiveTag(list[0].tagName);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/docs") return pathname === "/docs";
    return pathname.startsWith(href);
  };

  return (
    <header
      id="site-nav"
      className="sticky top-0 left-0 z-50 w-full border-b border-line bg-bg/85 backdrop-blur-md"
    >
      <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-4 px-5 md:px-8">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="group flex items-center gap-2.5 transition-opacity hover:opacity-90"
            aria-label="FAST File Explorer Home"
          >
            <img
              src={assetPath("/brand/fast-icon.png")}
              alt=""
              width={24}
              height={24}
              className="h-6 w-6 rounded object-contain transition-transform duration-200 group-hover:scale-105"
            />
            <span className="font-display text-sm font-bold tracking-tight text-ink-strong">
              FAST File Explorer
            </span>
            {liveTag && (
              <span className="hidden rounded border border-line bg-bg-raised px-1.5 py-0.5 font-mono text-[10px] font-semibold text-accent-ink sm:inline-block">
                {liveTag}
              </span>
            )}
          </Link>

          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-all duration-150 active:scale-[0.97] ${
                    active
                      ? "bg-accent-soft text-accent-ink"
                      : "text-muted hover:bg-bg-raised hover:text-ink-strong"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={SITE.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="View source on GitHub"
            title="GitHub Repository"
            className="hidden h-9 w-9 items-center justify-center rounded-lg border border-line bg-bg-raised text-muted transition-all duration-150 hover:-translate-y-0.5 hover:border-line-strong hover:text-ink-strong active:translate-y-0 active:scale-95 md:inline-flex"
          >
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="h-4 w-4">
              <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
            </svg>
          </a>

          <ThemeToggle />

          <Link
            href="/downloads"
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-invert-bg px-4 text-xs font-semibold text-invert-fg transition-all duration-150 hover:-translate-y-0.5 hover:opacity-95 active:translate-y-0 active:scale-[0.97]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-bg-raised text-muted transition-colors hover:text-ink-strong lg:hidden"
          >
            <span className="sr-only">Toggle navigation menu</span>
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          id="mobile-nav"
          aria-label="Mobile navigation"
          className="fast-slide-down border-t border-line bg-bg-raised px-5 py-3 lg:hidden"
        >
          <ul className="grid grid-cols-2 gap-1.5">
            {NAV_LINKS.map((item, idx) => {
              const active = isActive(item.href);
              return (
                <li
                  key={item.href}
                  style={{ animationDelay: `${idx * 25}ms` }}
                  className="fast-stagger-item"
                >
                  <Link
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`block rounded-md px-3 py-2 text-xs font-medium ${
                      active
                        ? "bg-accent-soft text-accent-ink"
                        : "text-muted hover:bg-bg hover:text-ink-strong"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </header>
  );
}
