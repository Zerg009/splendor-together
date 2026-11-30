import { describe, expect, it } from "vitest";
import { cardById } from "../src/data/cards.js";
import { applyAction, cheapestPayment, effectiveCost } from "../src/rules.js";
import { GEM_COLORS, type GemColor } from "../src/types.js";
import {
  cardCosting,
  expectErr,
  expectOk,
  freshGame,
  gems,
  seatOf,
  setBank,
  setBonuses,
  setTokens,
  setVisible,
  tokens,
} from "./helpers.js";

describe("take three different", () => {
  it("takes one of each named colour and passes the turn", () => {
    const state = freshGame(2);
    const next = expectOk(
      applyAction(state, 0, { type: "takeDifferent", colors: ["diamond", "sapphire", "emerald"] }),
    );
    expect(seatOf(next, 0).tokens).toEqual(tokens({ diamond: 1, sapphire: 1, emerald: 1 }));
    expect(next.bank.diamond).toBe(3);
    expect(next.bank.ruby).toBe(4);
    expect(next.active).toBe(1);
  });

  it("rejects duplicate colours", () => {
    const state = freshGame(2);
    expect(expectErr(applyAction(state, 0, { type: "takeDifferent", colors: ["ruby", "ruby", "onyx"] })).code).toBe(
      "duplicateColor",
    );
  });

  it("rejects more than three colours", () => {
    const state = freshGame(2);
    expect(
      expectErr(applyAction(state, 0, { type: "takeDifferent", colors: [...GEM_COLORS.slice(0, 4)] })).code,
    ).toBe("tooManyColors");
  });

  it("rejects an empty take", () => {
    const state = freshGame(2);
    expect(expectErr(applyAction(state, 0, { type: "takeDifferent", colors: [] })).code).toBe("noColors");
  });

  it("rejects taking from an empty pile", () => {
    const state = freshGame(2);
    setBank(state, { diamond: 0, sapphire: 4, emerald: 4, ruby: 4, onyx: 4, gold: 5 });
    expect(
      expectErr(applyAction(state, 0, { type: "takeDifferent", colors: ["diamond", "sapphire", "emerald"] })).code,
    ).toBe("tokenUnavailable");
  });

  it("rejects taking fewer than three when three colours are available", () => {
    const state = freshGame(2);
    expect(expectErr(applyAction(state, 0, { type: "takeDifferent", colors: ["ruby", "onyx"] })).code).toBe(
      "takeNotMaximal",
    );
  });

  it("allows a short take when the bank has run down to two colours", () => {
    const state = freshGame(2);
    setBank(state, { emerald: 1, ruby: 2, gold: 5 });
    const next = expectOk(applyAction(state, 0, { type: "takeDifferent", colors: ["emerald", "ruby"] }));
    expect(seatOf(next, 0).tokens).toEqual(tokens({ emerald: 1, ruby: 1 }));
    expect(next.bank.emerald).toBe(0);
  });

  it("allows a single-token take when only one colour remains", () => {
    const state = freshGame(2);
    setBank(state, { onyx: 2, gold: 5 });
    const next = expectOk(applyAction(state, 0, { type: "takeDifferent", colors: ["onyx"] }));
    expect(seatOf(next, 0).tokens.onyx).toBe(1);
  });

  it("permits short takes when the maximal-take rule is switched off", () => {
    const state = freshGame(2, 1, { requireMaximalTake: false });
    const next = expectOk(applyAction(state, 0, { type: "takeDifferent", colors: ["ruby"] }));
    expect(seatOf(next, 0).tokens.ruby).toBe(1);
  });
});

describe("take two of the same colour", () => {
  it("takes two when the pile has at least four", () => {
    const state = freshGame(2); // 2 players => 4 per colour
    const next = expectOk(applyAction(state, 0, { type: "takeTwo", color: "ruby" }));
    expect(seatOf(next, 0).tokens.ruby).toBe(2);
    expect(next.bank.ruby).toBe(2);
  });

  it("is rejected when the pile has only three", () => {
    const state = freshGame(2);
    setBank(state, { ruby: 3, gold: 5 });
    expect(expectErr(applyAction(state, 0, { type: "takeTwo", color: "ruby" })).code).toBe("pileTooSmall");
  });

  it("is rejected at exactly one below the threshold even mid-game", () => {
    const state = freshGame(4); // 7 per colour
    setBank(state, { emerald: 3 });
    expect(expectErr(applyAction(state, 0, { type: "takeTwo", color: "emerald" })).code).toBe("pileTooSmall");
  });
});

