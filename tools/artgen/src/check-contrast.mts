import { readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import sharp from "sharp";

/**
 * Does the white prestige numeral survive this painting?
 *
 * The card draws its stats over the art behind a gradient scrim, which is fine over a dark
 * scene and the open question over a bright one. Rather than squint at a screenshot, this
 * rebuilds exactly what the browser composites - the image, then the top scrim - and measures
 * the luminance under the numeral, reporting the WCAG contrast ratio against white.
 *
 * The numeral renders at 15cqh, which is large text, so 3:1 is the bar it has to clear.
 *
 *   pnpm --filter @splendor/artgen check-contrast
 */

const CARDS = resolve(import.meta.dirname, "..", "..", "..", "apps", "client", "src", "art", "cards");

/** Mirrors `.card-points` in DevCard: top-right, from 5cqh down, 15cqh tall. */
const NUMERAL = { left: 0.74, right: 0.95, top: 0.05, bottom: 0.2 };
/** Mirrors the numeral's own backing pill: bg-black/60, same as the cost pips. */
const PILL_ALPHA = 0.6;
/** Mirrors the top scrim: h-[30cqh], from-black/70 via-black/25 to-transparent. */
const SCRIM_HEIGHT = 0.3;
const SCRIM_STOPS: readonly (readonly [number, number])[] = [
  [0, 0.7],
  [0.5, 0.25],
  [1, 0],
];

function scrimAlpha(t: number): number {
  for (let i = 1; i < SCRIM_STOPS.length; i += 1) {
    const a = SCRIM_STOPS[i - 1];
    const b = SCRIM_STOPS[i];
    if (a === undefined || b === undefined) continue;
    if (t <= b[0]) {
      const span = b[0] - a[0];
      const k = span === 0 ? 0 : (t - a[0]) / span;
      return a[1] + (b[1] - a[1]) * k;
    }
  }
  return 0;
}

/** sRGB channel -> linear, for relative luminance. */
function linear(c: number): number {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

async function measure(file: string): Promise<{ ratio: number; luminance: number }> {
  const img = sharp(join(CARDS, file));
  const meta = await img.metadata();
  const width = meta.width ?? 480;
  const height = meta.height ?? 686;

  const x0 = Math.floor(width * NUMERAL.left);
  const x1 = Math.ceil(width * NUMERAL.right);
  const y0 = Math.floor(height * NUMERAL.top);
  const y1 = Math.ceil(height * NUMERAL.bottom);

  const { data } = await img
    .extract({ left: x0, top: y0, width: x1 - x0, height: y1 - y0 })
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Composite the scrim the same way the browser does: black at `alpha` over the pixel.
  let sum = 0;
  let count = 0;
  const rowCount = y1 - y0;
  for (let row = 0; row < rowCount; row += 1) {
    const yFraction = (y0 + row) / height;
    const alpha = yFraction >= SCRIM_HEIGHT ? 0 : scrimAlpha(yFraction / SCRIM_HEIGHT);
    for (let col = 0; col < x1 - x0; col += 1) {
      const i = (row * (x1 - x0) + col) * 3;
      // Scrim first, then the numeral's pill on top of it - the order the browser paints.
      const transmitted = (1 - alpha) * (1 - PILL_ALPHA);
      const r = (data[i] ?? 0) * transmitted;
      const g = (data[i + 1] ?? 0) * transmitted;
      const b = (data[i + 2] ?? 0) * transmitted;
      sum += 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
      count += 1;
    }
  }

  const luminance = sum / Math.max(count, 1);
  return { ratio: 1.05 / (luminance + 0.05), luminance };
}

const files = readdirSync(CARDS).filter((f) => f.endsWith(".webp")).sort();
if (files.length === 0) {
  console.log("no card art installed");
} else {
  let worst = Number.POSITIVE_INFINITY;
  for (const file of files) {
    const { ratio, luminance } = await measure(file);
    worst = Math.min(worst, ratio);
    const verdict = ratio >= 4.5 ? "ok" : ratio >= 3 ? "ok (large text only)" : "TOO LOW";
    console.log(`${file.padEnd(22)} luminance ${luminance.toFixed(3)}  contrast ${ratio.toFixed(2)}:1  ${verdict}`);
  }
  console.log(`\nworst ${worst.toFixed(2)}:1 against white; the numeral is large text, so 3:1 is the bar`);
  if (worst < 3) process.exitCode = 1;
}
