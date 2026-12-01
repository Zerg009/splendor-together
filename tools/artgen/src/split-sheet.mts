import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { BACK_ART_KEYS, GEM_ART_KEYS } from "@splendor/art";
import sharp from "sharp";

/**
 * Cuts a sheet of several subjects into individual cut-out images.
 *
 * Sets like the six gems or the three deck backs are generated as one picture rather than
 * separately, because they are seen side by side and the thing that would actually look wrong
 * is inconsistency between them - one lit from the left and another from the right, or one
 * drawn larger than its neighbour. In a single image the model has to resolve that itself.
 *
 * Each subject is found as the largest connected non-background region in its grid cell, and
 * that region - hole-filled - becomes the alpha channel. Measuring the silhouette from the
 * pixels rather than keying a colour is what survives a white diamond on a white ground, and
 * it ignores stray marks for free: the generator's stubborn captions under each gem, and the
 * tier pips floating above each deck back, are all small separate regions.
 *
 *   pnpm --filter @splendor/artgen split-gems  <sheet>
 *   pnpm --filter @splendor/artgen split-backs <sheet>
 */

const OUT = resolve(import.meta.dirname, "..", "inbox");
/** `install-art` resizes again, so this only has to be generous. */
const ICON = 512;
/** Breathing room left around a subject, as a fraction of its longest side. */
const PAD = 0.04;

const args = process.argv.slice(2);
const flag = (name: string): string | undefined => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? undefined : args[i + 1];
};
const num = (name: string, fallback: number): number => {
  const v = flag(name);
  return v === undefined ? fallback : Number(v);
};

const sheetPath = args.find((a, i) => !a.startsWith("--") && !(args[i - 1] ?? "").startsWith("--"));
const setName = flag("keys") ?? "gems";
const ROWS = num("rows", 2);
const COLS = num("cols", 3);
/**
 * What counts as background.
 *
 * `white` is a flat white ground: anything not nearly white is subject. `checker` is the
 * painted transparency checkerboard a generator produces when asked for alpha - two bright
 * greys - so the test has to reach further down the scale while still excluding anything with
 * colour in it. One test cannot serve both: a white diamond's palest facets sit right where
 * the checkerboard's grey does.
 */
const BG = flag("bg") ?? "white";
/**
 * Morphological opening radius, in pixels, applied before choosing a region.
 *
 * A painted checkerboard is not a clean background: JPEG ringing along every high-contrast
 * edge leaves coloured pixels that pass any sensible background test, so the subject grows a
 * crust of stray checker squares and - worse - can reach across a gap and annex something it
 * should not. The gold deck back swallowed its own tier pips exactly that way. Eroding before
 * the search snaps those one-pixel bridges; dilating afterwards, clipped to the original
 * mask, puts the real edge back without the crust.
 */
const OPEN = num("open", BG === "checker" ? 3 : 0);

const KEYS: readonly string[] = setName === "backs" ? BACK_ART_KEYS : GEM_ART_KEYS;

if (sheetPath === undefined) {
  console.error("usage: split-sheet <sheet> [--keys gems|backs] [--rows N] [--cols N] [--bg white|checker]");
  console.error(`  ${setName} expects, in reading order: ${KEYS.join(", ")}`);
  process.exit(1);
}

const flat = sharp(sheetPath).ensureAlpha().flatten({ background: "#ffffff" });
const { data, info } = await flat.raw().toBuffer({ resolveWithObject: true });
const { width, height, channels } = info;

const isSubject = (x: number, y: number): boolean => {
  const i = (y * width + x) * channels;
  const r = data[i] ?? 255;
  const g = data[i + 1] ?? 255;
  const b = data[i + 2] ?? 255;
  const lo = Math.min(r, g, b);
  const spread = Math.max(r, g, b) - lo;
  if (BG === "checker") {
    // Background is bright *and* colourless; a cream card panel has enough warmth to pass.
    return !(lo > 185 && spread < 14);
  }
  return 255 - lo > 20;
};

interface Blob {
  readonly mask: Uint8Array<ArrayBuffer>;
  readonly cx0: number;
  readonly cy0: number;
  readonly cw: number;
  readonly ch: number;
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

/** One pass of erode (keep only pixels whose 4 neighbours are all set) or dilate. */
function morph(src: Uint8Array, cw: number, ch: number, mode: "erode" | "dilate"): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(cw * ch);
  const want = mode === "erode" ? 0 : 1;
  for (let y = 0; y < ch; y += 1) {
    for (let x = 0; x < cw; x += 1) {
      const k = y * cw + x;
      const self = src[k] ?? 0;
      if (mode === "erode" && self === 0) continue;
      if (mode === "dilate" && self === 1) {
        out[k] = 1;
        continue;
      }
      let hit = false;
      for (const [dx, dy] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ] as const) {
        const nx = x + dx;
        const ny = y + dy;
        // Outside the cell counts as background, so edges erode inward.
        const v = nx < 0 || ny < 0 || nx >= cw || ny >= ch ? 0 : (src[ny * cw + nx] ?? 0);
        if (v === want) {
          hit = true;
          break;
        }
      }
      if (mode === "erode") out[k] = hit ? 0 : 1;
      else out[k] = hit ? 1 : 0;
    }
  }
  return out;
}

