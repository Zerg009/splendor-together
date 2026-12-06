import { GEM_COLORS, type Card, type GemColor, type TokenCount, effectiveCost } from "@splendor/engine";
import type { RedactedPlayer } from "@splendor/protocol";

/**
 * The gold-vs-gem choice the engine's own comment invites and the UI never offered: `legal.ts`
 * computes `cheapestPayment` - real gems first, gold only for whatever is left - and says in
 * its own doc comment "the UI may offer alternatives that spend more." This is that UI's model.
 *
 * The choice is binary and per colour, never partial: for a colour you could pay either way -
 * you hold enough of the real gem, but gold would also cover it - you decide which. A colour
 * you can't fully cover with your own gems has no choice to offer; gold fills the gap
 * regardless of anything picked here, the same way `cheapestPayment` already does it.
 */

/** A colour where paying with your own gem or with gold are both genuinely available. */
export interface PaymentChoice {
  readonly colour: GemColor;
  /** How many of this colour the cost still needs, after bonuses. Always > 0. */
  readonly need: number;
}

/**
 * Which colours a player could pay with either their own gem or gold, for a given card.
 * Empty when there is nothing to decide - the card is free after bonuses, every remaining
 * colour has to be gold because the player doesn't hold enough of the gem itself, or the
 * player holds no *spare* gold to divert to in the first place.
 *
 * "Spare" gold is what's left after the gold every other colour *has* to spend regardless of
 * any choice here - a colour the player's own gems don't fully cover needs gold for the
 * shortfall no matter what, and that gold was never actually available to offer as a choice
 * anywhere else. A user found a card still offering "gold instead" on two colours when the
 * player's one gold was already entirely spoken for by a third, un-choosable colour's own
 * shortfall - clicking either toggle could never actually do anything, since `composePayment`
 * would reject it, but the UI never said so up front.
 *
 * This still checks each *spare*-gold-adjusted colour on its own, not the full combination - it
 * is a cheap necessary filter, not the final word. Gold is one shared pool: a player who could
 * divert either of two choosable colours individually may not be able to divert both at once.
 * The one authoritative check is `composePayment` returning non-null for the combination
 * actually chosen, which the action bar runs every time a toggle changes.
 */
export function paymentChoices(card: Card, player: RedactedPlayer): readonly PaymentChoice[] {
  const need = effectiveCost(card, player.bonuses);
  const mandatoryGold = GEM_COLORS.reduce((sum, c) => sum + Math.max(0, need[c] - player.tokens[c]), 0);
  const spareGold = player.tokens.gold - mandatoryGold;
  return GEM_COLORS.filter((c) => need[c] > 0 && player.tokens[c] >= need[c] && spareGold >= need[c]).map((c) => ({
    colour: c,
    need: need[c],
  }));
}

/** One colour's share of a payment, split by what actually paid for it - the figure the action
 *  panel's "1 gold for emerald" annotation reads straight off `fromGold`. */
export interface PaymentPart {
  readonly colour: GemColor;
  readonly fromGem: number;
  readonly fromGold: number;
}

export interface PaymentBreakdown {
  readonly tokens: TokenCount;
  /** One entry per costed colour, in `GEM_COLORS` order. `fromGold > 0` means gold is standing
   *  in for that colour, whether because it was deliberately diverted or because the player
   *  simply didn't hold enough of the gem - either way, it's gold the panel should name. */
  readonly perColour: readonly PaymentPart[];
}

/**
 * Builds the exact payment for a card given which choosable colours the player has opted to
 * pay with gold instead of their own gem, and keeps the per-colour gem/gold split that produced
 * it - `composePayment` is this with only the final totals kept, for callers that never needed
 * the breakdown. Colours not in `payWithGold` - including every colour that was never a choice
 * to begin with - pay gems first and gold only for the shortfall, exactly like `cheapestPayment`.
 *
 * Returns null if gold can't actually cover every colour asked of it - deliberately, not a
 * graceful fallback to the gem instead. `paymentChoices` only screens one colour at a time
 * against the player's *total* gold, so it can wave through a combination that, taken
 * together, overspends the gold a player actually has. This is the one check that sees the
 * combination as a whole, so the action bar runs it on every toggle and only commits a change
 * that comes back non-null - a toggle that would return null simply doesn't take effect.
 */
export function describePayment(
  card: Card,
  player: RedactedPlayer,
  payWithGold: ReadonlySet<GemColor>,
): PaymentBreakdown | null {
  const need = effectiveCost(card, player.bonuses);
  const tokens: TokenCount = { diamond: 0, sapphire: 0, emerald: 0, ruby: 0, onyx: 0, gold: 0 };
  const perColour: PaymentPart[] = [];
  let goldNeeded = 0;

  for (const colour of GEM_COLORS) {
    if (need[colour] <= 0) continue;
    const diverted = payWithGold.has(colour) && player.tokens[colour] >= need[colour];
    const fromGem = diverted ? 0 : Math.min(need[colour], player.tokens[colour]);
    const fromGold = need[colour] - fromGem;
    tokens[colour] = fromGem;
    goldNeeded += fromGold;
    perColour.push({ colour, fromGem, fromGold });
  }

  if (goldNeeded > player.tokens.gold) return null;
  tokens.gold = goldNeeded;
  return { tokens, perColour };
}

/** The totals alone, for callers that only ever needed what to submit, not how it broke down. */
export function composePayment(
  card: Card,
  player: RedactedPlayer,
  payWithGold: ReadonlySet<GemColor>,
): TokenCount | null {
  return describePayment(card, player, payWithGold)?.tokens ?? null;
}
