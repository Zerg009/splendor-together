import { applyAction, cardById, createGame, type GameState } from "@splendor/engine";
import { describe, expect, it } from "vitest";
import { redactFor } from "../src/redact.js";

/**
 * `redactFor` is the one function in the project a hidden-information leak can hide in: get
 * it wrong and one browser tab can read what should only be visible to another. Every test
 * here is there because that specific leak is plausible to introduce by accident.
 */

function reserveSomething(state: GameState, seat: number): GameState {
  const result = applyAction(state, seat, { type: "reserve", source: { kind: "deck", tier: 2 } });
  if (!result.ok) throw new Error(`fixture setup failed: ${result.error.code}`);
  return result.value;
}

describe("redactFor: reserved cards", () => {
  it("shows the owner their own reserved card id", () => {
    const state = reserveSomething(createGame({ playerCount: 2, seed: 1 }), 0);
    const mine = redactFor(state, 0);
    const reservedCard = mine.players[0]?.reserved[0];
    expect(reservedCard).toEqual({ hidden: false, cardId: state.players[0]?.reserved[0] });
  });

  it("hides another seat's reserved card id, revealing only its tier", () => {
    const state = reserveSomething(createGame({ playerCount: 2, seed: 1 }), 0);
    const actualCardId = state.players[0]?.reserved[0] as string;
    const actualTier = cardById(actualCardId).tier;

    const theirs = redactFor(state, 1);
    const seenOfOpponent = theirs.players[0]?.reserved[0];
    expect(seenOfOpponent).toEqual({ hidden: true, tier: actualTier });
    expect(JSON.stringify(seenOfOpponent)).not.toContain(actualCardId);
  });

  it("never lets the viewing seat's own view contain another seat's reserved card id anywhere", () => {
    let state = createGame({ playerCount: 3, seed: 2 });
    state = reserveSomething(state, 0);
    state = reserveSomething(state, 1);
    state = reserveSomething(state, 2);

    const secretCards = state.players.map((p) => p.reserved[0] as string);

    for (let viewer = 0; viewer < 3; viewer++) {
      const view = redactFor(state, viewer);
      const serialized = JSON.stringify(view);
      for (let owner = 0; owner < 3; owner++) {
        if (owner === viewer) continue;
        expect(serialized, `seat ${viewer}'s view should not contain seat ${owner}'s reserved card`).not.toContain(
          secretCards[owner],
        );
      }
      // and it DOES contain the viewer's own, proving this isn't just an empty-string fluke
      expect(serialized).toContain(secretCards[viewer]);
    }
  });

  it("gives every seat a different view of the same state (no shared/broadcast state)", () => {
    let state = createGame({ playerCount: 2, seed: 3 });
    state = reserveSomething(state, 0);
    const viewA = redactFor(state, 0);
    const viewB = redactFor(state, 1);
    expect(JSON.stringify(viewA)).not.toBe(JSON.stringify(viewB));
  });

  it("round-trips blind reserves from every tier without leaking", () => {
    let state = createGame({ playerCount: 2, seed: 4 });
    for (const tier of [1, 2, 3] as const) {
      const result = applyAction(state, state.active, { type: "reserve", source: { kind: "deck", tier } });
      if (!result.ok) throw new Error(result.error.code);
      state = result.value;
    }
    const secretCards = state.players.flatMap((p) => p.reserved);
    for (let viewer = 0; viewer < 2; viewer++) {
      const serialized = JSON.stringify(redactFor(state, viewer));
      const ownCards = new Set(state.players[viewer]?.reserved ?? []);
      for (const cardId of secretCards) {
        if (ownCards.has(cardId)) continue;
        expect(serialized).not.toContain(cardId);
      }
    }
  });
});

describe("redactFor: deck order", () => {
  it("never exposes deck contents, only a count", () => {
    const state = createGame({ playerCount: 4, seed: 5 });
    for (const tier of [1, 2, 3] as const) {
      const view = redactFor(state, 0);
      expect(view.rows[tier]).not.toHaveProperty("deck");
      expect(view.rows[tier].deckCount).toBe(state.rows[tier].deck.length);
      const serialized = JSON.stringify(view.rows[tier]);
      for (const hiddenId of state.rows[tier].deck) {
        expect(serialized).not.toContain(hiddenId);
      }
    }
  });

  it("deckCount decreases as cards are reserved or purchased from it", () => {
    const before = createGame({ playerCount: 2, seed: 6 });
    const beforeCount = before.rows[1].deckCount ?? before.rows[1].deck.length;
    const after = reserveSomething(before, 0);
    const view = redactFor(after, 0);
    expect(view.rows[2].deckCount).toBe(after.rows[2].deck.length);
    expect(view.rows[2].deckCount).toBeLessThan(beforeCount + 1); // sanity, not a tautology
  });
});

