import https from "node:https";
import { fastLookup } from "./net";
import { SITE } from "./site";
import {
  classifyAsset,
  formatRelativeDate,
  normalizeRelease,
  type ArchId,
  type GitHubReleaseRaw,
  type NormalizedRelease,
  type PlatformId,
  type ReleaseAsset,
} from "./releases-shared";

export type { ArchId, NormalizedRelease, PlatformId, ReleaseAsset };
export { formatBytes } from "./releases-shared";

interface CacheState {
  data: NormalizedRelease[];
  expiresAt: number;
  inflight: Promise<NormalizedRelease[]> | null;
}

const g = globalThis as typeof globalThis & { __fastReleaseState?: CacheState };
if (!g.__fastReleaseState) {
  g.__fastReleaseState = { data: [], expiresAt: 0, inflight: null };
}
const state = g.__fastReleaseState;
const CACHE_TTL_MS = 120_000;

function githubHeaders(accept = "application/vnd.github+json"): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: accept,
    "User-Agent": "FAST-File-Explorer-Website/1.0",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

function httpsGetText(
  url: string,
  accept = "application/vnd.github+json",
  timeoutMs = 10_000,
  redirectsLeft = 4
): Promise<string> {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        headers: githubHeaders(accept),
        family: 4,
        lookup: fastLookup,
        timeout: timeoutMs,
      },
      (res) => {
        if (
          res.statusCode &&
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location &&
          redirectsLeft > 0
        ) {
          res.resume();
          httpsGetText(res.headers.location, accept, timeoutMs, redirectsLeft - 1).then(
            resolve,
            reject
          );
          return;
        }
        if (!res.statusCode || res.statusCode < 200 || res.statusCode >= 300) {
          res.resume();
          reject(new Error(`HTTP ${res.statusCode ?? "unknown"} from ${url}`));
          return;
        }
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => chunks.push(chunk));
        res.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
      }
    );

    req.on("timeout", () => {
      req.destroy(new Error(`Request timed out after ${timeoutMs}ms (${url})`));
    });
    req.on("error", reject);
  });
}

