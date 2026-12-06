import { GEM_COLORS, type Card, type TokenCount, cardById } from "@splendor/engine";
import type { RedactedPlayer } from "@splendor/protocol";
import { describe, expect, it } from "vitest";
import { composePayment, describePayment, paymentChoices } from "../src/lib/payment.js";

/**
 * `legal.ts`'s own doc comment on `PurchaseOption.payment` invites this: "Spends as little
 * gold as possible. The UI may offer alternatives that spend more." These are that UI's math.
 *
 * Fixtures read a real card's cost rather than assuming one - this project has already been
 * caught once by an assumed cost shape that didn't match the real card (see the fixture notes
 * in docs/DATA-PROVENANCE.md), and a first draft of this very file repeated the mistake,
 * assuming `t2-ruby-1` cost only ruby when it actually costs three colours.
 */

function player(overrides: Partial<RedactedPlayer> = {}): RedactedPlayer {
  return {
    seat: 0,
    tokens: { diamond: 0, sapphire: 0, emerald: 0, ruby: 0, onyx: 0, gold: 0 },
    bonuses: { diamond: 0, sapphire: 0, emerald: 0, ruby: 0, onyx: 0 },
    purchased: [],
    reserved: [],
    nobles: [],
    points: 0,
    ...overrides,
  };
}

/** A player holding exactly enough of every costed colour to pay the card in gems alone. */
function stockedFor(card: Card, gold = 0): RedactedPlayer {
  const tokens: TokenCount = { diamond: 0, sapphire: 0, emerald: 0, ruby: 0, onyx: 0, gold };
  for (const c of GEM_COLORS) tokens[c] = card.cost[c];
  return player({ tokens });
}

const CARD = cardById("t2-ruby-1");
const nonzero = GEM_COLORS.filter((c) => CARD.cost[c] > 0);

describe("the fixture itself", () => {
  // A guard on the fixture, not the module under test: the two cases below only exercise what
  // they claim to if this card genuinely needs more than one colour.
  it("costs at least two colours, so a 'divert one, not the other' choice is meaningful", () => {
    expect(nonzero.length).toBeGreaterThanOrEqual(2);
  });
});

describe("paymentChoices", () => {
  it("offers nothing when the card is free after bonuses", () => {
    const bonuses = { diamond: 99, sapphire: 99, emerald: 99, ruby: 99, onyx: 99 };
    expect(paymentChoices(CARD, player({ bonuses }))).toEqual([]);
  });

  it("offers nothing for a colour the player cannot fully cover with the real gem", () => {
    const short = stockedFor(CARD, 10);
    const [shortColour] = nonzero;
    if (shortColour !== undefined) short.tokens[shortColour] -= 1;
    expect(paymentChoices(CARD, short).some((c) => c.colour === shortColour)).toBe(false);
  });

  it("offers nothing for a colour the player has no gold to divert to, even if the gem is held", () => {
    const noGold = stockedFor(CARD, 0);
    expect(paymentChoices(CARD, noGold)).toEqual([]);
  });

  it("offers every costed colour once both the gem and enough gold are held", () => {
    const generous = stockedFor(CARD, Math.max(...nonzero.map((c) => CARD.cost[c])));
    const offered = paymentChoices(CARD, generous)
      .map((c) => c.colour)
      .sort();
    expect(offered).toEqual([...nonzero].sort());
  });

  it("offers nothing for a colour the player *could* fully gem-pay, once another colour's own unavoidable shortfall has already claimed all the gold - a user found this still offering 'gold instead' on a toggle that composePayment would silently reject", () => {
    const [shortColour, otherColour] = nonzero;
    if (shortColour === undefined || otherColour === undefined) throw new Error("fixture card needs two costed colours");
    const player = stockedFor(CARD, 1); // exactly enough gold to cover the one forced shortfall below
    player.tokens[shortColour] -= 1; // this colour alone now needs 1 gold no matter what
    const offered = paymentChoices(CARD, player);
    expect(offered.some((c) => c.colour === shortColour)).toBe(false); // already excluded - can't fully gem-pay it
    expect(offered.some((c) => c.colour === otherColour)).toBe(false); // the new check: no *spare* gold left for it
  });
});

