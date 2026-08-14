// One-off script: rasterizes icons/icon.svg into the PNG sizes Chrome
// needs. Not part of the regular build -- run manually after editing the
// SVG, then commit the resulting PNGs.

import sharp from "sharp";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const svgPath = join(root, "icons", "icon.svg");
const sizes = [16, 48, 128];

for (const size of sizes) {
  const outPath = join(root, "icons", `icon${size}.png`);
  await sharp(svgPath).resize(size, size).png().toFile(outPath);
  console.log(`Wrote ${outPath}`);
}
