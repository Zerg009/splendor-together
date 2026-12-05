import { type Card, type LegalActions, cardById } from "@splendor/engine";
import type { RedactedPlayer } from "@splendor/protocol";
import { describe, expect, it } from "vitest";
import { type TurnContext, affordanceOf, canAfford, describeTurn, missingGems } from "../src/lib/turnPrompt.js";

const NAMES = ["Alice", "Bob"];

const NO_ACTIONS: LegalActions = {
  takeDifferent: [],
  takeTwo: [],
  reserve: [],
  purchase: [],
  mustDiscard: 0,
  chooseNoble: [],
  canPass: false,
};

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

function ctx(overrides: Partial<TurnContext> = {}): TurnContext {
  return {
    seat: 0,
    active: 0,
    phase: "awaitingAction",
    legalActions: NO_ACTIONS,
    reservedCount: 0,
    maxReserved: 3,
    playerCount: 2,
    ...overrides,
  };
}

/** A real card so the cost maths is exercised against actual game data. */
const THREE_SAPPHIRE: Card = cardById("t1-diamond-6"); // cost: 3 sapphire

describe("missingGems / canAfford", () => {
  it("reports nothing missing when the player holds the exact gems", () => {
    const p = player({ tokens: { diamond: 0, sapphire: 3, emerald: 0, ruby: 0, onyx: 0, gold: 0 } });
    expect(missingGems(THREE_SAPPHIRE, p)).toBeNull();
    expect(canAfford(THREE_SAPPHIRE, p)).toBe(true);
  });

  it("reports the per-colour shortfall when the player is short", () => {
    const p = player({ tokens: { diamond: 0, sapphire: 1, emerald: 0, ruby: 0, onyx: 0, gold: 0 } });
    const short = missingGems(THREE_SAPPHIRE, p);
    expect(short).toEqual({ byColor: { sapphire: 2 }, total: 2 });
    expect(canAfford(THREE_SAPPHIRE, p)).toBe(false);
  });

  it("lets gold cover the shortfall", () => {
    const p = player({ tokens: { diamond: 0, sapphire: 1, emerald: 0, ruby: 0, onyx: 0, gold: 2 } });
    expect(missingGems(THREE_SAPPHIRE, p)).toBeNull();
    expect(canAfford(THREE_SAPPHIRE, p)).toBe(true);
  });

  it("subtracts gold from the total but still names the colours needed", () => {
    const p = player({ tokens: { diamond: 0, sapphire: 0, emerald: 0, ruby: 0, onyx: 0, gold: 1 } });
    expect(missingGems(THREE_SAPPHIRE, p)).toEqual({ byColor: { sapphire: 3 }, total: 2 });
  });

  it("applies card bonuses as a permanent discount before counting the shortfall", () => {
    const p = player({
      tokens: { diamond: 0, sapphire: 1, emerald: 0, ruby: 0, onyx: 0, gold: 0 },
      bonuses: { diamond: 0, sapphire: 2, emerald: 0, ruby: 0, onyx: 0 },
    });
    expect(missingGems(THREE_SAPPHIRE, p)).toBeNull();
  });
});

