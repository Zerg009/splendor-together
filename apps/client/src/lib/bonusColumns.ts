import { GEM_COLORS, type Card, type GemColor } from "@splendor/engine";

/** Width of a bonus bar, and the slice of a reserved card left visible - the same width used
 *  throughout the rail's small-card contexts, so a card reads consistently wherever it shows up. */
export const BAR_W = 52;
export const BAR_H = Math.round(BAR_W / 0.7);

/** The most any single colour can ever reach: every card of that colour across all three tiers. */
const MAX_PER_COLUMN = 18;
/** How much of a bar peeks out above the one below it, at one card and at a full column. */
const FULL_STRIP = 15;
const MIN_STRIP = 6;

/**
 * How much of a bar peeks out above the one below it. Interpolates linearly from `FULL_STRIP`
 * at one card down to `MIN_STRIP` once a colour reaches the most it ever can (18, all of that
 * colour across every tier) - this used to interpolate down to a 7-card cap before a second
 * column took over, but the design's five fixed columns have nowhere to spill into, so the same
 * curve now has to cover the whole range on its own.
 */
export function stripForColumn(n: number): number {
  if (n <= 1) return FULL_STRIP;
  const t = (n - 1) / (MAX_PER_COLUMN - 1);
  return FULL_STRIP - t * (FULL_STRIP - MIN_STRIP);
}

/** The total height a column of `n` cards actually needs at that strip. */
export function columnHeight(n: number): number {
  if (n <= 0) return 0;
  return (n - 1) * stripForColumn(n) + BAR_H;
}

/** The ceiling `columnHeight` must respect, and the floor a strip must never cross. */
export const STACK_LIMIT = (MAX_PER_COLUMN - 1) * FULL_STRIP + BAR_H;
export const MIN_READABLE_STRIP = MIN_STRIP;

/**
 * Your purchased cards, grouped by bonus colour, cheapest first within each group - the fan
 * reads bottom-heavy, like a hand squared up on a table. Always carries all five colours, empty
 * array when you own none of one, so a caller never needs an extra existence check before
 * rendering that column.
 */
export function groupByBonus(purchased: readonly Card[]): ReadonlyMap<GemColor, readonly Card[]> {
  const byColour = new Map<GemColor, Card[]>(GEM_COLORS.map((c) => [c, []]));
  for (const card of [...purchased].sort((a, b) => a.points - b.points)) {
    byColour.get(card.bonus)?.push(card);
  }
  return byColour;
}
