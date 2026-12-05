import { execSync } from "node:child_process";
import { existsSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const apiDir = join(root, "src", "app", "api");
const apiStash = join(root, "src", "_api_stash");
const nextDir = join(root, ".next");
const outDir = join(root, "out");

let stashed = false;

try {
  if (existsSync(apiDir)) {
    renameSync(apiDir, apiStash);
    stashed = true;
  }

  rmSync(nextDir, { recursive: true, force: true });

  execSync("npx next build --webpack", {
    stdio: "inherit",
    env: {
      ...process.env,
      GITHUB_PAGES: "true",
      NEXT_PUBLIC_IS_STATIC_EXPORT: "true",
      NEXT_TELEMETRY_DISABLED: "1",
    },
  });

  if (existsSync(outDir)) {
    writeFileSync(join(outDir, ".nojekyll"), "");
  }
} finally {
  if (stashed && existsSync(apiStash)) {
    renameSync(apiStash, apiDir);
  }
}
