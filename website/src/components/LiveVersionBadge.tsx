"use client";

import { useEffect, useState } from "react";
import { fetchReleasesClient } from "@/lib/releases-client";

export function LiveVersionBadge({ fallbackTag }: { fallbackTag: string | null }) {
  const [tag, setTag] = useState<string | null>(fallbackTag);

  useEffect(() => {
    let cancelled = false;
    void fetchReleasesClient()
      .then((list) => {
        if (!cancelled && list.length > 0) {
          setTag(list[0].tagName);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (!tag) return null;
  return (
    <span className="rounded bg-accent-soft px-1.5 py-0.5 font-mono text-[10px] font-bold text-accent-ink">
      {tag}
    </span>
  );
}
