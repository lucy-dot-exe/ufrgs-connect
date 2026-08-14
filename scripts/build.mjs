import { build as esbuildBuild, context } from "esbuild";
import { cp, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const entryPoints = [
  "src/background.ts",
  "src/content/ufrgs-scraper.ts",
  "src/popup/popup.ts",
  "src/offscreen/offscreen.ts",
  "src/consent/consent.ts",
];

const staticFiles = [
  ["manifest.json", "manifest.json"],
  ["src/popup/popup.html", "popup/popup.html"],
  ["src/popup/popup.css", "popup/popup.css"],
  ["src/offscreen/offscreen.html", "offscreen/offscreen.html"],
  ["src/consent/consent.html", "consent/consent.html"],
  ["src/consent/consent.css", "consent/consent.css"],
  ["icons/icon16.png", "icons/icon16.png"],
  ["icons/icon48.png", "icons/icon48.png"],
  ["icons/icon128.png", "icons/icon128.png"],
];

async function copyStaticFiles() {
  for (const [from, to] of staticFiles) {
    const dest = join(root, "dist", to);
    await mkdir(dirname(dest), { recursive: true });
    await cp(join(root, from), dest);
  }
}

const buildOptions = {
  entryPoints: entryPoints.map((p) => join(root, p)),
  outbase: join(root, "src"),
  outdir: join(root, "dist"),
  bundle: true,
  sourcemap: true,
  target: "chrome110",
  format: "iife",
  logLevel: "info",
};

export async function build() {
  await esbuildBuild(buildOptions);
  await copyStaticFiles();
}

async function watchBuild() {
  const ctx = await context(buildOptions);
  await copyStaticFiles();
  await ctx.watch();
  console.log("Watching for changes...");
}

const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
  if (process.argv.includes("--watch")) {
    await watchBuild();
  } else {
    await build();
  }
}
