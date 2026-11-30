import type { Tier } from "@splendor/engine";
import type { RedactedLogEntry } from "@splendor/protocol";
import { describe, expect, it } from "vitest";
import { type FlightScene, anchors, pendingRange, planFlights, vanishedFrom } from "../src/lib/flight.js";

/** A scene where nothing changed, for the entries that don't need to consult the rows. */
function row(ids: readonly (string | null)[]): { readonly visible: readonly (string | null)[] } {
  return { visible: ids };
}

function scene(
  before: Partial<Record<Tier, readonly (string | null)[]>>,
  after: Partial<Record<Tier, readonly (string | null)[]>> = before,
): FlightScene {
  const build = (src: Partial<Record<Tier, readonly (string | null)[]>>) => ({
    1: row(src[1] ?? []),
    2: row(src[2] ?? []),
    3: row(src[3] ?? []),
  });
  return { before: build(before), after: build(after) };
}

const STILL = scene({});

describe("pendingRange", () => {
  it("adopts the first log it sees without animating it", () => {
    expect(pendingRange(null, 40)).toBeNull();
  });

  it("returns the newly appended slice", () => {
    expect(pendingRange(5, 7)).toEqual({ start: 5, end: 7 });
  });

  it("stays quiet when nothing was appended", () => {
    expect(pendingRange(7, 7)).toBeNull();
  });

  it("stays quiet when the log went backwards, which means a different game", () => {
    expect(pendingRange(20, 3)).toBeNull();
  });

  it("refuses to replay a reconnect's worth of catch-up", () => {
    expect(pendingRange(1, 200)).toBeNull();
  });
});

describe("vanishedFrom", () => {
  it("names the card that left the row", () => {
    const s = scene({ 1: ["t1-diamond-1", "t1-diamond-2"] }, { 1: ["t1-diamond-9", "t1-diamond-2"] });
    expect(vanishedFrom(s, 1)).toBe("t1-diamond-1");
  });

  it("handles a row that shrank because the deck ran out", () => {
    const s = scene({ 2: ["t2-onyx-1", "t2-onyx-2"] }, { 2: [null, "t2-onyx-2"] });
    expect(vanishedFrom(s, 2)).toBe("t2-onyx-1");
  });

  it("gives up when more than one card moved, because that is not a single action", () => {
    const s = scene({ 1: ["t1-diamond-1", "t1-diamond-2"] }, { 1: ["t1-diamond-8", "t1-diamond-9"] });
    expect(vanishedFrom(s, 1)).toBeNull();
  });

  it("gives up when nothing moved", () => {
    expect(vanishedFrom(scene({ 1: ["t1-diamond-1"] }), 1)).toBeNull();
  });
});

