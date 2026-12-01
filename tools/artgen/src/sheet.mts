import { readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import sharp from "sharp";

/**
 * Lays every image in a folder out as a numbered grid, so a batch can be identified in one
 * look instead of opened one file at a time. Ordering is by the trailing "(n)" that browsers
 * append to duplicate downloads, with the un-suffixed file first - i.e. download order.
 *
 *   pnpm --filter @splendor/artgen sheet [dir] [glob-prefix]
 */

const dir = resolve(process.argv[2] ?? join(import.meta.dirname, "..", "inbox"));
const prefix = process.argv[3] ?? "";
const out = resolve(process.argv[4] ?? join(import.meta.dirname, "..", "inbox", "_sheet.png"));

const TILE_W = 230;
const TILE_H = 328;
const GAP = 8;
const COLS = 4;

/** `name (7).jpg` -> 7, `name.jpg` -> 0, so the grid follows download order. */
function downloadIndex(name: string): number {
  const m = /\((\d+)\)/.exec(name);
  return m?.[1] === undefined ? 0 : Number(m[1]);
}

/** Filename with any trailing " (n)" and extension removed - i.e. the batch it belongs to. */
function stem(name: string): string {
  return name.replace(/\s*\(\d+\)/, "").replace(/\.[^.]+$/, "");
}

const files = readdirSync(dir)
  .filter((f) => /\.(jpe?g|png|webp)$/i.test(f) && f.startsWith(prefix) && !f.startsWith("_"))
  // Group by the generator's batch prefix first, then by download order within it, so a
  // folder holding two batches lays out as two runs rather than interleaving them.
  .sort((a, b) => stem(a).localeCompare(stem(b)) || downloadIndex(a) - downloadIndex(b));

if (files.length === 0) {
  console.log(`no images in ${dir}${prefix === "" ? "" : ` matching "${prefix}*"`}`);
} else {
  const rows = Math.ceil(files.length / COLS);
  const tiles = await Promise.all(
    files.map((f) => sharp(join(dir, f)).resize(TILE_W, TILE_H, { fit: "cover" }).toBuffer()),
  );

  await sharp({
    create: {
      width: COLS * TILE_W + (COLS + 1) * GAP,
      height: rows * TILE_H + (rows + 1) * GAP,
      channels: 3,
      background: "#101418",
    },
  })
    .composite(
      tiles.map((input, i) => ({
        input,
        left: GAP + (i % COLS) * (TILE_W + GAP),
        top: GAP + Math.floor(i / COLS) * (TILE_H + GAP),
      })),
    )
    .png()
    .toFile(out);

  console.log(`${files.length} tiles -> ${out}\n`);
  files.forEach((f, i) => {
    console.log(`  ${String(i + 1).padStart(2)}  row ${Math.floor(i / COLS) + 1} col ${(i % COLS) + 1}   ${f}`);
  });
}
