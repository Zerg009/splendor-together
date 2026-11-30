import { describe, expect, it } from "vitest";
import { CARDS } from "../src/data/cards.js";
import { legalActions } from "../src/legal.js";
import { applyAction, effectiveCost } from "../src/rules.js";
import type { Card, GameState, GemColor, Seat, TokenCount } from "../src/types.js";
import { GEM_COLORS } from "../src/types.js";
import {
  expectErr,
  expectOk,
  findCard,
  freshGame,
  seatOf,
  setBank,
  setBonuses,
  setNobles,
  setTokens,
  setVisible,
  tokens,
} from "./helpers.js";

/** Put the exact tokens for a card in a seat's hand, so a purchase is affordable and exact. */
function fundExactly(state: GameState, seat: Seat, card: Card): TokenCount {
  const need = effectiveCost(card, seatOf(state, seat).bonuses);
  const payment = tokens(Object.fromEntries(GEM_COLORS.map((c) => [c, need[c]])) as Partial<TokenCount>);
  seatOf(state, seat).tokens = { ...payment };
  return payment;
}

/** A cheap tier-1 card with the given bonus colour, for driving bonus counts in fixtures. */
function tier1With(bonus: GemColor): Card {
  return findCard((c) => c.tier === 1 && c.bonus === bonus && c.points === 0);
}

describe("discarding down to the token limit", () => {
  it("holds the turn with the same player until they discard", () => {
    const state = freshGame(2);
    setTokens(state, 0, { diamond: 3, sapphire: 3, emerald: 3 });
    setBank(state, { ruby: 4, gold: 5 });

    const next = expectOk(applyAction(state, 0, { type: "takeTwo", color: "ruby" }));
    expect(next.phase).toBe("discarding");
    expect(next.active).toBe(0);
    expect(legalActions(next, 0).mustDiscard).toBe(1);
  });

  it("refuses any other action while discarding", () => {
    const state = freshGame(2);
    setTokens(state, 0, { diamond: 3, sapphire: 3, emerald: 3 });
    setBank(state, { ruby: 4, gold: 5 });
    const pending = expectOk(applyAction(state, 0, { type: "takeTwo", color: "ruby" }));

    expect(expectErr(applyAction(pending, 0, { type: "takeTwo", color: "ruby" })).code).toBe("mustDiscard");
    expect(
      expectErr(applyAction(pending, 0, { type: "reserve", source: { kind: "deck", tier: 1 } })).code,
    ).toBe("mustDiscard");
  });

  it("requires discarding exactly the excess", () => {
    const state = freshGame(2);
    setTokens(state, 0, { diamond: 3, sapphire: 3, emerald: 3 });
    setBank(state, { ruby: 4, gold: 5 });
    const pending = expectOk(applyAction(state, 0, { type: "takeTwo", color: "ruby" }));

    expect(expectErr(applyAction(pending, 0, { type: "discardTokens", tokens: tokens() })).code).toBe(
      "wrongDiscardCount",
    );
    expect(
      expectErr(applyAction(pending, 0, { type: "discardTokens", tokens: tokens({ diamond: 2 }) })).code,
    ).toBe("wrongDiscardCount");
    expect(
      expectErr(applyAction(pending, 0, { type: "discardTokens", tokens: tokens({ onyx: 1 }) })).code,
    ).toBe("insufficientTokens");
  });

  it("returns discarded tokens to the bank and then advances the turn", () => {
    const state = freshGame(2);
    setTokens(state, 0, { diamond: 3, sapphire: 3, emerald: 3 });
    setBank(state, { ruby: 4, gold: 5 });
    const pending = expectOk(applyAction(state, 0, { type: "takeTwo", color: "ruby" }));

    const done = expectOk(applyAction(pending, 0, { type: "discardTokens", tokens: tokens({ diamond: 1 }) }));
    expect(done.phase).toBe("awaitingAction");
    expect(done.active).toBe(1);
    expect(seatOf(done, 0).tokens.diamond).toBe(2);
    expect(done.bank.diamond).toBe(1);
    expect(Object.values(seatOf(done, 0).tokens).reduce((a, b) => a + b, 0)).toBe(10);
  });

  it("can be forced by a reserve that pushes the gold over the limit", () => {
    const state = freshGame(4);
    setTokens(state, 0, { diamond: 2, sapphire: 2, emerald: 2, ruby: 2, onyx: 2 });
    const next = expectOk(applyAction(state, 0, { type: "reserve", source: { kind: "deck", tier: 1 } }));
    expect(next.phase).toBe("discarding");
    expect(legalActions(next, 0).mustDiscard).toBe(1);
  });
});