describe("planFlights", () => {
  it("flies one token per gem taken, from the right pile to the right seat", () => {
    const entry: RedactedLogEntry = {
      type: "takeTokens",
      seat: 2,
      tokens: { diamond: 1, ruby: 2 },
    };
    const flights = planFlights(entry, 4, STILL);

    expect(flights).toHaveLength(3);
    expect(flights.map((f) => f.from)).toEqual([anchors.bank("diamond"), anchors.bank("ruby"), anchors.bank("ruby")]);
    expect(new Set(flights.map((f) => f.to))).toEqual(new Set([anchors.tokens(2)]));
    // Staggered, so three gems read as three gems rather than one blur.
    expect(flights.map((f) => f.delay)).toEqual([...flights.map((f) => f.delay)].sort((a, b) => a - b));
    expect(new Set(flights.map((f) => f.delay)).size).toBe(3);
  });

  it("gives every flight a distinct id", () => {
    const entry: RedactedLogEntry = { type: "takeTokens", seat: 0, tokens: { ruby: 2, onyx: 1 } };
    const ids = planFlights(entry, 1, STILL).map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("sends discarded tokens back to the bank", () => {
    const entry: RedactedLogEntry = { type: "discard", seat: 1, tokens: { onyx: 2 } };
    const flights = planFlights(entry, 9, STILL);

    expect(flights).toHaveLength(2);
    expect(flights[0]?.from).toBe(anchors.tokens(1));
    expect(flights[0]?.to).toBe(anchors.bank("onyx"));
  });

  it("flies a purchased card to its buyer and the payment back to the bank", () => {
    const entry: RedactedLogEntry = {
      type: "purchase",
      seat: 3,
      cardId: "t2-onyx-1",
      payment: { sapphire: 2, gold: 1 },
    };
    const flights = planFlights(entry, 11, STILL);

    const card = flights[0];
    expect(card?.from).toBe(anchors.card("t2-onyx-1"));
    expect(card?.to).toBe(anchors.tableau(3));
    expect(card?.body).toEqual({ shape: "card", cardId: "t2-onyx-1" });
    expect(card?.delay).toBe(0);

    const payment = flights.slice(1);
    expect(payment).toHaveLength(3);
    expect(payment.map((f) => f.to)).toEqual([anchors.bank("sapphire"), anchors.bank("sapphire"), anchors.bank("gold")]);
    // The card leaves before the money does, so cause reads before effect.
    for (const f of payment) expect(f.delay).toBeGreaterThan(card?.delay ?? 0);
  });

  it("flies a card reserved from the row, face up, in its owner's own view", () => {
    const entry: RedactedLogEntry = { type: "reserve", seat: 0, cardId: "t3-ruby-1", blind: false, gold: false };
    const [flight, ...rest] = planFlights(entry, 2, STILL);

    expect(rest).toHaveLength(0);
    expect(flight?.from).toBe(anchors.card("t3-ruby-1"));
    expect(flight?.to).toBe(anchors.reserve(0));
    expect(flight?.body).toEqual({ shape: "card", cardId: "t3-ruby-1" });
  });

  it("flies a blind reserve off the deck, but still face up to the player who drew it", () => {
    const entry: RedactedLogEntry = { type: "reserve", seat: 0, cardId: "t3-ruby-1", blind: true, gold: false };
    const [flight] = planFlights(entry, 2, STILL);

    expect(flight?.from).toBe(anchors.deck(3));
    expect(flight?.body).toEqual({ shape: "card", cardId: "t3-ruby-1" });
  });

  it("identifies an opponent's row reserve by the card that disappeared", () => {
    // Another seat's reserve carries only the tier - `redactFor` strips the card id - so the
    // card has to be recovered from the row it left.
    const entry: RedactedLogEntry = { type: "reserve", seat: 1, tier: 1, blind: false, gold: false };
    const s = scene({ 1: ["t1-diamond-1", "t1-diamond-2"] }, { 1: ["t1-diamond-7", "t1-diamond-2"] });
    const [flight] = planFlights(entry, 3, s);

    expect(flight?.from).toBe(anchors.card("t1-diamond-1"));
    expect(flight?.body).toEqual({ shape: "card", cardId: "t1-diamond-1" });
    expect(flight?.to).toBe(anchors.reserve(1));
  });

  it("flies an opponent's blind reserve face down, off the deck", () => {
    const entry: RedactedLogEntry = { type: "reserve", seat: 1, tier: 2, blind: true, gold: false };
    const [flight] = planFlights(entry, 3, STILL);

    expect(flight?.from).toBe(anchors.deck(2));
    expect(flight?.body).toEqual({ shape: "cardBack", tier: 2 });
  });

  it("falls back to a face-down deck flight when the vanished card can't be pinned down", () => {
    const entry: RedactedLogEntry = { type: "reserve", seat: 1, tier: 3, blind: false, gold: false };
    const [flight] = planFlights(entry, 3, STILL);

    expect(flight?.from).toBe(anchors.deck(3));
    expect(flight?.body).toEqual({ shape: "cardBack", tier: 3 });
  });

  it("adds the gold that comes with a reserve", () => {
    const entry: RedactedLogEntry = { type: "reserve", seat: 2, cardId: "t1-diamond-1", blind: false, gold: true };
    const flights = planFlights(entry, 5, STILL);

    expect(flights).toHaveLength(2);
    expect(flights[1]?.from).toBe(anchors.bank("gold"));
    expect(flights[1]?.to).toBe(anchors.tokens(2));
    expect(flights[1]?.body).toEqual({ shape: "token", colour: "gold" });
  });

  it("walks a noble over to whoever earned it, after the card that earned it lands", () => {
    const entry: RedactedLogEntry = { type: "noble", seat: 1, nobleId: "charles-v" };
    const [flight] = planFlights(entry, 7, STILL);

    expect(flight?.from).toBe(anchors.noble("charles-v"));
    expect(flight?.to).toBe(anchors.tableau(1));
    expect(flight?.delay).toBeGreaterThan(0);
  });

  it("moves nothing for entries that move nothing on the table", () => {
    const quiet: readonly RedactedLogEntry[] = [
      { type: "setup", seed: 1, players: 3 },
      { type: "finalRound", triggeredBy: 0 },
      { type: "gameOver", winners: [1] },
    ];
    for (const entry of quiet) expect(planFlights(entry, 0, STILL)).toHaveLength(0);
  });
});
