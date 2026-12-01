import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { GEM_ART_KEYS } from "@splendor/art";
import sharp from "sharp";

/**
 * Cuts a sheet of six gems into six square icons with transparent backgrounds.
 *
 * The six are generated as one picture rather than six, because they sit side by side in the
 * pool and the thing that would actually look wrong is inconsistency between them - one lit
 * from the left and another from the right, or one twice the size of its neighbour. Generated
 * together the model has to resolve lighting and scale within a single image.
 *
 * Two problems come with that, and one answer solves both. The generator labels each gem with
 * its name underneath however firmly the prompt says not to, and it cannot produce real alpha
 * (asked for transparency it will cheerfully *paint* a checkerboard). So each gem is found as
 * the largest connected non-white region in its grid cell - which ignores lettering for free,
 * since each letter is its own small region - and that same region, hole-filled, becomes the
 * alpha channel. The silhouette is measured from the pixels rather than keyed from a colour,
 * which is the only approach that survives a white diamond on a white ground.
 *
 *   pnpm --filter @splendor/artgen split-gems <sheet> [--rows 2 --cols 3]
 */

const OUT = resolve(import.meta.dirname, "..", "inbox");
/** Output size. `install-art` resizes again, so this only has to be generous. */
const ICON = 256;
/** How far from white a pixel must be to count as part of a gem. */
const INK = 20;
/** Breathing room left around a gem inside its square, as a fraction of its longest side. */
const PAD = 0.08;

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

const flat = sharp(sheetPath).ensureAlpha().flatten({ background: "#ffffff" });
const { data, info } = await flat.raw().toBuffer({ resolveWithObject: true });
const { width, height, channels } = info;

const isInk = (x: number, y: number): boolean => {
  const i = (y * width + x) * channels;
  const r = data[i] ?? 255;
  const g = data[i + 1] ?? 255;
  const b = data[i + 2] ?? 255;
  return 255 - Math.min(r, g, b) > INK;
};