describe("reserve", () => {
  it("takes the card and one gold, and refills the board slot", () => {
    const state = freshGame(2);
    const target = state.rows[1].visible[0] as string;
    const next = expectOk(applyAction(state, 0, { type: "reserve", source: { kind: "visible", tier: 1, index: 0 } }));

    expect(seatOf(next, 0).reserved).toEqual([target]);
    expect(seatOf(next, 0).tokens.gold).toBe(1);
    expect(next.bank.gold).toBe(4);
    expect(next.rows[1].visible[0]).not.toBe(target);
    expect(next.rows[1].visible[0]).not.toBeNull();
    expect(next.rows[1].deck).toHaveLength(state.rows[1].deck.length - 1);
  });

  it("can reserve blind from the top of a deck", () => {
    const state = freshGame(2);
    const top = state.rows[3].deck[state.rows[3].deck.length - 1] as string;
    const next = expectOk(applyAction(state, 0, { type: "reserve", source: { kind: "deck", tier: 3 } }));

    expect(seatOf(next, 0).reserved).toEqual([top]);
    expect(next.rows[3].deck).toHaveLength(state.rows[3].deck.length - 1);
    // the face-up row is untouched by a blind reserve
    expect(next.rows[3].visible).toEqual(state.rows[3].visible);
    expect(next.log.at(-1)).toMatchObject({ type: "reserve", blind: true });
  });

  it("still reserves when no gold is left, just without the gold", () => {
    const state = freshGame(2);
    setBank(state, { diamond: 4, sapphire: 4, emerald: 4, ruby: 4, onyx: 4, gold: 0 });
    const next = expectOk(applyAction(state, 0, { type: "reserve", source: { kind: "visible", tier: 1, index: 1 } }));
    expect(seatOf(next, 0).reserved).toHaveLength(1);
    expect(seatOf(next, 0).tokens.gold).toBe(0);
    expect(next.log.at(-1)).toMatchObject({ type: "reserve", gold: false });
  });

  it("can be configured to forbid reserving without gold", () => {
    const state = freshGame(2, 1, { allowReserveWithoutGold: false });
    setBank(state, { gold: 0 });
    expect(
      expectErr(applyAction(state, 0, { type: "reserve", source: { kind: "visible", tier: 1, index: 0 } })).code,
    ).toBe("noGold");
  });

  it("caps the reserve at three cards", () => {
    const state = freshGame(2);
    seatOf(state, 0).reserved = ["t1-diamond-1", "t1-diamond-2", "t1-diamond-3"];
    expect(
      expectErr(applyAction(state, 0, { type: "reserve", source: { kind: "visible", tier: 1, index: 0 } })).code,
    ).toBe("reserveLimit");
  });

  it("rejects an empty board slot and an empty deck", () => {
    const state = freshGame(2);
    setVisible(state, 2, 2, null);
    expect(
      expectErr(applyAction(state, 0, { type: "reserve", source: { kind: "visible", tier: 2, index: 2 } })).code,
    ).toBe("noSuchCard");

    state.rows[2].deck = [];
    expect(expectErr(applyAction(state, 0, { type: "reserve", source: { kind: "deck", tier: 2 } })).code).toBe(
      "emptyDeck",
    );
  });

  it("leaves a gap when the deck is exhausted", () => {
    const state = freshGame(2);
    state.rows[1].deck = [];
    const next = expectOk(applyAction(state, 0, { type: "reserve", source: { kind: "visible", tier: 1, index: 0 } }));
    expect(next.rows[1].visible[0]).toBeNull();
  });
});

