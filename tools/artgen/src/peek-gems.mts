import { join, resolve } from "node:path";
import { GEM_ART_KEYS } from "@splendor/art";
import sharp from "sharp";
const dir = resolve(import.meta.dirname, "..", "inbox");
const out = join(dir, "_gems.png");
const S = 140;
const tiles = await Promise.all(
  GEM_ART_KEYS.map((k) => sharp(join(dir, `${k}.png`)).resize(S, S).toBuffer()),
);
await sharp({ create: { width: GEM_ART_KEYS.length * (S + 6) + 6, height: S + 12, channels: 3, background: "#1f6b43" } })
  .composite(tiles.map((input, i) => ({ input, left: 6 + i * (S + 6), top: 6 })))
  .png()
  .toFile(out);
console.log("wrote", out, "order:", GEM_ART_KEYS.join(" "));
