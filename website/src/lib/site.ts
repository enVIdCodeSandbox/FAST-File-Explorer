export const SITE = {
  name: "FAST File Explorer",
  shortName: "FAST",
  tagline: "High-performance, multi-threaded cross-platform file manager.",
  description:
    "FAST File Explorer is an open-source, multi-threaded file manager built on a pure Rust engine, Tauri 2 native shell, and virtualized React interface for Windows, macOS, Linux, Android, and iOS.",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://fastexplorer.dev").replace(/\/+$/, ""),
  basePath: (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/+$/, ""),
  githubOwner: "enVIdCodeSandbox",
  githubRepo: "FAST-File-Explorer",
  githubUrl: "https://github.com/enVIdCodeSandbox/FAST-File-Explorer",
  releasesUrl: "https://github.com/enVIdCodeSandbox/FAST-File-Explorer/releases",
  authorName: "Erick Tran - enVId Tech",
  authorUrl: "https://etran.dev/",
  authorGithub: "https://github.com/enVId-tech",
  license: "GPL-3.0-or-later",
  licenseUrl: "https://github.com/enVIdCodeSandbox/FAST-File-Explorer/blob/main/LICENSE",
} as const;

export function absoluteUrl(path = "/"): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${SITE.url}${SITE.basePath}${normalized}`;
}

export function assetPath(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${SITE.basePath}${normalized}`;
}
