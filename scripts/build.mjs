// Build script: bundles the Worker into dist/_worker.js for Cloudflare Pages
// and copies the static frontend from public/ into dist/.
import { build } from "esbuild";
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const dist = path.join(root, "dist");

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

await build({
  entryPoints: [path.join(root, "src", "index.js")],
  outfile: path.join(dist, "_worker.js"),
  bundle: true,
  format: "esm",
  target: "es2022",
  platform: "neutral",
  mainFields: ["module", "main"],
  sourcemap: false,
  minify: true,
  legalComments: "none",
  logLevel: "info"
});

const publicDir = path.join(root, "public");
if (existsSync(publicDir)) {
  await cp(publicDir, dist, { recursive: true });
}

// Worker handles /api/* and falls back to ASSETS for everything else.
await writeFile(
  path.join(dist, "_routes.json"),
  JSON.stringify({ version: 1, include: ["/*"], exclude: [] }, null, 2) + "\n"
);

console.log("[build] dist/ siap: _worker.js + static assets + _routes.json");
