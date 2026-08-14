// Builds the extension and zips dist/ into a Chrome Web Store-ready
// upload, named with the current version from package.json.

import { ZipArchive } from "archiver";
import { createWriteStream } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "./build.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

async function main() {
  await build();

  const { version } = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
  const outPath = join(root, `ufrgs-connect-${version}.zip`);

  await new Promise((resolve, reject) => {
    const output = createWriteStream(outPath);
    const archive = new ZipArchive({ zlib: { level: 9 } });

    output.on("close", resolve);
    archive.on("error", reject);
    archive.pipe(output);
    archive.directory(join(root, "dist"), false);
    archive.finalize();
  });

  console.log(`Wrote ${outPath}`);
}

await main();
