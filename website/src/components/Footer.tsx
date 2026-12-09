import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { assetPath, SITE } from "@/lib/site";

export function Footer({ latestTag }: { latestTag?: string }) {
  return (
    <footer className="border-t border-line bg-bg-sunken/70">
      <div className="mx-auto max-w-[1280px] px-5 py-12 md:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <img src={assetPath("/brand/fast-icon.png")} alt="" width={24} height={24} className="h-6 w-6 rounded" />
              <span className="font-display text-base font-bold tracking-tight text-ink-strong">
                FAST File Explorer
              </span>
            </div>
            <p className="text-sm leading-relaxed text-muted">
              Multi-threaded Rust file manager with isolated I/O pools, adaptive transfers,
              SFTP/WebDAV/MTP, and OS-native styling.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="fast-pill">{SITE.license}</span>
              {latestTag && <span className="fast-pill text-accent-ink">{latestTag}</span>}
            </div>
          </div>

          <div>
            <p className="hud-label text-faint">Downloads</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/downloads" className="text-muted transition-colors hover:text-ink-strong">
                  All Releases &amp; Installers
                </Link>
              </li>
              <li>
                <Link href="/downloads#windows" className="text-muted transition-colors hover:text-ink-strong">
                  Windows (.exe / .msi)
                </Link>
              </li>
              <li>
                <Link href="/downloads#macos" className="text-muted transition-colors hover:text-ink-strong">
                  macOS (.dmg)
                </Link>
              </li>
              <li>
                <Link href="/downloads#linux" className="text-muted transition-colors hover:text-ink-strong">
                  Linux (.AppImage / .deb / .rpm)
                </Link>
              </li>
              <li>
                <Link href="/downloads#mobile" className="text-muted transition-colors hover:text-ink-strong">
                  Android (.apk) &amp; iOS (.ipa)
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="hud-label text-faint">Documentation</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/docs" className="text-muted transition-colors hover:text-ink-strong">
                  Documentation Hub
                </Link>
              </li>
              <li>
                <Link href="/docs/user" className="text-muted transition-colors hover:text-ink-strong">
                  User Guide
                </Link>
              </li>
              <li>
                <Link href="/docs/developer" className="text-muted transition-colors hover:text-ink-strong">
                  Developer &amp; Architecture Docs
                </Link>
              </li>
              <li>
                <Link href="/docs/styling" className="text-muted transition-colors hover:text-ink-strong">
                  Element &amp; Styling Guide
                </Link>
              </li>
              <li>
                <Link href="/docs/developer#ipc-reference" className="text-muted transition-colors hover:text-ink-strong">
                  Tauri IPC Command Reference
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="hud-label text-faint">Project</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a
                  href={SITE.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-1 text-muted transition-colors hover:text-ink-strong"
                >
                  <span>GitHub Repository</span>
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
              </li>
              <li>
                <a
                  href={SITE.authorUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-1 text-muted transition-colors hover:text-ink-strong"
                >
                  <span>{SITE.authorName}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
              </li>
              <li>
                <a
                  href={SITE.authorGithub}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-1 text-muted transition-colors hover:text-ink-strong"
                >
                  <span>Author GitHub</span>
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
              </li>
              <li>
                <a
                  href={SITE.licenseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-1 text-muted transition-colors hover:text-ink-strong"
                >
                  <span>License (GPL-3.0)</span>
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-line pt-6 text-xs text-faint sm:flex-row sm:items-center">
          <p className="font-mono">FAST File Explorer • Rust + Tauri 2 + React 19</p>
          <p className="font-mono">Direct release streaming • Zero GitHub redirects</p>
        </div>
      </div>
    </footer>
  );
}