/** The gem's pixels within a cell, plus the box they occupy. */
interface Blob {
  readonly mask: Uint8Array;
  readonly cx0: number;
  readonly cy0: number;
  readonly cw: number;
  readonly ch: number;
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

function largestBlob(cx0: number, cy0: number, cx1: number, cy1: number): Blob | null {
  const cw = cx1 - cx0;
  const ch = cy1 - cy0;
  const seen = new Uint8Array(cw * ch);
  let best: Blob | null = null;
  let bestArea = 0;

  for (let y = cy0; y < cy1; y += 1) {
    for (let x = cx0; x < cx1; x += 1) {
      if (seen[(y - cy0) * cw + (x - cx0)] === 1 || !isInk(x, y)) continue;

      // Iterative flood fill; the recursive version blows the stack on a 1024px sheet.
      const mask = new Uint8Array(cw * ch);
      const stack = [x, y];
      seen[(y - cy0) * cw + (x - cx0)] = 1;
      mask[(y - cy0) * cw + (x - cx0)] = 1;
      let area = 0;
      let bx0 = x;
      let by0 = y;
      let bx1 = x;
      let by1 = y;

      while (stack.length > 0) {
        const py = stack.pop() ?? 0;
        const px = stack.pop() ?? 0;
        area += 1;
        if (px < bx0) bx0 = px;
        if (py < by0) by0 = py;
        if (px > bx1) bx1 = px;
        if (py > by1) by1 = py;
        for (let dy = -1; dy <= 1; dy += 1) {
          for (let dx = -1; dx <= 1; dx += 1) {
            const nx = px + dx;
            const ny = py + dy;
            if (nx < cx0 || ny < cy0 || nx >= cx1 || ny >= cy1) continue;
            const nk = (ny - cy0) * cw + (nx - cx0);
            if (seen[nk] === 1 || !isInk(nx, ny)) continue;
            seen[nk] = 1;
            mask[nk] = 1;
            stack.push(nx, ny);
          }
        }
      }

      if (area > bestArea) {
        bestArea = area;
        best = { mask, cx0, cy0, cw, ch, x0: bx0, y0: by0, x1: bx1, y1: by1 };
      }
    }
  }
  return best;
}

/**
 * Fill enclosed gaps in a silhouette.
 *
 * A brilliant-cut diamond has facets bright enough to read as background, and those sit in
 * the middle of the stone - without this they punch holes straight through it. Anything not
 * reachable from the cell's border is interior, whatever its colour.
 */
function fillHoles(blob: Blob): Uint8Array {
  const { mask, cw, ch } = blob;
  const outside = new Uint8Array(cw * ch);
  const stack: number[] = [];
  const push = (x: number, y: number): void => {
    const k = y * cw + x;
    if (outside[k] === 1 || mask[k] === 1) return;
    outside[k] = 1;
    stack.push(x, y);
  };
  for (let x = 0; x < cw; x += 1) {
    push(x, 0);
    push(x, ch - 1);
  }
  for (let y = 0; y < ch; y += 1) {
    push(0, y);
    push(cw - 1, y);
  }
  while (stack.length > 0) {
    const y = stack.pop() ?? 0;
    const x = stack.pop() ?? 0;
    if (x > 0) push(x - 1, y);
    if (y > 0) push(x, y - 1);
    if (x < cw - 1) push(x + 1, y);
    if (y < ch - 1) push(x, y + 1);
  }

  const filled = new Uint8Array(cw * ch);
  for (let i = 0; i < filled.length; i += 1) filled[i] = outside[i] === 1 ? 0 : 1;
  return filled;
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
    const solid = fillHoles(blob);

    // Square the crop around the gem's centre, so every icon is framed identically.
    const bw = blob.x1 - blob.x0 + 1;
    const bh = blob.y1 - blob.y0 + 1;
    const side = Math.round(Math.max(bw, bh) * (1 + PAD * 2));
    const cxm = Math.round((blob.x0 + blob.x1) / 2);
    const cym = Math.round((blob.y0 + blob.y1) / 2);
    const left = Math.max(0, Math.min(width - side, cxm - Math.round(side / 2)));
    const top = Math.max(0, Math.min(height - side, cym - Math.round(side / 2)));

    /*
     * Alpha over the crop, straight from the silhouette.
     *
     * Built as a full RGBA mask and applied with `dest-in` rather than by joining a raw alpha
     * plane. Hand-assembling raw planes here was a quiet disaster twice over: sharp reported
     * four channels where metadata said three, and it orders its pipeline internally rather
     * than by call order, so a resize in the same chain ran before the join and left the alpha
     * a different size from the image. Neither failed loudly - both produced a scrambled
     * stripe pattern. `composite` takes an encoded image and cannot drift out of step.
     */
    const maskRgba = Buffer.alloc(side * side * 4, 0);
    for (let y = 0; y < side; y += 1) {
      for (let x = 0; x < side; x += 1) {
        const sx = left + x - blob.cx0;
        const sy = top + y - blob.cy0;
        if (sx < 0 || sy < 0 || sx >= blob.cw || sy >= blob.ch) continue;
        if (solid[sy * blob.cw + sx] !== 1) continue;
        const i = (y * side + x) * 4;
        maskRgba[i] = 255;
        maskRgba[i + 1] = 255;
        maskRgba[i + 2] = 255;
        maskRgba[i + 3] = 255;
      }
    }
    // A touch of blur takes the stair-stepping off the edge; the downscale does the rest.
    const maskPng = await sharp(maskRgba, { raw: { width: side, height: side, channels: 4 } })
      .blur(0.8)
      .png()
      .toBuffer();

    const masked = await sharp(sheetPath)
      .extract({ left, top, width: side, height: side })
      .ensureAlpha()
      .composite([{ input: maskPng, blend: "dest-in" }])
      .png()
      .toBuffer();

    const out = join(OUT, `${key}.png`);
    await sharp(masked)
      .resize(ICON, ICON, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toFile(out);

    const coverage = Math.round((solid.reduce((n, v) => n + v, 0) / (side * side)) * 100);
    console.log(`  ${key.padEnd(9)} ${bw}x${bh} at (${blob.x0},${blob.y0})  ->  ${side}px square, ${coverage}% opaque`);
  }
}

console.log(`\nwrote ${index} cut-out gem icons to ${OUT}`);
console.log("check them, then: pnpm --filter @splendor/artgen install-art");
