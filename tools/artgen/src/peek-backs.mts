import { join, resolve } from "node:path";
import { BACK_ART_KEYS } from "@splendor/art";
import sharp from "sharp";
const dir = resolve(import.meta.dirname, "..", "inbox");
const out = join(dir, "_backs.png");
const H = 260;
const tiles = await Promise.all(
  BACK_ART_KEYS.map((k) => sharp(join(dir, `${k}.png`)).resize({ height: H }).toBuffer()),
);
const metas = await Promise.all(tiles.map((t) => sharp(t).metadata()));
const widths = metas.map((m) => m.width ?? 0);
let x = 10;
const comp = tiles.map((input, i) => { const left = x; x += widths[i]! + 10; return { input, left, top: 10 }; });
await sharp({ create: { width: x, height: H + 20, channels: 3, background: "#1f6b43" } })
  .composite(comp).png().toFile(out);
console.log("wrote", out, "sizes:", metas.map((m, i) => `${BACK_ART_KEYS[i]} ${m.width}x${m.height}`).join("  "));