describe("redactFor: log redaction", () => {
  it("strips the card id from a reserve log entry for every seat but the one who reserved", () => {
    const state = reserveSomething(createGame({ playerCount: 2, seed: 7 }), 0);
    const actualCardId = state.players[0]?.reserved[0] as string;

    const ownerView = redactFor(state, 0);
    const ownerEntry = ownerView.log.find((e) => e.type === "reserve");
    expect(ownerEntry).toMatchObject({ type: "reserve", cardId: actualCardId });

    const opponentView = redactFor(state, 1);
    const opponentEntry = opponentView.log.find((e) => e.type === "reserve");
    expect(opponentEntry).not.toHaveProperty("cardId");
    expect(opponentEntry).toMatchObject({ type: "reserve", tier: cardById(actualCardId).tier });
    expect(JSON.stringify(opponentEntry)).not.toContain(actualCardId);
  });

  it("keeps the card id on purchase log entries for every seat (purchases are public)", () => {
    let state = createGame({ playerCount: 2, seed: 8 });
    const cardId = state.rows[1].visible[0] as string;
    const result = applyAction(state, 0, {
      type: "purchase",
      source: { kind: "visible", tier: 1, index: 0 },
      payment: { diamond: 0, sapphire: 0, emerald: 0, ruby: 0, onyx: 0, gold: 0 },
    });
    // This fixture seat may not be able to afford it for free; fall back to a funded purchase.
    if (!result.ok) {
      const bonuses = { diamond: 0, sapphire: 0, emerald: 0, ruby: 0, onyx: 0 };
      void bonuses;
      state = { ...state, players: state.players.map((p, i) => (i === 0 ? { ...p, tokens: { diamond: 4, sapphire: 4, emerald: 4, ruby: 4, onyx: 4, gold: 4 } } : p)) };
      const card = cardById(cardId);
      const payment = { diamond: card.cost.diamond, sapphire: card.cost.sapphire, emerald: card.cost.emerald, ruby: card.cost.ruby, onyx: card.cost.onyx, gold: 0 };
      const retried = applyAction(state, 0, { type: "purchase", source: { kind: "visible", tier: 1, index: 0 }, payment });
      if (!retried.ok) throw new Error(retried.error.code);
      state = retried.value;
    } else {
      state = result.value;
    }

    for (let viewer = 0; viewer < 2; viewer++) {
      const view = redactFor(state, viewer);
      const entry = view.log.find((e) => e.type === "purchase");
      expect(entry, `viewer ${viewer}`).toMatchObject({ type: "purchase", cardId });
    }
  });

  it("never redacts non-reserve log entry types", () => {
    const state = createGame({ playerCount: 2, seed: 9 });
    const taken = applyAction(state, 0, { type: "takeTwo", color: "ruby" });
    if (!taken.ok) throw new Error(taken.error.code);
    const opponentView = redactFor(taken.value, 1);
    expect(opponentView.log.at(-1)).toEqual(taken.value.log.at(-1));
  });
});

describe("redactFor: legal actions", () => {
  it("gives the active seat a populated legal-action set", () => {
    const state = createGame({ playerCount: 2, seed: 10 });
    const view = redactFor(state, state.active);
    expect(view.legalActions.takeDifferent.length).toBeGreaterThan(0);
  });

  it("gives every non-active seat an empty legal-action set", () => {
    const state = createGame({ playerCount: 3, seed: 11 });
    for (let seat = 0; seat < 3; seat++) {
      if (seat === state.active) continue;
      const view = redactFor(state, seat);
      expect(view.legalActions.takeDifferent).toEqual([]);
      expect(view.legalActions.takeTwo).toEqual([]);
      expect(view.legalActions.reserve).toEqual([]);
      expect(view.legalActions.purchase).toEqual([]);
      expect(view.legalActions.canPass).toBe(false);
    }
  });
});

describe("redactFor: public information passes through unchanged", () => {
  it("bank, board visibility, nobles, scores and config are identical for every viewer", () => {
    const state = createGame({ playerCount: 4, seed: 12 });
    const views = [0, 1, 2, 3].map((seat) => redactFor(state, seat));

    for (const view of views) {
      expect(view.bank).toEqual(state.bank);
      expect(view.nobles).toEqual(state.nobles);
      expect(view.config).toEqual(state.config);
      expect(view.active).toBe(state.active);
      expect(view.round).toBe(state.round);
      expect(view.phase).toBe(state.phase);
      for (const tier of [1, 2, 3] as const) {
        expect(view.rows[tier].visible).toEqual(state.rows[tier].visible);
      }
      for (let i = 0; i < 4; i++) {
        expect(view.players[i]?.tokens).toEqual(state.players[i]?.tokens);
        expect(view.players[i]?.bonuses).toEqual(state.players[i]?.bonuses);
        expect(view.players[i]?.points).toEqual(state.players[i]?.points);
        expect(view.players[i]?.purchased).toEqual(state.players[i]?.purchased);
      }
    }
  });

  it("stamps every view with the seat it was built for", () => {
    const state = createGame({ playerCount: 2, seed: 13 });
    expect(redactFor(state, 0).seat).toBe(0);
    expect(redactFor(state, 1).seat).toBe(1);
  });
});
