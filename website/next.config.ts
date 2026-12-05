import type { NextConfig } from "next";

const isPages = process.env.GITHUB_PAGES === "true";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  output: isPages ? "export" : "standalone",
  ...(isPages && basePath ? { basePath } : {}),
  ...(isPages ? { trailingSlash: true } : {}),
  poweredByHeader: false,
  compress: true,
  images: {
    unoptimized: true,
  },
  ...(!isPages
    ? {
        async headers() {
          return [
            {
              source: "/(.*)",
              headers: [
                { key: "X-Content-Type-Options", value: "nosniff" },
                { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
                { key: "X-Frame-Options", value: "SAMEORIGIN" },
              ],
            },
          ];
        },
      }
    : {}),
};

export default nextConfig;