async function fetchViaAtomFallback(): Promise<NormalizedRelease[]> {
  const atomXml = await httpsGetText(
    `https://github.com/${SITE.githubOwner}/${SITE.githubRepo}/releases.atom`,
    "application/atom+xml,text/xml",
    10_000
  );

  const entries = [...atomXml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].slice(0, 8);
  const parsed: NormalizedRelease[] = [];

  for (let i = 0; i < entries.length; i++) {
    const block = entries[i][1];
    const tagMatch = block.match(/releases\/tag\/([^"<]+)/);
    const titleMatch = block.match(/<title>([^<]+)<\/title>/);
    const updatedMatch = block.match(/<updated>([^<]+)<\/updated>/);
    if (!tagMatch) continue;
    const tagName = tagMatch[1].trim();
    const version = tagName.replace(/^v/i, "");
    const publishedAt = updatedMatch?.[1]?.trim() || new Date().toISOString();

    let assets: ReleaseAsset[] = [];
    if (i < 3) {
      try {
        const frag = await httpsGetText(
          `https://github.com/${SITE.githubOwner}/${SITE.githubRepo}/releases/expanded_assets/${encodeURIComponent(tagName)}`,
          "text/html",
          8_000
        );
        const hrefs = [
          ...frag.matchAll(
            new RegExp(
              `href="(/${SITE.githubOwner}/${SITE.githubRepo}/releases/download/[^"]+)"`,
              "g"
            )
          ),
        ];
        assets = hrefs.map((m, idx) => {
          const fullUrl = `https://github.com${m[1]}`;
          const name = decodeURIComponent(m[1].split("/").pop() || "package");
          const meta = classifyAsset(name);
          return {
            id: i * 100 + idx + 1,
            name,
            size: 0,
            sizeFormatted: "Streamed",
            downloadCount: 0,
            contentType: "application/octet-stream",
            sha256: null,
            browserDownloadUrl: fullUrl,
            directDownloadPath: `/api/download?tag=${encodeURIComponent(tagName)}&asset=${encodeURIComponent(name)}`,
            ...meta,
          };
        });
      } catch {
        // ignore
      }
    }

    if (assets.length > 0) {
      parsed.push({
        id: i + 1,
        tagName,
        version,
        name: titleMatch?.[1]?.trim() || `FAST File Explorer ${version}`,
        publishedAt,
        publishedRelative: formatRelativeDate(publishedAt),
        prerelease: false,
        body: "",
        htmlUrl: `https://github.com/${SITE.githubOwner}/${SITE.githubRepo}/releases/tag/${tagName}`,
        assets,
        totalDownloads: 0,
      });
    }
  }

  return parsed;
}

async function loadFreshReleases(): Promise<NormalizedRelease[]> {
  const apiUrl = `https://api.github.com/repos/${SITE.githubOwner}/${SITE.githubRepo}/releases?per_page=100`;

  try {
    const jsonText = await httpsGetText(apiUrl, "application/vnd.github+json", 10_000);
    const raw = JSON.parse(jsonText) as GitHubReleaseRaw[];
    const normalized = raw
      .filter((r) => !r.draft && Array.isArray(r.assets) && r.assets.length > 0)
      .map(normalizeRelease);
    if (normalized.length > 0) {
      state.data = normalized;
      state.expiresAt = Date.now() + CACHE_TTL_MS;
      return normalized;
    }
  } catch (apiErr) {
    console.warn("Primary api.github.com fetch failed, trying Atom fallback:", apiErr);
  }

  try {
    const fallback = await fetchViaAtomFallback();
    if (fallback.length > 0) {
      state.data = fallback;
      state.expiresAt = Date.now() + CACHE_TTL_MS;
      return fallback;
    }
  } catch (fbErr) {
    console.error("Fallback GitHub release fetch failed:", fbErr);
  }

  return state.data;
}

export async function fetchReleases(options?: {
  limit?: number;
  forceFresh?: boolean;
}): Promise<NormalizedRelease[]> {
  if (process.env.NEXT_PHASE === "phase-production-build" && process.env.GITHUB_PAGES !== "true") {
    return [];
  }

  const limit = Math.min(Math.max(options?.limit ?? 100, 1), 100);

  if (!options?.forceFresh && state.data.length > 0 && state.expiresAt > Date.now()) {
    return state.data.slice(0, limit);
  }

  if (!state.inflight || options?.forceFresh) {
    state.inflight = loadFreshReleases().finally(() => {
      state.inflight = null;
    });
  }

  const all = await state.inflight;
  return all.slice(0, limit);
}

export async function fetchReleaseByTag(
  tag: string,
  forceFresh = false
): Promise<NormalizedRelease | null> {
  if (tag.toLowerCase() === "latest") {
    const releases = await fetchReleases({ limit: 5, forceFresh });
    return releases.find((r) => !r.prerelease) ?? releases[0] ?? null;
  }

  if (!forceFresh && state.data.length > 0) {
    const hit = state.data.find((r) => r.tagName === tag);
    if (hit) return hit;
  }

  const safeTag = encodeURIComponent(tag);
  const url = `https://api.github.com/repos/${SITE.githubOwner}/${SITE.githubRepo}/releases/tags/${safeTag}`;

  try {
    const jsonText = await httpsGetText(url, "application/vnd.github+json", 10_000);
    const raw = JSON.parse(jsonText) as GitHubReleaseRaw;
    if (raw.draft) return null;
    return normalizeRelease(raw);
  } catch {
    const releases = await fetchReleases({ limit: 100, forceFresh: false });
    return releases.find((r) => r.tagName === tag) ?? null;
  }
}

export function pickAssetForTarget(
  release: NormalizedRelease,
  platform: PlatformId,
  arch: ArchId = "x64"
): ReleaseAsset | null {
  const matches = release.assets.filter((a) => a.platform === platform);
  if (matches.length === 0) return release.assets[0] ?? null;

  if (platform === "windows") {
    if (arch === "arm64") {
      return (
        matches.find((a) => a.arch === "arm64" && a.name.endsWith(".exe")) ??
        matches.find((a) => a.arch === "arm64") ??
        matches[0]
      );
    }
    return (
      matches.find((a) => a.arch === "x64" && a.name.endsWith(".exe")) ??
      matches.find((a) => a.name.endsWith(".exe")) ??
      matches[0]
    );
  }

  if (platform === "macos") {
    return matches.find((a) => a.name.endsWith(".dmg")) ?? matches[0];
  }

  if (platform === "linux") {
    if (arch === "arm64") {
      return (
        matches.find((a) => a.arch === "arm64" && a.name.endsWith(".AppImage")) ??
        matches.find((a) => a.arch === "arm64" && a.name.endsWith(".deb")) ??
        matches[0]
      );
    }
    return (
      matches.find((a) => a.arch === "x64" && a.name.endsWith(".AppImage")) ??
      matches.find((a) => a.arch === "x64" && a.name.endsWith(".deb")) ??
      matches[0]
    );
  }

  return matches.find((a) => a.isPrimaryForPlatform) ?? matches[0];
}
