import type { Metadata } from "next";
import { fetchReleases } from "@/lib/releases";
import { absoluteUrl, SITE } from "@/lib/site";
import { ReleaseMatrix } from "@/components/ReleaseMatrix";
import { PastReleasesSection } from "@/components/PastReleasesSection";
import { CodeBlock } from "@/components/CodeBlock";

export const metadata: Metadata = {
  title: "Downloads — Windows, macOS, Linux, Android & iOS Installers",
  description:
    "Download the latest release of FAST File Explorer directly. Automatically detects your device and offers Windows x86-64/ARM64, macOS Intel/Apple Silicon, Linux, Android, and iOS installers.",
  alternates: {
    canonical: absoluteUrl("/downloads"),
  },
  openGraph: {
    title: `Download ${SITE.name}`,
    description:
      "Direct installer downloads synced live with GitHub Releases for Windows, macOS, Linux, Android, and iOS.",
    url: absoluteUrl("/downloads"),
  },
};

export default async function DownloadsPage() {
  const releases = await fetchReleases({ limit: 100 });
  const latest = releases.find((r) => !r.prerelease) ?? releases[0] ?? null;

  return (
    <div className="mx-auto max-w-[1280px] px-5 py-12 md:px-8 md:py-16">
      <div className="border-b border-line pb-8">
        <p className="hud-label text-accent-ink">Direct Installer Downloads</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight text-ink-strong sm:text-5xl">
          Download <span className="text-accent-ink">FAST File Explorer</span>
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
          We detect your device automatically for the fastest setup, or you can pick your exact
          operating system, processor, and installer format below. Every download streams directly
          from the latest GitHub release.
        </p>
      </div>

      <section className="py-8" aria-label="Download selector and platform packages">
        <ReleaseMatrix initialReleases={releases} />
      </section>

      {/* Platform Notes & SHA-256 Verification */}
      <section className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="fast-card p-6 md:p-8">
          <p className="hud-label text-faint">Optional Verification</p>
          <h2 className="mt-2 font-display text-2xl font-bold text-ink-strong">
            Verify your download’s SHA-256
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Every release includes a SHA-256 checksum if you want to verify the file before running
            it:
          </p>
          <CodeBlock
            language="powershell"
            title="Windows SHA-256 check"
            code={`Get-FileHash .\\FAST.File.Explorer_${latest?.version || "39.17"}.0_x64-setup.exe -Algorithm SHA256`}
          />
          <CodeBlock
            language="bash"
            title="macOS & Linux SHA-256 check"
            code={`shasum -a 256 FAST.File.Explorer_${latest?.version || "42.3.0"}_aarch64.dmg\nsha256sum FAST.File.Explorer_${latest?.version || "42.3.0"}_amd64.AppImage`}
          />
        </div>

        <div className="fast-card p-6 md:p-8">
          <p className="hud-label text-faint">Helpful Install Tips</p>
          <h2 className="mt-2 font-display text-2xl font-bold text-ink-strong">
            First-run platform notes
          </h2>
          <ul className="mt-4 space-y-4 text-sm leading-relaxed text-muted">
            <li>
              <strong className="text-ink-strong">Windows (.exe vs .msi):</strong> Choose{" "}
              <code className="font-mono text-ink">.exe</code> for personal PCs (includes clean
              uninstaller hooks), or <code className="font-mono text-ink">.msi</code> for managed
              deployments.
            </li>
            <li>
              <strong className="text-ink-strong">macOS (.dmg):</strong> Choose{" "}
              <code className="font-mono text-ink">Apple Silicon (aarch64)</code> for M1–M4 Macs or{" "}
              <code className="font-mono text-ink">Intel (x64)</code> for Intel-based Macs, then drag the
              app to <code className="font-mono text-ink">Applications</code>.
            </li>
            <li>
              <strong className="text-ink-strong">Linux (AppImage / .deb / .rpm):</strong>{" "}
              AppImage runs without installation (mark executable with{" "}
              <code className="font-mono text-ink">chmod +x</code>). For phone MTP browsing install{" "}
              <code className="font-mono text-ink">gvfs-mtp</code>.
            </li>
            <li>
              <strong className="text-ink-strong">Android &amp; iOS:</strong> Android requires
              Android 7+ and <em>All Files Access</em>. The iOS{" "}
              <code className="font-mono text-ink">.ipa</code> is unsigned and installs via AltStore
              or Sideloadly.
            </li>
          </ul>
        </div>
      </section>

      <PastReleasesSection initialReleases={releases} />
    </div>
  );
}
