import type { MetadataRoute } from "next";
import { assetPath, SITE } from "@/lib/site";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE.name,
    short_name: SITE.shortName,
    description: SITE.description,
    start_url: "/",
    display: "standalone",
    background_color: "#f2f1ee",
    theme_color: "#101014",
    icons: [
      {
        src: assetPath("/brand/fast-icon.png"),
        sizes: "128x128",
        type: "image/png",
      },
      {
        src: assetPath("/brand/fast-icon-256.png"),
        sizes: "256x256",
        type: "image/png",
      },
    ],
  };
}