describe("describeTurn", () => {
  it("names the player being waited on when it is not your turn", () => {
    const prompt = describeTurn(ctx({ seat: 0, active: 1 }), NAMES);
    expect(prompt.headline).toBe("Waiting for Bob…");
    expect(prompt.options).toEqual([]);
    expect(prompt.tone).toBe("idle");
  });

  it("falls back to a seat label when a name is missing", () => {
    expect(describeTurn(ctx({ seat: 0, active: 3 }), NAMES).headline).toBe("Waiting for Seat 3…");
  });

  it("lists every action that is actually legal", () => {
    const prompt = describeTurn(
      ctx({
        legalActions: {
          ...NO_ACTIONS,
          purchase: [{ source: { kind: "visible", tier: 1, index: 0 }, cardId: "t1-diamond-6", payment: { diamond: 0, sapphire: 3, emerald: 0, ruby: 0, onyx: 0, gold: 0 }, goldNeeded: 0 }],
          takeDifferent: [["diamond", "sapphire", "emerald"]],
          takeTwo: ["ruby"],
          reserve: [{ kind: "deck", tier: 1 }],
        },
      }),
      NAMES,
    );
    expect(prompt.headline).toBe("Your turn");
    expect(prompt.tone).toBe("yours");
    expect(prompt.options).toEqual([
      { kind: "buy", label: "buy a card" },
      { kind: "takeDifferent", label: "take 3 different gems", detail: "ruby, onyx are out", colors: ["diamond", "sapphire", "emerald"] },
      { kind: "takeTwo", label: "take 2 of one colour", colors: ["ruby"] },
      { kind: "reserve", label: "reserve any card or deck", detail: "3 slots free" },
    ]);
    expect(prompt.hint).toBeUndefined();
  });

  it("counts affordable cards when there is more than one", () => {
    const option = { source: { kind: "visible", tier: 1, index: 0 } as const, cardId: "x", payment: { diamond: 0, sapphire: 0, emerald: 0, ruby: 0, onyx: 0, gold: 0 }, goldNeeded: 0 };
    const prompt = describeTurn(ctx({ legalActions: { ...NO_ACTIONS, purchase: [option, option, option] } }), NAMES);
    expect(prompt.options[0]).toEqual({ kind: "buy", label: "buy a card", detail: "3 affordable" });
  });

  it("never mentions buying when nothing is affordable, and explains why", () => {
    const prompt = describeTurn(
      ctx({
        legalActions: {
          ...NO_ACTIONS,
          takeDifferent: [["diamond", "sapphire", "emerald"]],
          reserve: [{ kind: "deck", tier: 1 }],
        },
      }),
      NAMES,
    );
    expect(prompt.options.some((o) => o.kind === "buy")).toBe(false);
    expect(prompt.hint).toBe("You can't afford any card yet — take gems or reserve a card.");
  });

  it("drops the reserve suggestion from the hint when reserving is also unavailable", () => {
    const prompt = describeTurn(
      ctx({ legalActions: { ...NO_ACTIONS, takeDifferent: [["diamond", "sapphire", "emerald"]] } }),
      NAMES,
    );
    expect(prompt.hint).toBe("You can't afford any card yet — take gems.");
  });

  it("explains a full reserve rather than silently omitting the option", () => {
    const option = { source: { kind: "visible", tier: 1, index: 0 } as const, cardId: "x", payment: { diamond: 0, sapphire: 0, emerald: 0, ruby: 0, onyx: 0, gold: 0 }, goldNeeded: 0 };
    const prompt = describeTurn(
      ctx({ legalActions: { ...NO_ACTIONS, purchase: [option] }, reservedCount: 3, maxReserved: 3 }),
      NAMES,
    );
    expect(prompt.options.some((o) => o.kind === "reserve")).toBe(false);
    expect(prompt.hint).toBe("Reserve full — you already hold 3 reserved cards.");
  });

  it("offers passing only when the engine says the seat is stuck", () => {
    expect(describeTurn(ctx({ legalActions: { ...NO_ACTIONS, canPass: true } }), NAMES).options).toContainEqual({ kind: "pass", label: "pass" });
    expect(describeTurn(ctx(), NAMES).options.some((o) => o.kind === "pass")).toBe(false);
  });

  it("takes over the prompt while discarding", () => {
    const prompt = describeTurn(
      ctx({ phase: "discarding", legalActions: { ...NO_ACTIONS, mustDiscard: 2 } }),
      NAMES,
    );
    expect(prompt.headline).toBe("Too many tokens — discard 2");
    expect(prompt.tone).toBe("urgent");
    expect(prompt.options).toEqual([]);
  });

  it("takes over the prompt while choosing a noble", () => {
    const prompt = describeTurn(ctx({ phase: "choosingNoble" }), NAMES);
    expect(prompt.headline).toBe("Choose which noble visits you");
    expect(prompt.tone).toBe("urgent");
  });

  it("reports the game being over regardless of whose turn it was", () => {
    expect(describeTurn(ctx({ phase: "finished", active: 1 }), NAMES).headline).toBe("Game over");
  });

  it("handles a short take when the bank has run low", () => {
    const prompt = describeTurn(ctx({ legalActions: { ...NO_ACTIONS, takeDifferent: [["ruby"]] } }), NAMES);
    expect(prompt.options).toContainEqual({ kind: "takeDifferent", label: "take 1 gem", colors: ["ruby"] });
  });

  it("names who the turn passes to next, wrapping around the seat order", () => {
    expect(describeTurn(ctx({ seat: 0, active: 0, playerCount: 3 }), ["Alice", "Bob", "Carol"]).passesTo).toBe("Bob");
    expect(describeTurn(ctx({ seat: 2, active: 2, playerCount: 3 }), ["Alice", "Bob", "Carol"]).passesTo).toBe("Alice");
  });

  it("never names who's next outside your own turn", () => {
    expect(describeTurn(ctx({ seat: 0, active: 1 }), NAMES).passesTo).toBeUndefined();
    expect(describeTurn(ctx({ phase: "discarding", legalActions: { ...NO_ACTIONS, mustDiscard: 1 } }), NAMES).passesTo).toBeUndefined();
  });
});

describe("affordanceOf", () => {
  it("glows a card that is buyable this instant", () => {
    expect(affordanceOf({ buyableNow: true, affordable: true, judging: true })).toBe("buyable");
  });

  it("rings a card you could pay for when the rules don't let you buy yet", () => {
    expect(affordanceOf({ buyableNow: false, affordable: true, judging: false })).toBe("affordable");
  });

  it("shades what you can't afford while you are choosing between cards", () => {
    expect(affordanceOf({ buyableNow: false, affordable: false, judging: true })).toBe("unaffordable");
  });

  it("leaves cards alone during someone else's turn, instead of greying the whole board", () => {
    expect(affordanceOf({ buyableNow: false, affordable: false, judging: false })).toBe("idle");
  });
});
