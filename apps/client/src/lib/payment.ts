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
 * player holds no gold to divert to in the first place.
 *
 * This checks each colour on its own, against the player's *total* gold - it is a cheap
 * necessary filter, not the final word. Gold is one shared pool: a player who could divert
 * either of two colours individually may not be able to divert both at once. The one
 * authoritative check is `composePayment` returning non-null for the combination actually
 * chosen, which the action bar runs every time a toggle changes.
 */
export function paymentChoices(card: Card, player: RedactedPlayer): readonly PaymentChoice[] {
  const need = effectiveCost(card, player.bonuses);
  return GEM_COLORS.filter((c) => need[c] > 0 && player.tokens[c] >= need[c] && player.tokens.gold >= need[c]).map(
    (c) => ({ colour: c, need: need[c] }),
  );
}

/**
 * Builds the exact payment for a card given which choosable colours the player has opted to
 * pay with gold instead of their own gem. Colours not in `payWithGold` - including every
 * colour that was never a choice to begin with - pay gems first and gold only for the
 * shortfall, exactly like `cheapestPayment`.
 *
 * Returns null if gold can't actually cover every colour asked of it - deliberately, not a
 * graceful fallback to the gem instead. `paymentChoices` only screens one colour at a time
 * against the player's *total* gold, so it can wave through a combination that, taken
 * together, overspends the gold a player actually has. This is the one check that sees the
 * combination as a whole, so the action bar runs it on every toggle and only commits a change
 * that comes back non-null - a toggle that would return null simply doesn't take effect.
 */
export function composePayment(
  card: Card,
  player: RedactedPlayer,
  payWithGold: ReadonlySet<GemColor>,
): TokenCount | null {
  const need = effectiveCost(card, player.bonuses);
  const payment: TokenCount = { diamond: 0, sapphire: 0, emerald: 0, ruby: 0, onyx: 0, gold: 0 };
  let goldNeeded = 0;

  for (const colour of GEM_COLORS) {
    if (need[colour] <= 0) continue;
    const diverted = payWithGold.has(colour) && player.tokens[colour] >= need[colour];
    const fromGem = diverted ? 0 : Math.min(need[colour], player.tokens[colour]);
    payment[colour] = fromGem;
    goldNeeded += need[colour] - fromGem;
  }

  if (goldNeeded > player.tokens.gold) return null;
  payment.gold = goldNeeded;
  return payment;
}