describe("purchase", () => {
  it("pays in gems, banks the tokens, and grants the bonus and prestige", () => {
    const state = freshGame(2);
    const card = cardCosting(1, { sapphire: 3 });
    setVisible(state, 1, 0, card.id);
    setTokens(state, 0, { sapphire: 3, ruby: 1 });

    const next = expectOk(
      applyAction(state, 0, {
        type: "purchase",
        source: { kind: "visible", tier: 1, index: 0 },
        payment: tokens({ sapphire: 3 }),
      }),
    );
    const me = seatOf(next, 0);
    expect(me.purchased).toEqual([card.id]);
    expect(me.bonuses[card.bonus]).toBe(1);
    expect(me.points).toBe(card.points);
    expect(me.tokens).toEqual(tokens({ ruby: 1 }));
    expect(next.bank.sapphire).toBe(state.bank.sapphire + 3);
    expect(next.rows[1].visible[0]).not.toBe(card.id);
  });

  it("applies card bonuses as a permanent discount", () => {
    const state = freshGame(2);
    const card = cardCosting(1, { sapphire: 3 });
    setVisible(state, 1, 0, card.id);
    setBonuses(state, 0, { sapphire: 2 });
    setTokens(state, 0, { sapphire: 1 });

    expect(effectiveCost(card, gems({ sapphire: 2 })).sapphire).toBe(1);
    const next = expectOk(
      applyAction(state, 0, {
        type: "purchase",
        source: { kind: "visible", tier: 1, index: 0 },
        payment: tokens({ sapphire: 1 }),
      }),
    );
    expect(seatOf(next, 0).tokens.sapphire).toBe(0);
  });

  it("lets gold cover the shortfall", () => {
    const state = freshGame(2);
    const card = cardCosting(1, { sapphire: 3 });
    setVisible(state, 1, 0, card.id);
    setTokens(state, 0, { sapphire: 1, gold: 2 });

    const next = expectOk(
      applyAction(state, 0, {
        type: "purchase",
        source: { kind: "visible", tier: 1, index: 0 },
        payment: tokens({ sapphire: 1, gold: 2 }),
      }),
    );
    expect(seatOf(next, 0).tokens).toEqual(tokens());
    expect(next.bank.gold).toBe(state.bank.gold + 2);
  });

  it("allows spending gold even when real gems are available, which is a real choice", () => {
    const state = freshGame(2);
    const card = cardCosting(1, { sapphire: 3 });
    setVisible(state, 1, 0, card.id);
    setTokens(state, 0, { sapphire: 3, gold: 3 });

    const next = expectOk(
      applyAction(state, 0, {
        type: "purchase",
        source: { kind: "visible", tier: 1, index: 0 },
        payment: tokens({ sapphire: 1, gold: 2 }),
      }),
    );
    expect(seatOf(next, 0).tokens).toEqual(tokens({ sapphire: 2, gold: 1 }));
  });

  it("rejects paying more of a gem than the card costs", () => {
    const state = freshGame(2);
    const card = cardCosting(1, { sapphire: 3 });
    setVisible(state, 1, 0, card.id);
    setTokens(state, 0, { sapphire: 4 });

    expect(
      expectErr(
        applyAction(state, 0, {
          type: "purchase",
          source: { kind: "visible", tier: 1, index: 0 },
          payment: tokens({ sapphire: 4 }),
        }),
      ).code,
    ).toBe("overpaid");
  });

  it("rejects a payment that does not cover the cost", () => {
    const state = freshGame(2);
    const card = cardCosting(1, { sapphire: 3 });
    setVisible(state, 1, 0, card.id);
    setTokens(state, 0, { sapphire: 2 });

    expect(
      expectErr(
        applyAction(state, 0, {
          type: "purchase",
          source: { kind: "visible", tier: 1, index: 0 },
          payment: tokens({ sapphire: 2 }),
        }),
      ).code,
    ).toBe("cannotAfford");
  });

  it("rejects offering more gold than the shortfall", () => {
    const state = freshGame(2);
    const card = cardCosting(1, { sapphire: 3 });
    setVisible(state, 1, 0, card.id);
    setTokens(state, 0, { sapphire: 3, gold: 2 });

    expect(
      expectErr(
        applyAction(state, 0, {
          type: "purchase",
          source: { kind: "visible", tier: 1, index: 0 },
          payment: tokens({ sapphire: 3, gold: 1 }),
        }),
      ).code,
    ).toBe("paymentMismatch");
  });

  it("rejects spending tokens the player does not hold", () => {
    const state = freshGame(2);
    const card = cardCosting(1, { sapphire: 3 });
    setVisible(state, 1, 0, card.id);
    setTokens(state, 0, {});

    expect(
      expectErr(
        applyAction(state, 0, {
          type: "purchase",
          source: { kind: "visible", tier: 1, index: 0 },
          payment: tokens({ sapphire: 3 }),
        }),
      ).code,
    ).toBe("insufficientTokens");
  });

  it("rejects negative and fractional payments", () => {
    const state = freshGame(2);
    const card = cardCosting(1, { sapphire: 3 });
    setVisible(state, 1, 0, card.id);
    setTokens(state, 0, { sapphire: 3 });

    for (const bad of [tokens({ sapphire: -1 }), { ...tokens({ sapphire: 1.5 }) }]) {
      expect(
        expectErr(
          applyAction(state, 0, {
            type: "purchase",
            source: { kind: "visible", tier: 1, index: 0 },
            payment: bad,
          }),
        ).code,
      ).toBe("paymentMismatch");
    }
  });

  it("buys from the reserve and removes it from hand without touching the board", () => {
    const state = freshGame(2);
    const card = cardCosting(1, { sapphire: 3 });
    seatOf(state, 0).reserved = [card.id];
    setTokens(state, 0, { sapphire: 3 });
    const boardBefore = JSON.stringify(state.rows);

    const next = expectOk(
      applyAction(state, 0, {
        type: "purchase",
        source: { kind: "reserved", cardId: card.id },
        payment: tokens({ sapphire: 3 }),
      }),
    );
    expect(seatOf(next, 0).reserved).toEqual([]);
    expect(seatOf(next, 0).purchased).toEqual([card.id]);
    expect(JSON.stringify(next.rows)).toBe(boardBefore);
  });

  it("rejects buying a card that is not actually reserved", () => {
    const state = freshGame(2);
    setTokens(state, 0, { sapphire: 3, diamond: 3, emerald: 3 });
    expect(
      expectErr(
        applyAction(state, 0, {
          type: "purchase",
          source: { kind: "reserved", cardId: "t1-diamond-6" },
          payment: tokens({ sapphire: 3 }),
        }),
      ).code,
    ).toBe("noSuchCard");
  });
});

