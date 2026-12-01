import { artKeyFor, backArtKey, gemArtKey, nobleArtKey } from "@splendor/art";
import type { Card, Noble, Tier, TokenColor } from "@splendor/engine";

/**
 * Art keys to loadable URLs.
 *
 * `packages/art` decides *which* illustration a card wears and knows nothing about files;
 * this is the other half, and it is client-specific by nature. Vite's glob hashes every image,
 * rewrites the URLs under the GitHub Pages base path, and leaves anything unreferenced out of
 * the bundle - none of which a pure data package could do.
 *
 * A key with no file yields `undefined`, and the card components all treat art as optional, so
 * a half-finished art pack degrades card by card instead of breaking the board.
 */

const CARD_FILES = import.meta.glob("../art/cards/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

const NOBLE_FILES = import.meta.glob("../art/nobles/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

const GEM_FILES = import.meta.glob("../art/gems/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

const BACK_FILES = import.meta.glob("../art/backs/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

/** `../art/cards/t1-ruby-a.webp` -> `t1-ruby-a`. */
function byKey(files: Record<string, string>): ReadonlyMap<string, string> {
  const map = new Map<string, string>();
  for (const [path, url] of Object.entries(files)) {
    const filename = path.split("/").pop();
    if (filename !== undefined) map.set(filename.replace(/\.webp$/, ""), url);
  }
  return map;
}

const CARD_ART = byKey(CARD_FILES);
const NOBLE_ART = byKey(NOBLE_FILES);
const GEM_ART = byKey(GEM_FILES);
const BACK_ART = byKey(BACK_FILES);

export function cardArtUrl(card: Card): string | undefined {
  return CARD_ART.get(artKeyFor(card));
}

export function nobleArtUrl(noble: Noble): string | undefined {
  return NOBLE_ART.get(nobleArtKey(noble));
}

/**
 * A photographed gem, for the places big enough to show one: the token pool and a card's
 * bonus corner. Smaller pips keep the vector polygons - see `GEM_ART_KEYS`.
 */
export function gemArtUrl(colour: TokenColor): string | undefined {
  return GEM_ART.get(gemArtKey(colour));
}

/** A deck's back. Without one the deck shows its flat tier colour, which still reads. */
export function backArtUrl(tier: Tier): string | undefined {
  return BACK_ART.get(backArtKey(tier));
}

/** Whether any art shipped at all - lets the board skip art-specific styling entirely. */
export const HAS_CARD_ART = CARD_ART.size > 0;