describe("noble visits", () => {
  it("claims a single qualifying noble automatically", () => {
    const state = freshGame(2);
    setNobles(state, ["anne"]); // diamond 3, sapphire 3, emerald 3
    setBonuses(state, 0, { diamond: 3, sapphire: 3, emerald: 2 });
    const card = tier1With("emerald");
    setVisible(state, 1, 0, card.id);
    const payment = fundExactly(state, 0, card);

    const next = expectOk(
      applyAction(state, 0, { type: "purchase", source: { kind: "visible", tier: 1, index: 0 }, payment }),
    );
    expect(seatOf(next, 0).nobles).toEqual(["anne"]);
    expect(seatOf(next, 0).points).toBe(3 + card.points);
    expect(next.nobles).toEqual([]);
    expect(next.phase).toBe("awaitingAction");
    expect(next.active).toBe(1);
  });

  it("asks the player to choose when two nobles qualify at once", () => {
    const state = freshGame(2);
    setNobles(state, ["anne", "francis-i"]); // d3/s3/e3 and e3/r3/o3
    setBonuses(state, 0, { diamond: 3, sapphire: 3, emerald: 2, ruby: 3, onyx: 3 });
    const card = tier1With("emerald");
    setVisible(state, 1, 0, card.id);
    const payment = fundExactly(state, 0, card);

    const pending = expectOk(
      applyAction(state, 0, { type: "purchase", source: { kind: "visible", tier: 1, index: 0 }, payment }),
    );
    expect(pending.phase).toBe("choosingNoble");
    expect(pending.active).toBe(0);
    expect([...pending.pendingNobles].sort()).toEqual(["anne", "francis-i"]);
    expect([...legalActions(pending, 0).chooseNoble].sort()).toEqual(["anne", "francis-i"]);
  });

  it("awards only one noble per turn and leaves the other on the table", () => {
    const state = freshGame(2);
    setNobles(state, ["anne", "francis-i"]);
    setBonuses(state, 0, { diamond: 3, sapphire: 3, emerald: 2, ruby: 3, onyx: 3 });
    const card = tier1With("emerald");
    setVisible(state, 1, 0, card.id);
    const payment = fundExactly(state, 0, card);
    const pending = expectOk(
      applyAction(state, 0, { type: "purchase", source: { kind: "visible", tier: 1, index: 0 }, payment }),
    );

    const done = expectOk(applyAction(pending, 0, { type: "chooseNoble", nobleId: "francis-i" }));
    expect(seatOf(done, 0).nobles).toEqual(["francis-i"]);
    expect(done.nobles).toEqual(["anne"]);
    expect(done.pendingNobles).toEqual([]);
    expect(done.active).toBe(1);
  });

  it("refuses other actions, and nobles that are not on offer, while choosing", () => {
    const state = freshGame(2);
    setNobles(state, ["anne", "francis-i"]);
    setBonuses(state, 0, { diamond: 3, sapphire: 3, emerald: 2, ruby: 3, onyx: 3 });
    const card = tier1With("emerald");
    setVisible(state, 1, 0, card.id);
    const payment = fundExactly(state, 0, card);
    const pending = expectOk(
      applyAction(state, 0, { type: "purchase", source: { kind: "visible", tier: 1, index: 0 }, payment }),
    );

    expect(expectErr(applyAction(pending, 0, { type: "takeTwo", color: "ruby" })).code).toBe("mustChooseNoble");
    expect(expectErr(applyAction(pending, 0, { type: "chooseNoble", nobleId: "mary-stuart" })).code).toBe(
      "nobleNotPending",
    );
    // either offered noble is of course accepted
    expect(expectOk(applyAction(pending, 0, { type: "chooseNoble", nobleId: "anne" })).phase).toBe("awaitingAction");
  });

  it("resolves a deferred noble after the discard, not before it", () => {
    // A purchase only ever spends tokens, so it cannot breach the limit. The reachable path
    // is a noble left on the table from an earlier two-noble choice: it is re-checked at the
    // end of every later turn, including one that forces a discard.
    const state = freshGame(2);
    setNobles(state, ["anne"]); // diamond 3, sapphire 3, emerald 3 - already satisfied
    setBonuses(state, 0, { diamond: 3, sapphire: 3, emerald: 3 });
    setTokens(state, 0, { diamond: 3, sapphire: 3, emerald: 3 });
    setBank(state, { ruby: 4, gold: 5 });

    const pending = expectOk(applyAction(state, 0, { type: "takeTwo", color: "ruby" }));
    expect(pending.phase).toBe("discarding");
    expect(seatOf(pending, 0).nobles).toEqual([]);
    expect(pending.nobles).toEqual(["anne"]);

    const done = expectOk(applyAction(pending, 0, { type: "discardTokens", tokens: tokens({ diamond: 1 }) }));
    expect(seatOf(done, 0).nobles).toEqual(["anne"]);
    expect(seatOf(done, 0).points).toBe(3);
    expect(done.active).toBe(1);
  });

  it("does not claim a noble the player does not qualify for", () => {
    const state = freshGame(2);
    setNobles(state, ["anne"]);
    setBonuses(state, 0, { diamond: 3, sapphire: 3, emerald: 0 });
    const next = expectOk(applyAction(state, 0, { type: "takeTwo", color: "ruby" }));
    expect(seatOf(next, 0).nobles).toEqual([]);
    expect(next.nobles).toEqual(["anne"]);
  });
});

