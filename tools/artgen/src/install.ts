import { mkdir, readdir, stat, writeFile } from "node:fs/promises";
import { basename, extname, join, resolve } from "node:path";
import { BACK_ART_KEYS, CARD_ART_KEYS, GEM_ART_KEYS, NOBLE_ART_KEYS } from "@splendor/art";
import sharp from "sharp";

/**
 * Turns finished illustrations into the art pack the client ships.
 *
 * Deliberately dumb and re-runnable: point it at a folder of images named after art keys
 * (`t2-ruby-a.jpg`, `charles-v.png`, ...), and it crops each to the card's 7:10 shape, resizes
 * it to the width the board actually draws, and writes WebP into `apps/client/src/art`.
 * Whatever produced the source images - this project's generation run, a later redraw, a
 * replacement for one card that came out badly - is none of its business.
 *
 *   pnpm --filter @splendor/artgen install-art            # reads tools/artgen/inbox
 *   pnpm --filter @splendor/artgen install-art <dir>      # or anywhere else
 *
 * Source images are matched to destinations by filename alone, and anything whose name is not
 * a known art key is reported rather than silently dropped, because a typo in a filename would
 * otherwise show up much later as one blank card in the middle of a game.
 */

/** The card is 7:10 and the art is full bleed, so everything is cropped to that. */
const CARD_RATIO = 7 / 10;
/** Cards draw at roughly 190px on a 1366x768 laptop; 480 covers that at 2.5x. */
const CARD_WIDTH = 480;
/**
 * Noble tiles are small and wide, and the portrait is cropped to the top. A square source is
 * plenty and keeps these well under the size budget.
 */
const NOBLE_WIDTH = 320;
/** Gems are square and drawn at 26px in the pool; 96 covers that comfortably. */
const GEM_WIDTH = 96;
/** A deck back is card-shaped but flat decorative work, so it needs far less detail. */
const BACK_WIDTH = 360;
/** Starting WebP quality. Lowered per-image when needed - see `encodeWithinBudget`. */
const QUALITY = 80;
/** Matches the ceiling enforced by apps/client/test/artPack.test.ts. */
const BUDGET_BYTES = 80 * 1024;

const CLIENT_ART = resolve(import.meta.dirname, "..", "..", "..", "apps", "client", "src", "art");
/** Where images are dropped when no folder is named. Gitignored; see inbox/README.md. */
const DEFAULT_SOURCE = resolve(import.meta.dirname, "..", "inbox");
const ACCEPTED = new Set([".jpg", ".jpeg", ".png", ".webp"]);

interface Target {
  readonly folder: "cards" | "nobles" | "gems" | "backs";
  readonly width: number;
  readonly height: number;
  /**
   * Where to crop from when the source is not already 7:10.
   *
   * Cards use `attention`, which keeps whatever sharp judges the interesting region. Nobles
   * must not: the tile is far wider than it is tall and draws the portrait `object-top`, so
   * only a band off the top ever reaches the screen. Letting `attention` re-centre on the face
   * pushes it above that band - machiavelli arrived on the board as a black robe and a chin.
   * Anchoring to the top makes the installer agree with the component.
   */
  readonly position: string | number;
  /**
   * `cover` fills the frame and crops the overflow - right for a painting. `contain` fits the
   * whole subject inside it, which is what a cut-out gem needs: trimmed to its own silhouette
   * and then letterboxed, every stone ends up the same visual size regardless of how much
   * empty space it was drawn with.
   */
  readonly fit: "cover" | "contain";
  /** Strip the transparent border before resizing. Gems only. */
  readonly trim?: boolean;
}

function targetFor(key: string): Target | null {
  if (CARD_ART_KEYS.includes(key)) {
    return {
      folder: "cards",
      width: CARD_WIDTH,
      height: Math.round(CARD_WIDTH / CARD_RATIO),
      position: sharp.strategy.attention,
      fit: "cover",
    };
  }
  if (NOBLE_ART_KEYS.includes(key)) {
    return {
      folder: "nobles",
      width: NOBLE_WIDTH,
      height: Math.round(NOBLE_WIDTH / CARD_RATIO),
      position: "top",
      fit: "cover",
    };
  }
  if (GEM_ART_KEYS.includes(key)) {
    // Square and centred: the gem is generated alone on a white ground, so the middle is the
    // only part worth keeping and `attention` would only wander off it.
    return { folder: "gems", width: GEM_WIDTH, height: GEM_WIDTH, position: "centre", fit: "contain", trim: true };
  }
  if (BACK_ART_KEYS.includes(key)) {
    return {
      folder: "backs",
      width: BACK_WIDTH,
      height: Math.round(BACK_WIDTH / CARD_RATIO),
      position: "centre",
      fit: "cover",
    };
  }
  return null;
}

