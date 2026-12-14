import { GEM_COLORS, type Card, type GemColor } from "@splendor/engine";

/** Width of a bonus bar, and the slice of a reserved card left visible - the same width used
 *  throughout the rail's small-card contexts, so a card reads consistently wherever it shows up. */
export const BAR_W = 52;
export const BAR_H = Math.round(BAR_W / 0.7);

/** Ceiling on how wide your own reserved/owned-card thumbnails are allowed to grow with the
 *  rail's width - a user asked for these capped (and the room that frees up given to the
 *  opponent cards instead) after an earlier round let them scale all the way up to the rail's
 *  own width, which made `YourSeat` take most of the rail's height at normal widths. */
export const MAX_OWN_CARD_W = 58;

/** specs/09: "sorted highest prestige first, 7 per column; more cards add a new column to the
 *  right." Past this, a column stops growing and a sibling one takes the rest. */
export const CARDS_PER_COLUMN = 7;
/** How much of a bar peeks out above the one below it, at one card and at a full (7-card) column. */
const FULL_STRIP = 15;
const MIN_STRIP = 6;

/**
 * How much of a bar peeks out above the one below it. Interpolates linearly from `FULL_STRIP`
 * at one card down to `MIN_STRIP` at a full column (`CARDS_PER_COLUMN`) - a column never holds
 * more than that many now (see `columnsForBonus`), so the curve only ever has to cover that
 * range, not a whole colour's worst case of 18.
 */
export function stripForColumn(n: number): number {
  if (n <= 1) return FULL_STRIP;
  const t = (n - 1) / (CARDS_PER_COLUMN - 1);
  return FULL_STRIP - t * (FULL_STRIP - MIN_STRIP);
}

/** The total height a column of `n` cards actually needs at that strip. */
export function columnHeight(n: number): number {
  if (n <= 0) return 0;
  return (n - 1) * stripForColumn(n) + BAR_H;
}

/** The ceiling `columnHeight` must respect, and the floor a strip must never cross. */
export const STACK_LIMIT = (CARDS_PER_COLUMN - 1) * FULL_STRIP + BAR_H;
export const MIN_READABLE_STRIP = MIN_STRIP;

/**
 * Your purchased cards, grouped by bonus colour. Always carries all five colours, empty array
 * when you own none of one, so a caller never needs an extra existence check before rendering
 * that column.
 */
export function groupByBonus(purchased: readonly Card[]): ReadonlyMap<GemColor, readonly Card[]> {
  const byColour = new Map<GemColor, Card[]>(GEM_COLORS.map((c) => [c, []]));
  for (const card of purchased) {
    byColour.get(card.bonus)?.push(card);
  }
  return byColour;
}

/**
 * Splits one colour's cards into the columns specs/09 asks for: highest prestige first overall
 * (so the priciest cards land in the leftmost, "first" column), at most `CARDS_PER_COLUMN` per
 * column, a new one to the right once that fills. Within each column the cards are re-sorted
 * ascending before `BonusColumn` renders them - its stacking order (`top: i * strip`, z-index
 * rising with `i`) puts whichever card is *last* in the array frontmost and fully visible, so an
 * ascending sort is what keeps *that* column's own highest card the one you actually see, rather
 * than burying it under the lower ones peeking in front of it.
 */
export function columnsForBonus(cards: readonly Card[]): readonly Card[][] {
  if (cards.length === 0) return [[]];
  const highestFirst = [...cards].sort((a, b) => b.points - a.points);
  const columns: Card[][] = [];
  for (let i = 0; i < highestFirst.length; i += CARDS_PER_COLUMN) {
    columns.push(highestFirst.slice(i, i + CARDS_PER_COLUMN).sort((a, b) => a.points - b.points));
  }
  return columns;
}