describe("end of game", () => {
  it("lets the remaining players finish the round after the target is reached", () => {
    const state = freshGame(3, 1, { targetPoints: 1 });
    const card = findCard((c) => c.tier === 1 && c.points === 1);
    setVisible(state, 1, 0, card.id);
    const payment = fundExactly(state, 0, card);

    const afterTrigger = expectOk(
      applyAction(state, 0, { type: "purchase", source: { kind: "visible", tier: 1, index: 0 }, payment }),
    );
    expect(afterTrigger.finalRound).toBe(true);
    expect(afterTrigger.phase).toBe("awaitingAction");
    expect(afterTrigger.active).toBe(1);

    const afterSeat1 = expectOk(applyAction(afterTrigger, 1, { type: "takeTwo", color: "ruby" }));
    expect(afterSeat1.phase).toBe("awaitingAction");
    expect(afterSeat1.active).toBe(2);

    const finished = expectOk(applyAction(afterSeat1, 2, { type: "takeTwo", color: "onyx" }));
    expect(finished.phase).toBe("finished");
    expect(finished.winners).toEqual([0]);
  });

  it("ends immediately when the last seat in the order triggers the target", () => {
    const state = freshGame(2, 1, { targetPoints: 1 });
    const card = findCard((c) => c.tier === 1 && c.points === 1);

    const afterSeat0 = expectOk(applyAction(state, 0, { type: "takeTwo", color: "ruby" }));
    setVisible(afterSeat0, 1, 0, card.id);
    const payment = fundExactly(afterSeat0, 1, card);

    const finished = expectOk(
      applyAction(afterSeat0, 1, { type: "purchase", source: { kind: "visible", tier: 1, index: 0 }, payment }),
    );
    expect(finished.finalRound).toBe(true);
    expect(finished.phase).toBe("finished");
    expect(finished.winners).toEqual([1]);
  });

  it("rejects all actions once finished", () => {
    const state = freshGame(2, 1, { targetPoints: 1 });
    const card = findCard((c) => c.tier === 1 && c.points === 1);
    const afterSeat0 = expectOk(applyAction(state, 0, { type: "takeTwo", color: "ruby" }));
    setVisible(afterSeat0, 1, 0, card.id);
    const payment = fundExactly(afterSeat0, 1, card);
    const finished = expectOk(
      applyAction(afterSeat0, 1, { type: "purchase", source: { kind: "visible", tier: 1, index: 0 }, payment }),
    );

    expect(expectErr(applyAction(finished, 0, { type: "takeTwo", color: "ruby" })).code).toBe("gameOver");
    expect(legalActions(finished, 0).takeTwo).toEqual([]);
  });

  it("breaks a prestige tie in favour of fewer development cards", () => {
    const state = freshGame(2, 1, { targetPoints: 3 });
    // seat 0: 3 points from one card. seat 1: 3 points from three cards.
    const bigCard = findCard((c) => c.points === 3 && c.tier === 2);
    seatOf(state, 0).purchased = [bigCard.id];
    seatOf(state, 0).points = 3;
    seatOf(state, 1).purchased = CARDS.filter((c) => c.points === 1 && c.tier === 1)
      .slice(0, 3)
      .map((c) => c.id);
    seatOf(state, 1).points = 3;
    state.finalRound = true;
    state.active = 1;

    const finished = expectOk(applyAction(state, 1, { type: "takeTwo", color: "ruby" }));
    expect(finished.phase).toBe("finished");
    expect(finished.winners).toEqual([0]);
  });

  it("declares a shared win when prestige and card count both tie", () => {
    const state = freshGame(2, 1, { targetPoints: 3 });
    const card = findCard((c) => c.points === 3 && c.tier === 2);
    const other = findCard((c) => c.points === 3 && c.tier === 2 && c.id !== card.id);
    seatOf(state, 0).purchased = [card.id];
    seatOf(state, 0).points = 3;
    seatOf(state, 1).purchased = [other.id];
    seatOf(state, 1).points = 3;
    state.finalRound = true;
    state.active = 1;

    const finished = expectOk(applyAction(state, 1, { type: "takeTwo", color: "ruby" }));
    expect(finished.winners).toEqual([0, 1]);
  });

  it("logs the final round and the result", () => {
    const state = freshGame(2, 1, { targetPoints: 1 });
    const card = findCard((c) => c.tier === 1 && c.points === 1);
    setVisible(state, 1, 0, card.id);
    const payment = fundExactly(state, 0, card);
    const triggered = expectOk(
      applyAction(state, 0, { type: "purchase", source: { kind: "visible", tier: 1, index: 0 }, payment }),
    );
    expect(triggered.log).toContainEqual({ type: "finalRound", triggeredBy: 0 });

    const finished = expectOk(applyAction(triggered, 1, { type: "takeTwo", color: "ruby" }));
    expect(finished.log.at(-1)).toEqual({ type: "gameOver", winners: [0] });
  });
});

describe("forced pass", () => {
  it("is rejected while the seat still has a legal action", () => {
    const state = freshGame(2);
    expect(expectErr(applyAction(state, 0, { type: "pass" })).code).toBe("cannotPass");
    expect(legalActions(state, 0).canPass).toBe(false);
  });

  it("is allowed, and advances the turn, when the seat is genuinely stuck", () => {
    const state = freshGame(2);
    setBank(state, {});
    setTokens(state, 0, {});
    seatOf(state, 0).reserved = ["t1-diamond-1", "t1-diamond-2", "t1-diamond-3"];
    for (const tier of [1, 2, 3] as const) {
      state.rows[tier].visible = [null, null, null, null];
      state.rows[tier].deck = [];
    }

    expect(legalActions(state, 0).canPass).toBe(true);
    const next = expectOk(applyAction(state, 0, { type: "pass" }));
    expect(next.active).toBe(1);
  });
});