describe("cheapestPayment", () => {
  it("prefers real gems and uses gold only for the shortfall", () => {
    const card = cardById("t3-diamond-1");
    const player = { ...seatOf(freshGame(2), 0) };
    player.tokens = tokens({ diamond: 7, sapphire: 7, emerald: 7, ruby: 7, onyx: 7, gold: 5 });
    player.bonuses = gems();
    const payment = cheapestPayment(card, player);
    expect(payment).not.toBeNull();
    const need = effectiveCost(card, player.bonuses);
    const covered = GEM_COLORS.reduce((n, c) => n + (payment as Record<GemColor, number>)[c], 0);
    expect(covered + (payment?.gold ?? 0)).toBe(GEM_COLORS.reduce((n, c) => n + need[c], 0));
  });

  it("returns null when even gold cannot cover the cost", () => {
    const card = cardCosting(1, { sapphire: 3 });
    const player = { ...seatOf(freshGame(2), 0) };
    player.tokens = tokens({ sapphire: 1, gold: 1 });
    player.bonuses = gems();
    expect(cheapestPayment(card, player)).toBeNull();
  });
});

describe("turn ownership", () => {
  it("rejects actions from a seat that is not active", () => {
    const state = freshGame(3);
    expect(expectErr(applyAction(state, 1, { type: "takeTwo", color: "ruby" })).code).toBe("notYourTurn");
    expect(expectErr(applyAction(state, 99, { type: "takeTwo", color: "ruby" })).code).toBe("notYourTurn");
  });

  it("cycles seats and counts rounds", () => {
    let state = freshGame(3);
    for (const seat of [0, 1, 2]) {
      expect(state.active).toBe(seat);
      expect(state.round).toBe(0);
      state = expectOk(
        applyAction(state, seat, { type: "takeDifferent", colors: ["diamond", "sapphire", "emerald"] }),
      );
    }
    expect(state.active).toBe(0);
    expect(state.round).toBe(1);
  });

  it("never mutates the state it was given", () => {
    const state = freshGame(2);
    const before = JSON.stringify(state);
    expectOk(applyAction(state, 0, { type: "takeTwo", color: "ruby" }));
    expect(JSON.stringify(state)).toBe(before);
  });

  it("bumps the version on every applied action", () => {
    const state = freshGame(2);
    const next = expectOk(applyAction(state, 0, { type: "takeTwo", color: "ruby" }));
    expect(next.version).toBe(state.version + 1);
  });
});
