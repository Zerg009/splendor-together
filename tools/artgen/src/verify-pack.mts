import { readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import sharp from "sharp";
/** Decodes every installed image. A valid header is not the same as a decodable file. */
const ROOT = resolve(import.meta.dirname, "..", "..", "..", "apps", "client", "src", "art");
let bad = 0;
let n = 0;
for (const folder of ["cards", "nobles", "gems", "backs"]) {
  for (const f of readdirSync(join(ROOT, folder)).filter((x) => x.endsWith(".webp"))) {
    n += 1;
    try {
      const m = await sharp(join(ROOT, folder, f)).metadata();
      if (!m.width || !m.height) throw new Error("no dimensions");
    } catch (e) {
      bad += 1;
      console.error(`  BROKEN ${folder}/${f}: ${(e as Error).message}`);
    }
  }
}
console.log(`${n} images, ${bad} broken`);
if (bad > 0) process.exitCode = 1;
