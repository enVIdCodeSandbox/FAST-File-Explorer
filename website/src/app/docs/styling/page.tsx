import type { Metadata } from "next";
import { DocsShell } from "@/components/DocsShell";
import { CodeBlock } from "@/components/CodeBlock";
import { StylingPlayground } from "@/components/StylingPlayground";
import { BUILTIN_THEMES, CSS_VARIABLES, DATA_HOOKS } from "@/lib/docs-data";
import { absoluteUrl, SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Element & Theme Styling Guide",
  description:
    "Complete CSS theming guide for FAST File Explorer: every UI element class, DOM hierarchy, CSS custom property, data-* hook, 40+ built-in themes, per-area fonts, GPU animations, and live CSS generator.",
  alternates: { canonical: absoluteUrl("/docs/styling") },
};

const SECTIONS = [
  { id: "playground", label: "Interactive Theme Builder" },
  { id: "how-css-loads", label: "How Custom CSS & Imports Work" },
  { id: "dom-anatomy", label: "Element & Class Anatomy (.app Tree)" },
  { id: "css-variables", label: "All CSS Variables (tokens.css)" },
  { id: "data-hooks", label: "All data-* State & OS Hooks" },
  { id: "builtin-themes", label: "40 Built-in Theme Palettes" },
  { id: "fonts-and-animations", label: "Per-Area Fonts & GPU Animations" },
  { id: "recovery", label: "Emergency Theme Recovery" },
];

