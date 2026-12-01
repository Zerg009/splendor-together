import {
  CARDS,
  GEM_COLORS,
  NOBLES,
  TIERS,
  TOKEN_COLORS,
  type Card,
  type Noble,
  type Tier,
  type TokenColor,
} from "@splendor/engine";

/**
 * Which illustration belongs on which card.
 *
 * Deliberately a derivation rather than a 90-entry table. Cards are grouped into the fifteen
 * (tier, bonus colour) buckets the real game's art already follows - the picture is tinted
 * toward the card's gem and its subject scales with the tier - and each bucket has a small set
 * of variants that its cards cycle through. Adding a fourth variant later is a one-line change
 * and no mapping has to be re-authored.
 *
 * Like the rest of this package this is pure data over pure functions: no React, no bundler, no
 * URLs. An art *key* names an image; turning it into something loadable is the client's job
 * (see `lib/artPack.ts`), because that depends entirely on how a given client bundles assets.
 */

/** Variants per (tier, colour) bucket. 15 buckets x 3 = 45 card illustrations. */
export const VARIANTS = ["a", "b", "c"] as const;
export type Variant = (typeof VARIANTS)[number];

export type ArtKey = string;

/**
 * Index of `card` among the cards sharing its tier and bonus, in the canonical `CARDS` order.
 * Built once; the board asks for art keys on every render.
 */
const BUCKET_INDEX: ReadonlyMap<string, number> = (() => {
  const seen = new Map<string, number>();
  const index = new Map<string, number>();
  for (const card of CARDS) {
    const bucket = `${card.tier}-${card.bonus}`;
    const next = seen.get(bucket) ?? 0;
    index.set(card.id, next);
    seen.set(bucket, next + 1);
  }
  return index;
})();

/**
 * The illustration for a card, e.g. `t2-ruby-b`.
 *
 * Cards in a bucket cycle through the variants, so the four tier-3 rubies get a, b, c, a rather
 * than all sharing one picture - the same "a handful of cards share a painting" density the
 * physical game uses.
 */
export function artKeyFor(card: Card): ArtKey {
  const position = BUCKET_INDEX.get(card.id) ?? 0;
  const variant = VARIANTS[position % VARIANTS.length] ?? VARIANTS[0];
  return `t${card.tier}-${card.bonus}-${variant}`;
}

/** Nobles get a portrait each; there are only ten of them. */
export function nobleArtKey(noble: Noble): ArtKey {
  return noble.id;
}

/** Every card art key that must exist, in a stable order. The generator works from this list. */
export const CARD_ART_KEYS: readonly ArtKey[] = TIERS.flatMap((tier) =>
  GEM_COLORS.flatMap((colour) => VARIANTS.map((variant) => `t${tier}-${colour}-${variant}`)),
);

/** Every noble art key that must exist. */
export const NOBLE_ART_KEYS: readonly ArtKey[] = NOBLES.map((noble) => noble.id);

/**
 * Gem and deck-back art.
 *
 * Generated gem images are used only where they are large enough to repay the pixels - the
 * token pool and a card's bonus corner. Everywhere smaller (cost pips, noble requirements,
 * a player's token counts) keeps the `theme-vector` polygons, which stay crisp at 10px and
 * are what carries the colourblind guarantee.
 */
export const GEM_ART_KEYS: readonly ArtKey[] = TOKEN_COLORS;

export function gemArtKey(colour: TokenColor): ArtKey {
  return colour;
}

/** One back per tier. Without them a deck falls back to its flat tier colour. */
export const BACK_ART_KEYS: readonly ArtKey[] = TIERS.map((tier) => `t${tier}`);

export function backArtKey(tier: Tier): ArtKey {
  return `t${tier}`;
}