describe("composePayment", () => {
  it("matches the cheapest payment when nothing is diverted to gold", () => {
    const stocked = stockedFor(CARD, 5);
    const payment = composePayment(CARD, stocked, new Set());
    const expected: TokenCount = { diamond: 0, sapphire: 0, emerald: 0, ruby: 0, onyx: 0, gold: 0 };
    for (const c of nonzero) expected[c] = CARD.cost[c];
    expect(payment).toEqual(expected);
  });

  it("pays a diverted colour entirely in gold, when gold covers it", () => {
    const divert = nonzero[0];
    if (divert === undefined) throw new Error("fixture card has no cost");
    const stocked = stockedFor(CARD, CARD.cost[divert]);
    const payment = composePayment(CARD, stocked, new Set([divert]));
    const expected: TokenCount = { diamond: 0, sapphire: 0, emerald: 0, ruby: 0, onyx: 0, gold: CARD.cost[divert] };
    for (const c of nonzero) if (c !== divert) expected[c] = CARD.cost[c];
    expect(payment).toEqual(expected);
  });

  it("always sums to exactly the card's effective cost, diverted or not", () => {
    const divert = nonzero[0];
    if (divert === undefined) throw new Error("fixture card has no cost");
    const total = nonzero.reduce((n, c) => n + CARD.cost[c], 0);
    const stocked = stockedFor(CARD, CARD.cost[divert]);
    for (const set of [new Set<typeof divert>(), new Set([divert])]) {
      const payment = composePayment(CARD, stocked, set);
      expect(payment).not.toBeNull();
      const spent = GEM_COLORS.reduce((n, c) => n + (payment?.[c] ?? 0), 0) + (payment?.gold ?? 0);
      expect(spent).toBe(total);
    }
  });

  it("refuses a diversion the player cannot actually afford in gold, rather than guessing", () => {
    const divert = nonzero[0];
    if (divert === undefined) throw new Error("fixture card has no cost");
    const shortGold = stockedFor(CARD, 0);
    expect(composePayment(CARD, shortGold, new Set([divert]))).toBeNull();
  });

  it("catches a combination that overspends a shared gold pool, even when each half looks fine alone", () => {
    // Enough gold to cover *either* of the two most expensive colours on its own, but not
    // both at once - the case a single-colour check in paymentChoices cannot see, and the one
    // composePayment exists to catch.
    const [a, b] = [...nonzero].sort((x, y) => CARD.cost[y] - CARD.cost[x]);
    if (a === undefined || b === undefined) throw new Error("fixture card needs two costed colours");
    const gold = Math.max(CARD.cost[a], CARD.cost[b]);
    const tight = stockedFor(CARD, gold);

    expect(composePayment(CARD, tight, new Set([a]))).not.toBeNull();
    expect(composePayment(CARD, tight, new Set([b]))).not.toBeNull();
    expect(composePayment(CARD, tight, new Set([a, b]))).toBeNull();
  });

  it("returns null only when gold genuinely cannot cover what was asked of it", () => {
    expect(composePayment(CARD, player(), new Set())).toBeNull();
  });
});

describe("describePayment", () => {
  it("names every costed colour as entirely from the gem when nothing is diverted", () => {
    const stocked = stockedFor(CARD, 5);
    const breakdown = describePayment(CARD, stocked, new Set());
    expect(breakdown).not.toBeNull();
    for (const part of breakdown?.perColour ?? []) {
      expect(part.fromGem).toBe(CARD.cost[part.colour]);
      expect(part.fromGold).toBe(0);
    }
  });

  it("names the diverted colour as entirely from gold, for the panel's 'N gold for X' line", () => {
    const divert = nonzero[0];
    if (divert === undefined) throw new Error("fixture card has no cost");
    const stocked = stockedFor(CARD, CARD.cost[divert]);
    const breakdown = describePayment(CARD, stocked, new Set([divert]));
    const part = breakdown?.perColour.find((p) => p.colour === divert);
    expect(part).toEqual({ colour: divert, fromGem: 0, fromGold: CARD.cost[divert] });
  });

  it("is what composePayment's totals are built from", () => {
    const stocked = stockedFor(CARD, 5);
    const breakdown = describePayment(CARD, stocked, new Set());
    expect(composePayment(CARD, stocked, new Set())).toEqual(breakdown?.tokens);
  });
});