export default function StylingGuidePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: `${SITE.name} Element & Styling Guide`,
    description: metadata.description,
    url: absoluteUrl("/docs/styling"),
    author: { "@type": "Person", name: SITE.authorName },
  };

  return (
    <DocsShell trackTitle="Styling Guide (Track C)" sections={SECTIONS}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="border-b border-line pb-8">
        <p className="hud-label text-accent-ink">Track C // Theme Authoring &amp; CSS Specification</p>
        <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-ink-strong sm:text-5xl">
          Element &amp; <span className="text-accent-ink">Styling Guide</span>
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted">
          Every pixel of FAST File Explorer is driven by stable CSS custom properties, semantic
          classes, and <code className="font-mono text-ink">data-*</code> hooks. Design your own
          look live below, then paste it straight into{" "}
          <strong className="text-ink">Settings &rarr; Themes</strong>.
        </p>
      </div>

      <div className="fast-doc-prose mt-10 space-y-16">
        {/* 01 PLAYGROUND */}
        <section id="playground">
          <h2 className="font-display text-2xl font-bold text-ink-strong">
            1. Interactive Theme &amp; Element Builder
          </h2>
          <StylingPlayground />
        </section>

        {/* 02 HOW CSS LOADS */}
        <section id="how-css-loads">
          <h2 className="font-display text-2xl font-bold text-ink-strong">
            2. Live Injection, Asset Imports &amp; Security
          </h2>
          <p className="mt-3">
            FAST File Explorer layers styles in deterministic order via{" "}
            <code className="font-mono text-ink">src/useAppearance.ts</code>:
          </p>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5">
            <li>
              <code className="font-mono text-ink">src/styles/tokens.css</code> +{" "}
              <code className="font-mono text-ink">app.css</code> +{" "}
              <code className="font-mono text-ink">shell.css</code> — Base theme variables and layout rules.
            </li>
            <li>
              <code className="font-mono text-ink">#accent-css</code> — Overrides{" "}
              <code className="font-mono text-ink">--accent</code> /{" "}
              <code className="font-mono text-ink">--accent-text</code> if changed from{" "}
              <code className="font-mono text-ink">#4cc2ff</code>.
            </li>
            <li>
              <code className="font-mono text-ink">#imported-css</code> — External{" "}
              <code className="font-mono text-ink">.css</code> files imported into{" "}
              <code className="font-mono text-ink">config/css/</code>, applied in list order and toggleable individually.
            </li>
            <li>
              <code className="font-mono text-ink">#user-css</code> — Live editor in{" "}
              <strong>Settings &rarr; Themes</strong>, applied instantaneously on every keystroke.
            </li>
            <li>
              <code className="font-mono text-ink">#user-animations-css</code> — Injected after built-in motion whenever{" "}
              <code className="font-mono text-ink">:root[data-motion=&quot;on&quot;]</code>.
            </li>
          </ol>
          <p className="mt-3">
            Imported fonts (<code className="font-mono">.ttf/.otf/.woff/.woff2</code>), stylesheets,
            and background pictures are copied into the app&rsquo;s{" "}
            <code className="font-mono">fonts/</code>, <code className="font-mono">css/</code>, and{" "}
            <code className="font-mono">images/</code> subfolders. The Tauri CSP strictly blocks
            remote URLs inside CSS so themes stay offline-safe.
          </p>
        </section>

        {/* 03 DOM ANATOMY */}
        <section id="dom-anatomy">
          <h2 className="font-display text-2xl font-bold text-ink-strong">
            3. Complete Element &amp; Class Anatomy (<code className="font-mono">.app</code> Tree)
          </h2>
          <p className="mt-2">
            These structural class names are guaranteed stable across releases as the official theming
            interface:
          </p>
          <CodeBlock
            language="text"
            title="Stable DOM hierarchy (docs/THEMING.md)"
            code={`.app[data-os="windows|macos|linux"]
├── .tab-bar
│   ├── .tab-group-chip
│   ├── .tab-slot (--group-color set here) -> .tab[data-active][data-grouped]
│   │   ├── .tab-title
│   │   └── .tab-close
│   └── .tab-new
├── .toolbar
│   ├── .nav-buttons
│   ├── .address-bar -> .breadcrumbs -> .crumb-wrap -> .crumb
│   ├── .search-box
│   └── .tool-buttons -> .settings-button
├── .workspace
│   ├── .sidebar -> .side-heading, .side-item[data-active] -> .side-label, .side-sub
│   ├── .content
│   │   ├── .file-view[data-view="details|grid"]
│   │   │   ├── .file-header -> .column-header[data-column][data-sorted]
│   │   │   ├── .file-row / .file-tile [data-selected][data-cut][data-hidden][data-kind="..."]
│   │   │   │   ├── .cell.cell-name -> .file-icon, .file-name
│   │   │   │   └── .cell.cell-date, .cell-type, .cell-size
│   │   │   └── .status-bar -> .status-clipboard
│   │   ├── .home-view -> .pin-card, .simple-row
│   │   ├── .drives-view -> .drive-card[data-offline][data-nearly-full] -> .meter -> .meter-fill, .donut
│   │   ├── .search-view -> .search-summary, .search-row
│   │   └── .analyzer-view -> .treemap, .largest-row
│   └── .details-pane -> .details-preview, .details-title, .details-list
├── .transfers -> .transfer-card[data-phase] -> .meter, .transfer-rate[data-display]
├── .context-menu -> .menu-item[data-menu-id][data-danger], .menu-separator
├── .settings -> .settings-nav, .settings-body -> .setting[data-setting="..."]
├── .dialog
└── .toast`}
          />
        </section>

        {/* 04 CSS VARIABLES */}
        <section id="css-variables">
          <h2 className="font-display text-2xl font-bold text-ink-strong">
            4. CSS Custom Properties Reference
          </h2>
          <div className="mt-4 space-y-6">
            {CSS_VARIABLES.map((group) => (
              <div key={group.category} className="overflow-x-auto border border-line">
                <div className="border-b border-line bg-bg-sunken px-4 py-2.5">
                  <span className="hud-label text-ink">{group.category}</span>
                </div>
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-line bg-bg-raised font-mono text-[10px] uppercase tracking-[0.08em] text-faint">
                      <th className="px-3 py-2">Variable</th>
                      <th className="px-3 py-2">Default / Range</th>
                      <th className="px-3 py-2">Controls</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {group.vars.map((v) => (
                      <tr key={v.name}>
                        <td className="px-3 py-2 font-mono font-bold text-accent-ink">{v.name}</td>
                        <td className="px-3 py-2 font-mono text-ink">{v.defaultVal}</td>
                        <td className="px-3 py-2 text-muted">{v.purpose}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        </section>

        {/* 05 DATA HOOKS */}
        <section id="data-hooks">
          <h2 className="font-display text-2xl font-bold text-ink-strong">
            5. <code className="font-mono">data-*</code> Styling Hooks
          </h2>
          <div className="mt-4 overflow-x-auto border border-line">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-line bg-bg-sunken font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                  <th className="px-3 py-2.5">Selector</th>
                  <th className="px-3 py-2.5">Values</th>
                  <th className="px-3 py-2.5">Purpose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {DATA_HOOKS.map((h) => (
                  <tr key={h.selector}>
                    <td className="px-3 py-2 font-mono font-bold text-accent-ink">{h.selector}</td>
                    <td className="px-3 py-2 font-mono text-ink">{h.values}</td>
                    <td className="px-3 py-2 text-muted">{h.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 06 BUILTIN THEMES */}
        <section id="builtin-themes">
          <h2 className="font-display text-2xl font-bold text-ink-strong">
            6. All 40 Built-in Themes (<code className="font-mono">data-theme</code>)
          </h2>
          <p className="mt-2">
            Every built-in theme ID below can be targeted directly with{" "}
            <code className="font-mono text-ink">:root[data-theme=&quot;&lt;id&gt;&quot;]</code>:
          </p>
          <div className="mt-4 grid grid-cols-1 gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {BUILTIN_THEMES.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-3 bg-bg p-3">
                <div className="min-w-0">
                  <p className="truncate font-mono text-xs font-bold text-ink">{t.name}</p>
                  <p className="font-mono text-[10px] text-faint">{t.id}</p>
                </div>
                <div className="flex shrink-0 items-center border border-line">
                  {t.swatch.map((hex, i) => (
                    <span
                      key={`${t.id}-${i}`}
                      title={hex}
                      className="h-5 w-4"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 07 FONTS & GPU ANIMATIONS */}
        <section id="fonts-and-animations">
          <h2 className="font-display text-2xl font-bold text-ink-strong">
            7. Per-Area Fonts &amp; GPU-Composited UI Animations
          </h2>
          <p className="mt-3">
            You can assign distinct fonts to five UI zones under{" "}
            <strong className="text-ink">Settings &rarr; Themes &rarr; Fonts for each part</strong>{" "}
            (or via CSS variables): <code className="font-mono text-ink">--font-files</code>,{" "}
            <code className="font-mono text-ink">--font-sidebar</code>,{" "}
            <code className="font-mono text-ink">--font-toolbar</code>,{" "}
            <code className="font-mono text-ink">--font-mono</code> (paths &amp; F3 viewer), and{" "}
            <code className="font-mono text-ink">terminal.fontFamily</code>.
          </p>
          <p className="mt-3">
            Built-in animations animate <strong>only</strong>{" "}
            <code className="font-mono text-ink">transform</code> and{" "}
            <code className="font-mono text-ink">opacity</code> so virtualized scrolling stays at
            zero reflow, and pause automatically when <code className="font-mono text-ink">:root[data-background]</code>{" "}
            is set. Scale timings automatically via <code className="font-mono text-ink">data-anim-tier</code>{" "}
            (<code className="font-mono">rough</code> &le;20, <code className="font-mono">balanced</code> 21..45,{" "}
            <code className="font-mono">smooth</code> 46..80, <code className="font-mono">expressive</code> 81..100):
          </p>
          <CodeBlock
            language="css"
            title="Custom GPU animation example (Settings -> Themes / Custom UI animations)"
            code={`:root[data-motion="on"] {
  --anim-mid: 180ms;
  --anim-spring: cubic-bezier(0.2, 0.9, 0.2, 1.15);
}

@keyframes fast-menu-pop {
  from { opacity: 0; transform: scale(0.96) translateY(-4px); }
  to   { opacity: 1; transform: none; }
}

:root[data-motion="on"] .context-menu,
:root[data-motion="on"] .popout-panel {
  animation: fast-menu-pop var(--anim-fast) var(--anim-spring);
}`}
          />
        </section>

        {/* 08 RECOVERY */}
        <section id="recovery" className="border border-line bg-bg-raised p-6">
          <h2 className="font-display text-xl font-bold text-ink-strong">
            8. Recovering From Broken Custom CSS
          </h2>
          <p className="mt-2">
            If custom CSS hides the Settings button or renders text unreadable, close the app and
            clear <code className="font-mono text-ink">appearance.customCss</code> inside{" "}
            <code className="font-mono text-ink">settings.json</code>:
          </p>
          <ul className="mt-3 space-y-1.5 font-mono text-xs text-ink">
            <li>• Windows: <code>%APPDATA%\dev.envid.fastfileexplorer\settings.json</code></li>
            <li>• macOS: <code>~/Library/Application Support/dev.envid.fastfileexplorer/settings.json</code></li>
            <li>• Linux: <code>~/.config/dev.envid.fastfileexplorer/settings.json</code></li>
          </ul>
        </section>
      </div>
    </DocsShell>
  );
}
