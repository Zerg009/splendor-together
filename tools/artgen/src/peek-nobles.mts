import { readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import sharp from "sharp";

/**
 * What a noble tile actually shows.
 *
 * The tile is far wider than it is tall and the portrait is drawn `object-cover object-top`,
 * so only a band off the top of each image ever reaches the screen. A portrait that looks
 * perfect as a file can still arrive on the board as a chest and a chin, and that is not
 * something the contrast check or the size budget would ever notice - so render the band.
 */

const NOBLES = resolve(import.meta.dirname, "..", "..", "..", "apps", "client", "src", "art", "nobles");
const OUT = resolve(import.meta.dirname, "..", "inbox", "_nobles.png");

/** NobleTile is w-20 (80px) and roughly 52px tall once its points row and pips are laid out. */
const TILE_W = 80;
const TILE_H = 52;
/** Shown at 3x so the strip is actually inspectable. */
const ZOOM = 3;

const files = readdirSync(NOBLES).filter((f) => f.endsWith(".webp")).sort();
if (files.length === 0) {
  console.log("no noble art installed");
} else {
  const tiles = await Promise.all(
    files.map((f) =>
      sharp(join(NOBLES, f))
        // Exactly what the browser does: cover the tile box, anchored to the top.
        .resize(TILE_W * ZOOM, TILE_H * ZOOM, { fit: "cover", position: "top" })
        .toBuffer(),
    ),
  );

  const cols = 5;
  const rows = Math.ceil(files.length / cols);
  const gap = 6;
  await sharp({
    create: {
      width: cols * TILE_W * ZOOM + (cols + 1) * gap,
      height: rows * TILE_H * ZOOM + (rows + 1) * gap,
      channels: 3,
      background: "#2b2118",
    },
  })
    .composite(
      tiles.map((input, i) => ({
        input,
        left: gap + (i % cols) * (TILE_W * ZOOM + gap),
        top: gap + Math.floor(i / cols) * (TILE_H * ZOOM + gap),
      })),
    )
    .png()
    .toFile(OUT);

  console.log(`${files.length} tiles -> ${OUT}\n`);
  files.forEach((f, i) => console.log(`  row ${Math.floor(i / cols) + 1} col ${(i % cols) + 1}   ${f}`));
}