function largestBlob(cx0: number, cy0: number, cx1: number, cy1: number): Blob | null {
  const cw = cx1 - cx0;
  const ch = cy1 - cy0;

  const raw = new Uint8Array(cw * ch);
  for (let y = cy0; y < cy1; y += 1) {
    for (let x = cx0; x < cx1; x += 1) {
      if (isSubject(x, y)) raw[(y - cy0) * cw + (x - cx0)] = 1;
    }
  }
  let eroded: Uint8Array<ArrayBuffer> = raw;
  for (let i = 0; i < OPEN; i += 1) eroded = morph(eroded, cw, ch, "erode");
  const inEroded = (x: number, y: number): boolean => eroded[(y - cy0) * cw + (x - cx0)] === 1;

  const seen = new Uint8Array(cw * ch);
  let best: Blob | null = null;
  let bestArea = 0;

  for (let y = cy0; y < cy1; y += 1) {
    for (let x = cx0; x < cx1; x += 1) {
      if (seen[(y - cy0) * cw + (x - cx0)] === 1 || !inEroded(x, y)) continue;

      // Iterative flood fill; the recursive version blows the stack on a large sheet.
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
            if (seen[nk] === 1 || !inEroded(nx, ny)) continue;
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
  if (best === null) return best;

  // Grow the chosen region back, but only into pixels that were subject to begin with, so the
  // real edge returns without the crust the erosion removed.
  let grown: Uint8Array<ArrayBuffer> = best.mask;
  for (let i = 0; i < OPEN; i += 1) {
    const next = morph(grown, cw, ch, "dilate");
    for (let k = 0; k < next.length; k += 1) if (raw[k] !== 1) next[k] = 0;
    grown = next;
  }
  let x0 = cx1;
  let y0 = cy1;
  let x1 = cx0;
  let y1 = cy0;
  for (let y = 0; y < ch; y += 1) {
    for (let x = 0; x < cw; x += 1) {
      if (grown[y * cw + x] !== 1) continue;
      const ax = cx0 + x;
      const ay = cy0 + y;
      if (ax < x0) x0 = ax;
      if (ay < y0) y0 = ay;
      if (ax > x1) x1 = ax;
      if (ay > y1) y1 = ay;
    }
  }
  return { ...best, mask: grown, x0, y0, x1, y1 };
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
    const key = KEYS[index];
    index += 1;
    if (key === undefined) break;

    const blob = largestBlob(col * cellW, row * cellH, (col + 1) * cellW, (row + 1) * cellH);
    if (blob === null) {
      console.error(`  ${key}: nothing found in cell (${row},${col})`);
      process.exitCode = 1;
      continue;
    }
    const solid = fillHoles(blob);

    const bw = blob.x1 - blob.x0 + 1;
    const bh = blob.y1 - blob.y0 + 1;
    const padX = Math.round(bw * PAD);
    const padY = Math.round(bh * PAD);
    const left = Math.max(0, blob.x0 - padX);
    const top = Math.max(0, blob.y0 - padY);
    const cropW = Math.min(width - left, bw + padX * 2);
    const cropH = Math.min(height - top, bh + padY * 2);

    /*
     * Alpha from the silhouette, applied as an encoded mask with `dest-in`.
     *
     * Hand-assembling raw planes here was a quiet disaster twice over: sharp reported four
     * channels where metadata said three, and it orders its pipeline internally rather than
     * by call order, so a resize in the same chain ran before the join and left the alpha a
     * different size from the image. Neither failed loudly - both produced a scrambled stripe
     * pattern. An encoded mask cannot drift out of step.
     */
    const maskRgba = Buffer.alloc(cropW * cropH * 4, 0);
    for (let y = 0; y < cropH; y += 1) {
      for (let x = 0; x < cropW; x += 1) {
        const sx = left + x - blob.cx0;
        const sy = top + y - blob.cy0;
        if (sx < 0 || sy < 0 || sx >= blob.cw || sy >= blob.ch) continue;
        if (solid[sy * blob.cw + sx] !== 1) continue;
        const i = (y * cropW + x) * 4;
        maskRgba[i] = 255;
        maskRgba[i + 1] = 255;
        maskRgba[i + 2] = 255;
        maskRgba[i + 3] = 255;
      }
    }
    const maskPng = await sharp(maskRgba, { raw: { width: cropW, height: cropH, channels: 4 } })
      .blur(0.8)
      .png()
      .toBuffer();

    const masked = await sharp(sheetPath)
      .extract({ left, top, width: cropW, height: cropH })
      .ensureAlpha()
      .composite([{ input: maskPng, blend: "dest-in" }])
      .png()
      .toBuffer();

    // Resize is its own pass - see the note above about pipeline ordering.
    const out = join(OUT, `${key}.png`);
    await sharp(masked)
      .resize(ICON, ICON, { fit: "inside", withoutEnlargement: true })
      .png()
      .toFile(out);

    console.log(`  ${key.padEnd(9)} ${bw}x${bh} at (${blob.x0},${blob.y0})`);
  }
}

console.log(`\nwrote ${index} cut-outs to ${OUT}`);
console.log("check them, then: pnpm --filter @splendor/artgen install-art");
