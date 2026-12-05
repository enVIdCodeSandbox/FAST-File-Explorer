import { NextRequest, NextResponse } from "next/server";
import { fetchReleases } from "@/lib/releases";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const refresh = req.nextUrl.searchParams.get("refresh") === "1";
  const limitParam = Number(req.nextUrl.searchParams.get("limit") || "15");
  const limit = Number.isFinite(limitParam) ? limitParam : 15;

  const releases = await fetchReleases({ limit, forceFresh: refresh });

  if (releases.length === 0) {
    return NextResponse.json(
      { error: "Unable to load releases from GitHub right now." },
      { status: 502 }
    );
  }

  return NextResponse.json(
    {
      latest: releases.find((r) => !r.prerelease) ?? releases[0],
      releases,
      fetchedAt: new Date().toISOString(),
    },
    {
      headers: {
        "Cache-Control": refresh
          ? "no-store"
          : "public, s-maxage=120, stale-while-revalidate=300",
      },
    }
  );
}
