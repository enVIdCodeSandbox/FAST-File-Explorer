import type { Metadata, Viewport } from "next";
import "./globals.css";
import "../styles/main.scss";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { PageTransition } from "@/components/PageTransition";
import { fetchReleases } from "@/lib/releases";
import { assetPath, SITE, absoluteUrl } from "@/lib/site";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#14171c" },
    { media: "(prefers-color-scheme: light)", color: "#f4f6f9" },
  ],
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name} — Multi-threaded Rust File Manager`,
    template: `%s — ${SITE.name}`,
  },
  description: SITE.description,
  applicationName: SITE.name,
  keywords: [
    "FAST File Explorer",
    "Rust file manager",
    "Tauri 2 file explorer",
    "fast file transfer engine",
    "Windows file explorer alternative",
    "macOS Finder alternative",
    "Linux file manager",
    "Robocopy rsync file manager",
    "SFTP FTP WebDAV file manager",
    "disk usage treemap analyzer",
    "custom CSS file manager themes",
    "open source file explorer",
  ],
  authors: [{ name: SITE.authorName, url: SITE.authorUrl }],
  creator: SITE.authorName,
  publisher: SITE.authorName,
  category: "Utilities",
  alternates: {
    canonical: absoluteUrl("/"),
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: absoluteUrl("/"),
    siteName: SITE.name,
    title: `${SITE.name} — Multi-threaded Rust File Manager`,
    description: SITE.description,
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE.name} — Multi-threaded Rust File Manager`,
    description: SITE.description,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
  icons: {
    icon: assetPath("/brand/fast-icon.png"),
    apple: assetPath("/brand/fast-icon-256.png"),
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const releases = await fetchReleases({ limit: 3 });
  const latest = releases.find((r) => !r.prerelease) ?? releases[0] ?? null;

  const softwareJsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SITE.name,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Windows, macOS, Linux, Android, iOS",
    softwareVersion: latest?.version || "40.1",
    description: SITE.description,
    url: SITE.url,
    downloadUrl: absoluteUrl("/downloads"),
    license: SITE.licenseUrl,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    author: {
      "@type": "Person",
      name: SITE.authorName,
      url: SITE.authorUrl,
    },
  };

  return (
    <html
      lang="en"
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("fast-web-theme");if(t==="light"||t==="dark"){document.documentElement.setAttribute("data-theme",t);}}catch(e){}})();`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareJsonLd) }}
        />
      </head>
      <body className="flex min-h-screen flex-col bg-bg text-ink antialiased">
        <Navbar latestTag={latest?.tagName} />
        <main id="main" className="flex flex-1 flex-col">
          <PageTransition>{children}</PageTransition>
        </main>
        <Footer latestTag={latest?.tagName} />
      </body>
    </html>
  );
}
