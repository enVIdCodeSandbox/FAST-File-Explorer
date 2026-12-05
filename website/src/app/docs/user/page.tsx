import type { Metadata } from "next";
import Link from "next/link";
import { DocsShell } from "@/components/DocsShell";
import { CodeBlock } from "@/components/CodeBlock";
import { absoluteUrl, SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "User Guide — Everyday Manual",
  description:
    "Simple, clear documentation for FAST File Explorer users: tabs, split view, selection, transfers, search, archives, F3 viewer, Smart Clear, remote servers, phones, tasks, and shortcuts.",
  alternates: { canonical: absoluteUrl("/docs/user") },
};

const SECTIONS = [
  { id: "getting-around", label: "Getting Around & Tabs" },
  { id: "split-and-miller", label: "Split View & Miller Columns" },
  { id: "selecting-and-dnd", label: "Selecting, Drag & Clipboard" },
  { id: "transfers", label: "Transfers, Queue & Conflicts" },
  { id: "deleting-undo", label: "Recycle Bin, Locks & Undo" },
  { id: "search-and-columns", label: "Instant Search & 140+ Columns" },
  { id: "archives-and-viewer", label: "Archives, F3 Viewer & Tools" },
  { id: "disk-usage-smart-clear", label: "Disk Usage & Smart Clear" },
  { id: "remote-and-devices", label: "Servers, Phones & Sharing" },
  { id: "terminal-and-tasks", label: "Terminal & Automated Tasks" },
  { id: "shortcuts", label: "Keyboard & Mouse Shortcuts" },
];

