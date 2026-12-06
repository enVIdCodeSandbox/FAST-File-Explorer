import { SITE } from "./site";
import {
  normalizeRelease,
  type GitHubReleaseRaw,
  type NormalizedRelease,
} from "./releases-shared";

const isStaticExport = process.env.NEXT_PUBLIC_IS_STATIC_EXPORT === "true";

export async function fetchReleasesClient(
  perPage = 100
): Promise<NormalizedRelease[]> {
  // On Node/Docker standalone, prefer /api/releases (uses server token & fastLookup);
  // on GitHub Pages static export, call GitHub's CORS-enabled public API directly.
  if (!isStaticExport) {
    try {
      const apiRes = await fetch(`/api/releases?limit=${perPage}`, {
        cache: "no-store",
      });
      if (apiRes.ok) {
        const data = await apiRes.json();
        if (Array.isArray(data.releases) && data.releases.length > 0) {
          return data.releases as NormalizedRelease[];
        }
      }
    } catch {
      // fall through to direct GitHub API
    }
  }

  const all: NormalizedRelease[] = [];
  let page = 1;
  const maxPages = 5;

  while (page <= maxPages) {
    const url = `https://api.github.com/repos/${SITE.githubOwner}/${SITE.githubRepo}/releases?per_page=${perPage}&page=${page}`;
    const res = await fetch(url, {
      cache: "no-store",
      headers: {
        Accept: "application/vnd.github+json",
      },
    });
    if (!res.ok) break;
    const raw = (await res.json()) as GitHubReleaseRaw[];
    if (!Array.isArray(raw) || raw.length === 0) break;

    for (const item of raw) {
      if (!item.draft && Array.isArray(item.assets) && item.assets.length > 0) {
        all.push(normalizeRelease(item));
      }
    }

    if (raw.length < perPage) break;
    page += 1;
  }

  return all;
}
