import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { GEM_ART_KEYS } from "@splendor/art";
import sharp from "sharp";

/**
 * Cuts a sheet of six gems into six square icons.
 *
 * The six are generated as one picture rather than six, because they sit side by side in the
 * pool and the thing that would actually look wrong is inconsistency between them - one lit
 * from the left and another from the right, or one twice the size of its neighbour. Generated
 * together the model has to resolve lighting and scale within a single image.
 *
 * Splitting is per-cell largest-blob rather than a fixed crop. The generator labels each gem
 * with its name underneath however firmly the prompt says not to, and a fixed crop would
 * either clip the gem or include the word. Taking the largest connected non-white region in
 * each cell ignores the lettering for free - each letter is its own small blob - and also
 * normalises away uneven spacing, since every gem ends up measured by its own bounding box.
 *
 *   pnpm --filter @splendor/artgen split-gems <sheet> [--rows 2 --cols 3]
 */

const OUT = resolve(import.meta.dirname, "..", "inbox");
/** Output size. `install-art` resizes again, so this only has to be generous. */
const ICON = 256;
/** How far from white a pixel must be to count as part of a gem. */
const INK = 20;
/** Breathing room left around a gem inside its square, as a fraction of its longest side. */
const PAD = 0.1;

const sheetPath = process.argv[2];
if (sheetPath === undefined) {
  console.error("usage: split-gems <sheet.png|jpg>");
  console.error("  expects six gems in reading order: " + GEM_ART_KEYS.join(", "));
  process.exit(1);
}

const arg = (name: string, fallback: number): number => {
  const i = process.argv.indexOf(`--${name}`);
  const v = i === -1 ? undefined : process.argv[i + 1];
  return v === undefined ? fallback : Number(v);
};
const ROWS = arg("rows", 2);
const COLS = arg("cols", 3);

const image = sharp(sheetPath).ensureAlpha().flatten({ background: "#ffffff" });
const { data, info } = await image.raw().toBuffer({ resolveWithObject: true });
const { width, height, channels } = info;

const isInk = (x: number, y: number): boolean => {
  const i = (y * width + x) * channels;
  const r = data[i] ?? 255;
  const g = data[i + 1] ?? 255;
  const b = data[i + 2] ?? 255;
  return 255 - Math.min(r, g, b) > INK;
};

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  area: number;
}

/** Largest 8-connected non-white region inside a cell, by pixel count. */
function largestBlob(cx0: number, cy0: number, cx1: number, cy1: number): Box | null {
  const w = cx1 - cx0;
  const seen = new Uint8Array(w * (cy1 - cy0));
  let best: Box | null = null;

  for (let y = cy0; y < cy1; y += 1) {
    for (let x = cx0; x < cx1; x += 1) {
      const key = (y - cy0) * w + (x - cx0);
      if (seen[key] === 1 || !isInk(x, y)) continue;

      // Iterative flood fill; the recursive version blows the stack on a 1024px sheet.
      const stack = [x, y];
      seen[key] = 1;
      const box: Box = { x0: x, y0: y, x1: x, y1: y, area: 0 };
      while (stack.length > 0) {
        const py = stack.pop() ?? 0;
        const px = stack.pop() ?? 0;
        box.area += 1;
        if (px < box.x0) box.x0 = px;
        if (py < box.y0) box.y0 = py;
        if (px > box.x1) box.x1 = px;
        if (py > box.y1) box.y1 = py;
        for (let dy = -1; dy <= 1; dy += 1) {
          for (let dx = -1; dx <= 1; dx += 1) {
            const nx = px + dx;
            const ny = py + dy;
            if (nx < cx0 || ny < cy0 || nx >= cx1 || ny >= cy1) continue;
            const nk = (ny - cy0) * w + (nx - cx0);
            if (seen[nk] === 1 || !isInk(nx, ny)) continue;
            seen[nk] = 1;
            stack.push(nx, ny);
          }
        }
      }
      if (best === null || box.area > best.area) best = box;
    }
  }
  return best;
}

await mkdir(OUT, { recursive: true });

const cellW = Math.floor(width / COLS);
const cellH = Math.floor(height / ROWS);
let index = 0;

for (let row = 0; row < ROWS; row += 1) {
  for (let col = 0; col < COLS; col += 1) {
    const key = GEM_ART_KEYS[index];
    index += 1;
    if (key === undefined) break;

    const blob = largestBlob(col * cellW, row * cellH, (col + 1) * cellW, (row + 1) * cellH);
    if (blob === null) {
      console.error(`  ${key}: nothing found in cell (${row},${col})`);
      process.exitCode = 1;
      continue;
    }

    // Square it off around the gem's centre, so every icon is framed identically.
    const bw = blob.x1 - blob.x0 + 1;
    const bh = blob.y1 - blob.y0 + 1;
    const side = Math.round(Math.max(bw, bh) * (1 + PAD * 2));
    const cxm = Math.round((blob.x0 + blob.x1) / 2);
    const cym = Math.round((blob.y0 + blob.y1) / 2);
    const left = Math.max(0, Math.min(width - side, cxm - Math.round(side / 2)));
    const top = Math.max(0, Math.min(height - side, cym - Math.round(side / 2)));

    const out = join(OUT, `${key}.png`);
    await sharp(sheetPath)
      .ensureAlpha()
      .flatten({ background: "#ffffff" })
      .extract({ left, top, width: Math.min(side, width - left), height: Math.min(side, height - top) })
      .resize(ICON, ICON, { fit: "contain", background: "#ffffff" })
      .png()
      .toFile(out);

    console.log(`  ${key.padEnd(9)} blob ${bw}x${bh} at (${blob.x0},${blob.y0})  ->  ${side}px square`);
  }
}

console.log(`\nwrote ${index} gem icons to ${OUT}`);
console.log("check them, then: pnpm --filter @splendor/artgen install-art");