async function main(): Promise<void> {
  const sourceDir = process.argv[2] ?? DEFAULT_SOURCE;

  // `_`-prefixed files are workbench output - contact sheets and the like - not illustrations.
  const entries = (await readdir(sourceDir)).filter(
    (name) => ACCEPTED.has(extname(name).toLowerCase()) && !name.startsWith("_"),
  );
  if (entries.length === 0) {
    console.error(`no images in ${sourceDir}`);
    console.error("  drop them there named after their art key, e.g. t2-ruby-a.jpg - see tools/artgen/QUEUE.md");
    process.exitCode = 1;
    return;
  }

  console.log(`reading ${sourceDir}
`);

  for (const folder of ["cards", "nobles", "gems", "backs"]) {
    await mkdir(join(CLIENT_ART, folder), { recursive: true });
  }

  const unknown: string[] = [];
  const written: string[] = [];

  for (const name of entries) {
    const key = basename(name, extname(name));
    const target = targetFor(key);
    if (target === null) {
      unknown.push(name);
      continue;
    }

    const out = join(CLIENT_ART, target.folder, `${key}.webp`);
    const { size, quality } = await encodeWithinBudget(join(sourceDir, name), out, target);
    const note = quality === QUALITY ? "" : `  (q${quality})`;
    written.push(`${target.folder}/${key}.webp  ${Math.round(size / 1024)} KB${note}`);
  }

  for (const line of written.sort()) console.log(line);
  console.log(`\n${written.length} installed into apps/client/src/art`);

  if (unknown.length > 0) {
    console.error(`\n${unknown.length} file(s) not named after a known art key, ignored:`);
    for (const name of unknown.sort()) console.error(`  ${name}`);
    console.error("\nCard keys look like t<tier>-<colour>-<a|b|c>; noble keys are noble ids.");
    process.exitCode = 1;
  }

  await reportProgress();
}

/**
 * What is still missing from the pack *on disk*, not merely absent from this batch. Counting
 * only what a run happened to write made a one-image top-up report 44 cards still to draw,
 * which is both wrong and needlessly demoralising.
 */
/**
 * Encode at the best quality that still fits the size budget.
 *
 * A busy painting - a cathedral rose window, a forest canopy - carries far more detail than a
 * calm one and can blow past the budget at the same quality setting that leaves a quiet scene
 * at 20 KB. Stepping quality down for those few images is invisible at 480px wide and much
 * better than either raising the ceiling for everything or hand-tuning files one at a time.
 */
async function encodeWithinBudget(
  source: string,
  out: string,
  target: Target,
): Promise<{ readonly size: number; readonly quality: number }> {
  const transparent = { r: 0, g: 0, b: 0, alpha: 0 };
  // A hair of margin, so a trimmed gem does not touch the edges of its icon.
  const inset = target.trim === true ? Math.round(target.width * 0.06) : 0;

  for (const quality of [QUALITY, 72, 64, 56, 48, 40]) {
    let pipeline = sharp(source);
    if (target.trim === true) pipeline = pipeline.trim({ background: transparent, threshold: 0 });
    await pipeline
      .resize(target.width - inset * 2, target.height - inset * 2, {
        fit: target.fit,
        position: target.position,
        background: transparent,
      })
      .extend({ top: inset, bottom: inset, left: inset, right: inset, background: transparent })
      .webp({ quality })
      .toFile(out);
    const { size } = await stat(out);
    if (size <= BUDGET_BYTES) return { size, quality };
  }
  // Nothing in the ladder fit; leave the smallest attempt in place and let the test complain.
  const { size } = await stat(out);
  return { size, quality: 40 };
}

async function reportProgress(): Promise<void> {
  const installed = async (folder: string): Promise<Set<string>> => {
    try {
      const names = await readdir(join(CLIENT_ART, folder));
      return new Set(names.filter((n) => n.endsWith(".webp")).map((n) => basename(n, ".webp")));
    } catch {
      return new Set();
    }
  };

  const groups = [
    { label: "cards", keys: CARD_ART_KEYS, have: await installed("cards") },
    { label: "nobles", keys: NOBLE_ART_KEYS, have: await installed("nobles") },
    { label: "gems", keys: GEM_ART_KEYS, have: await installed("gems") },
    { label: "backs", keys: BACK_ART_KEYS, have: await installed("backs") },
  ];

  console.log(`
pack: ${groups.map((g) => `${g.have.size}/${g.keys.length} ${g.label}`).join(", ")}`);

  const missing = groups.map((g) => ({ label: g.label, keys: g.keys.filter((k) => !g.have.has(k)) }));
  const total = missing.reduce((n, g) => n + g.keys.length, 0);
  if (total === 0) {
    console.log("complete.");
    return;
  }
  console.log(`still to draw (${total}):`);
  for (const g of missing) {
    if (g.keys.length > 0) console.log(`  ${g.label}: ${g.keys.join(" ")}`);
  }
}

await main();

/** Exported for the manifest-writing step a future pack may want. */
export async function writeKeyList(path: string): Promise<void> {
  await writeFile(path, [...CARD_ART_KEYS, ...NOBLE_ART_KEYS].join("\n"), "utf8");
}
