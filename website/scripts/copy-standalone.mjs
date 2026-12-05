import { cpSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const standalone = join(root, ".next", "standalone");

if (existsSync(standalone)) {
  const pubSrc = join(root, "public");
  const pubDest = join(standalone, "public");
  if (existsSync(pubSrc)) {
    cpSync(pubSrc, pubDest, { recursive: true, force: true });
  }

  const staticSrc = join(root, ".next", "static");
  const staticDest = join(standalone, ".next", "static");
  if (existsSync(staticSrc)) {
    mkdirSync(join(standalone, ".next"), { recursive: true });
    cpSync(staticSrc, staticDest, { recursive: true, force: true });
  }
}
