import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const routes = [
    { path: "/", priority: 1.0, changeFrequency: "daily" as const },
    { path: "/downloads", priority: 0.95, changeFrequency: "daily" as const },
    { path: "/docs", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/docs/user", priority: 0.85, changeFrequency: "weekly" as const },
    { path: "/docs/developer", priority: 0.85, changeFrequency: "weekly" as const },
    { path: "/docs/styling", priority: 0.85, changeFrequency: "weekly" as const },
  ];

  return routes.map((r) => ({
    url: absoluteUrl(r.path),
    lastModified: now,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));
}
