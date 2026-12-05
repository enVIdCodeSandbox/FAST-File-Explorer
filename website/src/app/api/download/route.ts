import https from "node:https";
import type { IncomingMessage } from "node:http";
import { Readable } from "node:stream";
import { NextRequest, NextResponse } from "next/server";
import { fastLookup } from "@/lib/net";
import {
  fetchReleaseByTag,
  pickAssetForTarget,
  type ArchId,
  type PlatformId,
} from "@/lib/releases";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function openUpstreamStream(
  url: string,
  redirectsLeft = 5
): Promise<IncomingMessage> {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        headers: {
          "User-Agent": "FAST-File-Explorer-Downloader/1.0",
          Accept: "application/octet-stream",
        },
        family: 4,
        lookup: fastLookup,
        timeout: 20_000,
      },
      (res) => {
        if (
          res.statusCode &&
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location &&
          redirectsLeft > 0
        ) {
          const nextUrl = res.headers.location;
          res.resume();
          openUpstreamStream(nextUrl, redirectsLeft - 1).then(resolve, reject);
          return;
        }
        if (!res.statusCode || res.statusCode < 200 || res.statusCode >= 300) {
          res.resume();
          reject(new Error(`Upstream returned HTTP ${res.statusCode ?? "unknown"}`));
          return;
        }
        resolve(res);
      }
    );

    req.on("timeout", () => {
      req.destroy(new Error("Upstream download timed out"));
    });
    req.on("error", reject);
  });
}

/**
 * Direct binary streaming endpoint.
 * Never redirects the user's browser to github.com/.../releases.
 * Validates the tag & asset filename against the GitHub Releases API, follows
 * GitHub's CDN redirect server-side via node:https (IPv4), and streams the binary.
 */
export async function GET(req: NextRequest) {
  const tag = req.nextUrl.searchParams.get("tag") || "latest";
  const assetName = req.nextUrl.searchParams.get("asset");
  const platformParam = req.nextUrl.searchParams.get("platform") as PlatformId | null;
  const archParam = (req.nextUrl.searchParams.get("arch") as ArchId | null) || "x64";

  const release = await fetchReleaseByTag(tag, false);
  if (!release) {
    return NextResponse.json(
      { error: `Release "${tag}" was not found.` },
      { status: 404 }
    );
  }

  const targetAsset = assetName
    ? release.assets.find((a) => a.name === assetName)
    : platformParam
      ? pickAssetForTarget(release, platformParam, archParam)
      : release.assets[0];

  if (!targetAsset) {
    return NextResponse.json(
      { error: `Requested asset was not found in release ${release.tagName}.` },
      { status: 404 }
    );
  }

  try {
    const upstream = await openUpstreamStream(targetAsset.browserDownloadUrl);
    const webStream = Readable.toWeb(upstream) as ReadableStream<Uint8Array>;

    const headers = new Headers();
    const safeFilename = targetAsset.name.replace(/["\\\r\n]/g, "_");
    headers.set("Content-Disposition", `attachment; filename="${safeFilename}"`);
    headers.set(
      "Content-Type",
      targetAsset.contentType || "application/octet-stream"
    );
    const contentLength =
      upstream.headers["content-length"] || String(targetAsset.size);
    if (contentLength) {
      headers.set("Content-Length", contentLength);
    }
    if (targetAsset.sha256) {
      headers.set("X-Asset-Sha256", targetAsset.sha256);
    }
    headers.set("X-Release-Tag", release.tagName);
    headers.set("Cache-Control", "public, max-age=300");

    return new NextResponse(webStream, {
      status: 200,
      headers,
    });
  } catch (err) {
    console.error("Download stream error:", err);
    return NextResponse.json(
      { error: "Failed to stream binary from GitHub release CDN." },
      { status: 502 }
    );
  }
}
