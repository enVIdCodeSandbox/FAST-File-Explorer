# FAST File Explorer — Showcase, Direct Downloads & Documentation

Official Next.js + TypeScript showcase, dynamic GitHub Releases direct-download proxy, and comprehensive documentation portal for **FAST File Explorer**.

## Features

- **Dynamic GitHub Releases & Direct Binary Streaming**: Fetches releases from `enVIdCodeSandbox/FAST-File-Explorer` dynamically (`/api/releases`) and streams installers directly through `/api/download` with `Content-Disposition: attachment` so users are never redirected to GitHub's releases page.
- **Three-Track Documentation Hub**:
  - `/docs/user` — Simple, approachable manual for everyday users.
  - `/docs/developer` — Deep engineering reference covering `crates/fast-core` (56 modules), `WorkerPools`, 40-byte SIMD index, adaptive transfer engine & EWLS ETA, complete Tauri IPC reference, and benchmarks.
  - `/docs/styling` — Element anatomy, CSS custom properties, `data-*` hooks, 40 built-in themes, and an interactive Live Theme & Element Builder.
- **Full SEO**: App Router Metadata API, dynamic `sitemap.xml`, `robots.txt`, `manifest.webmanifest`, generated OpenGraph/Twitter blueprint images, and `SoftwareApplication` / `TechArticle` JSON-LD.
- **Docker Ready**: Multi-stage Next.js `output: "standalone"` `Dockerfile` and `docker-compose.yml`.

## Local Development

```sh
npm install
npm run dev
```

## Production Build

```sh
npm run typecheck
npm run build
npm run start
```

## Docker Deployment

```sh
docker compose up -d --build
```