export default function UserDocsPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: `${SITE.name} User Guide`,
    description: metadata.description,
    url: absoluteUrl("/docs/user"),
    author: { "@type": "Person", name: SITE.authorName },
  };

  return (
    <DocsShell trackTitle="User Guide (Track A)" sections={SECTIONS}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="border-b border-line pb-8">
        <p className="hud-label text-accent-ink">Track A // Everyday Manual</p>
        <h1 className="mt-3 font-display text-4xl font-extrabold tracking-[-0.03em] text-ink-strong sm:text-5xl">
          User Guide
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted">
          Everything you need to navigate folders, copy files at full drive speed, inspect
          archives, connect servers or phones, and stay organized—explained simply without jargon.
        </p>
      </div>

      <div className="fast-doc-prose mt-10 space-y-14">
        {/* 01 */}
        <section id="getting-around">
          <h2 className="font-display text-2xl font-bold text-ink-strong">
            1. Getting Around, Tabs &amp; Navigation Pane
          </h2>
          <div className="mt-4 space-y-3">
            <p>
              <strong className="text-ink">Tabs &amp; Tab Groups:</strong> Press{" "}
              <kbd className="border border-line bg-bg-sunken px-1.5 py-0.5 font-mono text-xs text-ink">Ctrl+T</kbd>{" "}
              to open a tab,{" "}
              <kbd className="border border-line bg-bg-sunken px-1.5 py-0.5 font-mono text-xs text-ink">Ctrl+W</kbd>{" "}
              to close it, and{" "}
              <kbd className="border border-line bg-bg-sunken px-1.5 py-0.5 font-mono text-xs text-ink">Ctrl+Shift+T</kbd>{" "}
              to reopen the last closed tab (the last 25 are remembered with full Back/Forward history).
              Drag a tab out of the strip to detach it into its own window, or drop it onto another
              window&rsquo;s tab bar. Tabs can also be grouped with custom names and colors—click a
              group chip to collapse it or drag the chip to move the whole group at once.
            </p>
            <p>
              <strong className="text-ink">Address Bar &amp; Quick Shells:</strong> Click the
              breadcrumbs (or press <code className="font-mono text-ink">Ctrl+L</code> /{" "}
              <code className="font-mono text-ink">Alt+D</code> /{" "}
              <code className="font-mono text-ink">F4</code>) to type any path, environment variable
              (<code className="font-mono text-ink">%USERPROFILE%</code>,{" "}
              <code className="font-mono text-ink">~</code>), or special location (
              <code className="font-mono text-ink">fast://home</code>,{" "}
              <code className="font-mono text-ink">fast://thispc</code>,{" "}
              <code className="font-mono text-ink">fast://trash</code>). You can also type{" "}
              <code className="font-mono text-ink">cmd</code>,{" "}
              <code className="font-mono text-ink">powershell</code>,{" "}
              <code className="font-mono text-ink">pwsh</code>,{" "}
              <code className="font-mono text-ink">wt</code>,{" "}
              <code className="font-mono text-ink">wsl</code>, or{" "}
              <code className="font-mono text-ink">bash</code> directly into the address bar to
              launch a terminal in that exact folder.
            </p>
            <p>
              <strong className="text-ink">Navigation Pane (Ctrl+B):</strong> Contains{" "}
              <em>Frequently used</em>, <em>Recents</em>, <em>Pinned</em>, <em>Drives</em>,{" "}
              <em>Phones &amp; Cameras</em>, and <em>Servers</em>. Drag any section heading to
              reorder sections, drag folders onto <em>Pinned</em> to pin them, or drag{" "}
              <em>Home / This PC / Recycle Bin / Disk Usage / Smart Clear</em> into any section.
              Right-click any icon to swap it for another built-in glyph, an icon from 13 downloadable
              icon packs, or your own image.
            </p>
          </div>
        </section>

        {/* 02 */}
        <section id="split-and-miller">
          <h2 className="font-display text-2xl font-bold text-ink-strong">
            2. Split View (Up to 8 Panes) &amp; Miller Columns
          </h2>
          <div className="mt-4 space-y-3">
            <p>
              Drag any tab down into the file area to split the window side-by-side, stacked, or in
              a multi-pane grid—up to <strong className="text-ink">8 independent folder panes</strong>{" "}
              in one window. Each pane has its own mini tab bar, address bar, and Copy/Move actions.
              Drop a dragged tab onto <em>Choose tabs…</em> at the bottom to split multiple tabs at
              once using ready-made layout thumbnails.
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong className="text-ink">Pane shortcuts:</strong> <code className="font-mono text-ink">Tab</code>{" "}
                switches focus between panes, <code className="font-mono text-ink">F5</code> copies
                selected items to the previously active pane, and{" "}
                <code className="font-mono text-ink">F6</code> moves them there.
              </li>
              <li>
                <strong className="text-ink">Miller Columns:</strong> Enable from the <em>View</em>{" "}
                menu to browse nested folders column-by-column like macOS Finder, ending with a live
                file preview column.
              </li>
              <li>
                <strong className="text-ink">Folder To-Do Notes:</strong> Open the{" "}
                <code className="font-mono text-ink">…</code> menu &rarr;{" "}
                <em>To-do for this folder</em> to keep a persistent checklist and notes attached to
                any local directory.
              </li>
            </ul>
          </div>
        </section>

        {/* 03 */}
        <section id="selecting-and-dnd">
          <h2 className="font-display text-2xl font-bold text-ink-strong">
            3. Selecting, Drag-and-Drop &amp; Smart Clipboard
          </h2>
          <div className="mt-4 space-y-3">
            <p>
              <strong className="text-ink">Spreadsheet-style Selection:</strong> Click selects one
              item; <code className="font-mono text-ink">Ctrl+Click</code> toggles an item;{" "}
              <code className="font-mono text-ink">Shift+Click</code> selects a range while
              preserving earlier <code className="font-mono text-ink">Ctrl</code> blocks. Drag on
              empty background space to draw a rubber-band selection box (customizable in Settings),
              or turn on <em>Selection checkboxes</em> in Settings &rarr; General.
            </p>
            <p>
              <strong className="text-ink">Numpad Group Selection:</strong> Press Numpad{" "}
              <code className="font-mono text-ink">+</code> to select by wildcard/regex/size/date
              pattern (e.g., <code className="font-mono text-ink">*.jpg; img_??.png | thumb*</code>),
              Numpad <code className="font-mono text-ink">-</code> to deselect, Numpad{" "}
              <code className="font-mono text-ink">*</code> to invert, and Numpad{" "}
              <code className="font-mono text-ink">/</code> to restore your previous selection.
            </p>
            <p>
              <strong className="text-ink">Drag-and-Drop &amp; Cross-App Clipboard:</strong> Dragging
              within the same drive moves; across drives copies (hold{" "}
              <code className="font-mono text-ink">Ctrl</code> to force copy,{" "}
              <code className="font-mono text-ink">Shift</code> to force move). Hover a tab for 700 ms
              while dragging to switch into it. You can drag files straight out of archives or into
              other apps—and copying items from inside an archive, server, or phone automatically
              stages them so other programs can paste them.
            </p>
          </div>
        </section>

        {/* 04 */}
        <section id="transfers">
          <h2 className="font-display text-2xl font-bold text-ink-strong">
            4. Transfers, Queue Control &amp; Conflict Prompts
          </h2>
          <div className="mt-4 space-y-3">
            <p>
              Copies, moves, deletes, and archive operations appear as live cards at the bottom of
              the window showing bytes/s, files/s, a live speed graph, and an adaptive ETA that
              transitions from <em>Rough estimate</em> to <em>Estimate settled</em>.
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong className="text-ink">Start Copying Before Counting Ends:</strong> Big folders
                begin transferring after 500 ms instead of stalling for minutes while counting files.
              </li>
              <li>
                <strong className="text-ink">Spinning HDD Protection:</strong> Two simultaneous
                transfers hitting the same mechanical hard drive automatically take turns to prevent
                head-thrashing (click <em>Start now</em> to override). SSDs and network shares run
                concurrently.
              </li>
              <li>
                <strong className="text-ink">Per-Job Controls:</strong> Expand Transfers to adjust
                individual speed limits (KB/s), priority (Low / Normal / High), or max run time. If a
                network share hangs, click <em>Cancel</em> then <em>Force stop</em> (or{" "}
                <code className="font-mono text-ink">Shift+Click ✕</code>).
              </li>
              <li>
                <strong className="text-ink">When a File Already Exists:</strong> Choose{" "}
                <em>Replace</em>, <em>Skip</em>, <em>Replace all</em>, <em>Skip all</em>, or{" "}
                <em>Keep both</em> (<code className="font-mono text-ink">name (2)</code>) while
                non-conflicting files continue copying in parallel.
              </li>
            </ul>
          </div>
        </section>

        {/* 05 */}
        <section id="deleting-undo">
          <h2 className="font-display text-2xl font-bold text-ink-strong">
            5. Recycle Bin, Undo/Redo, Batch Rename &amp; Locks
          </h2>
          <div className="mt-4 space-y-3">
            <p>
              <strong className="text-ink">Recycle Bin / Trash:</strong> Open{" "}
              <em>Recycle Bin</em> from the sidebar to preview or open deleted files{" "}
              <em>without</em> restoring them, copy them out, or <em>Put back</em> to their original
              folder. Turn on <em>Password for deleting for good</em> in Settings &rarr; Privacy and
              locks to guard <code className="font-mono text-ink">Shift+Delete</code>, emptying Trash,
              and server/phone deletions.
            </p>
            <p>
              <strong className="text-ink">Full Undo &amp; Redo:</strong>{" "}
              <code className="font-mono text-ink">Ctrl+Z</code> reverses renames, new folders/files,
              copies, moves, and non-permanent deletes (<code className="font-mono text-ink">Ctrl+Y</code>{" "}
              or <code className="font-mono text-ink">Ctrl+Shift+Z</code> redoes).
            </p>
            <p>
              <strong className="text-ink">Batch Rename (F2 on 2+ items):</strong> Preview every
              rename live using templates (<code className="font-mono text-ink">{"{name}"}</code>,{" "}
              <code className="font-mono text-ink">{"{n}"}</code>,{" "}
              <code className="font-mono text-ink">{"{date}"}</code>), Find/Replace, counter start &amp;
              zero-padding, and case transforms. Swaps like <code className="font-mono text-ink">1&rarr;2, 2&rarr;3</code>{" "}
              execute safely through temporary names and undo with one <code className="font-mono text-ink">Ctrl+Z</code>.
            </p>
            <p>
              <strong className="text-ink">Folder &amp; Drive Passcode Locks:</strong> Right-click
              any folder or drive &rarr; <em>Lock with passcode…</em> to hide its contents inside
              FAST File Explorer behind an Argon2id passcode screen with automatic relock timeouts.
              <em>Note: This is an in-app privacy screen, not filesystem encryption.</em>
            </p>
          </div>
        </section>

        {/* 06 */}
        <section id="search-and-columns">
          <h2 className="font-display text-2xl font-bold text-ink-strong">
            6. Instant Search, 140+ Details Columns &amp; Live File Tracking
          </h2>
          <div className="mt-4 space-y-3">
            <p>
              Results stream immediately as you type using the background index plus live scanning
              for any unindexed locations:
            </p>
            <CodeBlock
              language="query"
              title="Search filter syntax"
              code={`ext:png                         # Match files by extension
type:image                       # Match category (image, video, audio, doc, code, archive)
size:>10mb                       # Size filters (>, <, >=, <= with kb, mb, gb)
report*.pdf ext:pdf              # Wildcards + extension filters combined`}
            />
            <p>
              Use <code className="font-mono text-ink">Ctrl+F</code> to search the current folder
              level, <code className="font-mono text-ink">Ctrl+Shift+F</code> to search everywhere,
              and <code className="font-mono text-ink">Ctrl+R then F</code> to search the current
              folder recursively.
            </p>
            <p>
              <strong className="text-ink">140+ Details Columns:</strong> Right-click any column
              header &rarr; <em>More…</em> (or <em>View &rarr; Choose details…</em>) to add EXIF
              camera specs, audio BPM/bitrate/artist, video codecs/FPS, PDF/Office page counts,
              PE/ELF architecture, line counts, or live SHA-256/MD5/CRC-32 checksums. Click any
              column funnel icon to filter by exact values or size/date buckets.
            </p>
          </div>
        </section>

        {/* 07 */}
        <section id="archives-and-viewer">
          <h2 className="font-display text-2xl font-bold text-ink-strong">
            7. Archives, F3 File Viewer &amp; Built-in File Tools
          </h2>
          <div className="mt-4 space-y-3">
            <p>
              <strong className="text-ink">Browse &amp; Edit Archives Like Folders:</strong>{" "}
              Double-click <code className="font-mono text-ink">.zip</code>,{" "}
              <code className="font-mono text-ink">.7z</code>,{" "}
              <code className="font-mono text-ink">.tar</code>,{" "}
              <code className="font-mono text-ink">.tar.gz</code>,{" "}
              <code className="font-mono text-ink">.tar.bz2</code>,{" "}
              <code className="font-mono text-ink">.tar.xz</code>,{" "}
              <code className="font-mono text-ink">.rar</code>,{" "}
              <code className="font-mono text-ink">.cab</code>, or{" "}
              <code className="font-mono text-ink">.iso</code> to open them inside the same window
              (<code className="font-mono text-ink">archive://...</code>). You can paste, drag,
              rename, create folders, or delete inside <code className="font-mono text-ink">zip</code>,{" "}
              <code className="font-mono text-ink">tar</code>, and (with 7-Zip/WinRAR/bsdtar) other
              archive formats—safely rewritten atomically.
            </p>
            <p>
              <strong className="text-ink">F3 Viewer &amp; Quick Look (Space):</strong> Press{" "}
              <code className="font-mono text-ink">F3</code> on any size file (even multi-gigabyte
              logs) to view only the visible slice in <strong>Text (T)</strong>,{" "}
              <strong>Hex (H)</strong>, <strong>Binary (B)</strong>, or <strong>Preview (I)</strong>{" "}
              mode with <code className="font-mono text-ink">Ctrl+F</code> byte/text search and{" "}
              <code className="font-mono text-ink">Ctrl+G</code> offset jump.
            </p>
            <p>
              <strong className="text-ink">Built-in File Tools (Alt+F7 / … menu):</strong> Compare
              files side-by-side, compare &amp; synchronize two folders (or folder vs. archive), find
              exact SHA-256 duplicates, split/combine large files with <code className="font-mono text-ink">.crc</code>{" "}
              verification, encode/decode Base64/UUE/XXE, batch convert images (JPEG/PNG/WebP/BMP/GIF),
              and regex-grep inside documents and <code className="font-mono text-ink">.zip/.docx/.xlsx/.apk</code> files.
            </p>
          </div>
        </section>

        {/* 08 */}
        <section id="disk-usage-smart-clear">
          <h2 className="font-display text-2xl font-bold text-ink-strong">
            8. Disk Usage Treemap &amp; Smart Clear
          </h2>
          <div className="mt-4 space-y-3">
            <p>
              <strong className="text-ink">Analyze Disk Usage:</strong> Right-click any drive or
              folder &rarr; <em>Analyze disk usage</em> to render an interactive nested WinDirStat
              treemap colored by file type alongside a largest-files table and live drive MB/s and
              files/s scan telemetry.
            </p>
            <p>
              <strong className="text-ink">Smart Clear:</strong> Safely reclaims disk space across 11
              ranked groups—starting with temp files, app caches, thumbnails, Trash, and unfinished
              <code className="font-mono text-ink">.crdownload/.part</code> files, and optionally
              scanning old logs, stale <code className="font-mono text-ink">node_modules</code>/
              <code className="font-mono text-ink">target</code> build folders (untouched 6+ months),
              and exact duplicate files. Use the target-space slider to select the safest items first.
            </p>
          </div>
        </section>

        {/* 09 */}
        <section id="remote-and-devices">
          <h2 className="font-display text-2xl font-bold text-ink-strong">
            9. Remote Servers, Phones (MTP) &amp; Temporary Share Links
          </h2>
          <div className="mt-4 space-y-3">
            <p>
              <strong className="text-ink">Connect Servers:</strong> Browse, upload, download, and
              manage <strong className="text-ink">SFTP/SSH</strong> (password or key + TOFU
              fingerprint check), <strong className="text-ink">FTP</strong> (with automatic{" "}
              <code className="font-mono text-ink">.fastpart</code> resume), and{" "}
              <strong className="text-ink">WebDAV</strong> servers directly as tabs—with optional
              SOCKS4/5 or HTTP CONNECT proxy support.
            </p>
            <p>
              <strong className="text-ink">Phones &amp; Cameras:</strong> Plug in an Android phone
              over USB (set to <em>File transfer</em>) to browse its storage natively inside FAST
              File Explorer (<code className="font-mono text-ink">mtp://</code> on Windows/macOS,
              GVFS on Linux) with photo/video previews.
            </p>
            <p>
              <strong className="text-ink">Share &rarr; Temporary Download Link:</strong> Right-click
              any file &rarr; <em>Share</em> to serve it over LAN HTTP with a random 128-bit secret
              URL, expiry timer, and max download count—or toggle <em>Anyone with the link (internet)</em>{" "}
              to spin up an automatic HTTPS tunnel via <code className="font-mono text-ink">cloudflared</code>.
            </p>
          </div>
        </section>

        {/* 10 */}
        <section id="terminal-and-tasks">
          <h2 className="font-display text-2xl font-bold text-ink-strong">
            10. Built-in Terminal &amp; Automated Tasks
          </h2>
          <div className="mt-4 space-y-3">
            <p>
              <strong className="text-ink">Built-in Terminal (Ctrl+`):</strong> Dockable top,
              bottom, left, right, floating, or dragged out into its own themed window. Shells run in
              a background helper so running commands survive closing the main app and restore their
              scrollback on reopen.
            </p>
            <p>
              <strong className="text-ink">Automated Tasks:</strong> Schedule recurring backups,
              mirroring, old-download pruning, or card-import workflows triggered on a cron schedule,
              interval, app startup, folder quiet-period, or USB drive connection—complete with dry-run
              <em>Preview</em>, retry/sleep handling, and run statistics.
            </p>
          </div>
        </section>

        {/* 11 */}
        <section id="shortcuts">
          <h2 className="font-display text-2xl font-bold text-ink-strong">
            11. Essential Keyboard &amp; Mouse Shortcuts
          </h2>
          <p className="mt-2">
            Every shortcut below is rebindable or toggleable in{" "}
            <strong className="text-ink">Settings &rarr; Advanced &rarr; Keyboard and mouse</strong>.
          </p>
          <div className="mt-4 overflow-x-auto border border-line">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-line bg-bg-sunken font-mono uppercase tracking-[0.08em] text-muted">
                  <th className="px-4 py-2.5">Shortcut</th>
                  <th className="px-4 py-2.5">Action</th>
                  <th className="px-4 py-2.5">Shortcut</th>
                  <th className="px-4 py-2.5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line font-mono">
                <tr>
                  <td className="px-4 py-2 font-bold text-ink">Ctrl+T / Ctrl+W</td>
                  <td className="px-4 py-2">New tab / Close tab</td>
                  <td className="px-4 py-2 font-bold text-ink">Ctrl+Shift+T</td>
                  <td className="px-4 py-2">Reopen closed tab</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-bold text-ink">Ctrl+1..8 / Ctrl+9</td>
                  <td className="px-4 py-2">Jump to tab N / last tab</td>
                  <td className="px-4 py-2 font-bold text-ink">Ctrl+L / Alt+D / F4</td>
                  <td className="px-4 py-2">Focus address bar</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-bold text-ink">Ctrl+F / Ctrl+Shift+F</td>
                  <td className="px-4 py-2">Search folder / Search all</td>
                  <td className="px-4 py-2 font-bold text-ink">Alt+F7</td>
                  <td className="px-4 py-2">Search inside files</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-bold text-ink">F2</td>
                  <td className="px-4 py-2">Rename / Batch rename (2+)</td>
                  <td className="px-4 py-2 font-bold text-ink">F3 / Space</td>
                  <td className="px-4 py-2">File viewer / Quick Look</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-bold text-ink">Ctrl+B / Alt+P</td>
                  <td className="px-4 py-2">Toggle Sidebar / Details pane</td>
                  <td className="px-4 py-2 font-bold text-ink">Ctrl+` / Ctrl+Shift+;</td>
                  <td className="px-4 py-2">Toggle Terminal / Cmd bar</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-bold text-ink">Ctrl+H / Ctrl+,</td>
                  <td className="px-4 py-2">Hidden files / Settings</td>
                  <td className="px-4 py-2 font-bold text-ink">Mouse4 / Mouse5</td>
                  <td className="px-4 py-2">Back / Forward</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-bold text-ink">Ctrl+Alt+L / F11</td>
                  <td className="px-4 py-2">Edit window layout / Fullscreen</td>
                  <td className="px-4 py-2 font-bold text-ink">Shift+Delete</td>
                  <td className="px-4 py-2">Delete permanently</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mt-8 flex flex-wrap gap-3 border-t border-line pt-6">
            <Link
              href="/docs/developer"
              className="hud-label border border-line-strong bg-invert-bg px-4 py-2.5 text-invert-fg"
            >
              Read Deep Developer Docs &rarr;
            </Link>
            <Link
              href="/docs/styling"
              className="hud-label border border-line-strong bg-bg-raised px-4 py-2.5 text-ink hover:bg-invert-bg hover:text-invert-fg"
            >
              Read Element Styling Guide &rarr;
            </Link>
          </div>
        </section>
      </div>
    </DocsShell>
  );
}
