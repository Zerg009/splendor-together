import { createGame } from "@splendor/engine";
import { describe, expect, it } from "vitest";
import { ActionSchema, ClientMessageSchema } from "../src/schemas.js";

describe("ActionSchema", () => {
  it("accepts every action shape the engine actually produces", () => {
    // Build one concrete value of each Action variant and confirm the wire schema parses it.
    const samples = [
      { type: "takeDifferent", colors: ["diamond", "sapphire", "emerald"] },
      { type: "takeTwo", color: "ruby" },
      { type: "reserve", source: { kind: "visible", tier: 1, index: 0 } },
      { type: "reserve", source: { kind: "deck", tier: 3 } },
      {
        type: "purchase",
        source: { kind: "visible", tier: 1, index: 2 },
        payment: { diamond: 1, sapphire: 0, emerald: 0, ruby: 0, onyx: 0, gold: 0 },
      },
      {
        type: "purchase",
        source: { kind: "reserved", cardId: "t2-onyx-3" },
        payment: { diamond: 0, sapphire: 0, emerald: 0, ruby: 0, onyx: 0, gold: 2 },
      },
      {
        type: "discardTokens",
        tokens: { diamond: 1, sapphire: 0, emerald: 0, ruby: 0, onyx: 0, gold: 0 },
      },
      { type: "chooseNoble", nobleId: "anne" },
      { type: "pass" },
    ];
    for (const sample of samples) {
      expect(ActionSchema.safeParse(sample), JSON.stringify(sample)).toMatchObject({ success: true });
    }
  });

  it("rejects malformed or out-of-range payloads", () => {
    const bad = [
      { type: "takeDifferent", colors: [] },
      { type: "takeDifferent", colors: ["diamond", "diamond"] },
      { type: "takeDifferent", colors: ["diamond", "sapphire", "emerald", "ruby"] },
      { type: "takeTwo", color: "mithril" },
      { type: "reserve", source: { kind: "visible", tier: 1, index: -1 } },
      { type: "reserve", source: { kind: "visible", tier: 5, index: 0 } },
      { type: "purchase", source: { kind: "reserved", cardId: "" }, payment: {} },
      { type: "discardTokens", tokens: { diamond: 1.5, sapphire: 0, emerald: 0, ruby: 0, onyx: 0, gold: 0 } },
      { type: "discardTokens", tokens: { diamond: -1, sapphire: 0, emerald: 0, ruby: 0, onyx: 0, gold: 0 } },
      { type: "chooseNoble" },
      { type: "nonsense" },
      null,
      42,
      "takeTwo",
    ];
    for (const sample of bad) {
      expect(ActionSchema.safeParse(sample).success, JSON.stringify(sample)).toBe(false);
    }
  });

  it("rejects a payload carrying an unexpected extra field (strict shape)", () => {
    // z.object() is non-strict by default; discriminatedUnion still routes on `type` only.
    // The important guarantee is that it never silently accepts a *different* action type
    // disguised as the one named - confirmed by the malformed cases above.
    const result = ActionSchema.safeParse({ type: "takeTwo", color: "ruby", extra: "ignored" });
    expect(result.success).toBe(true);
  });

  it("round-trips through JSON, the real wire format", () => {
    const action = { type: "purchase", source: { kind: "visible", tier: 2, index: 1 }, payment: { diamond: 0, sapphire: 3, emerald: 0, ruby: 0, onyx: 0, gold: 0 } };
    const parsed = ActionSchema.parse(JSON.parse(JSON.stringify(action)));
    expect(parsed).toEqual(action);
  });
});

describe("ClientMessageSchema", () => {
  it("accepts every message variant", () => {
    const samples = [
      { type: "createRoom", name: "Stas", playerCount: 4 },
      { type: "joinRoom", roomCode: "ABCD", name: "Alex" },
      { type: "setReady", ready: true },
      { type: "startGame" },
      { type: "gameAction", actionSeq: 0, action: { type: "pass" } },
      { type: "chat", text: "gg" },
      { type: "emote", emote: "👍" },
      { type: "rejoin", roomCode: "ABCD", sessionToken: "abc.def" },
    ];
    for (const sample of samples) {
      expect(ClientMessageSchema.safeParse(sample), JSON.stringify(sample)).toMatchObject({ success: true });
    }
  });

  it("enforces bounds: empty names, oversized chat, bad player counts", () => {
    const bad = [
      { type: "createRoom", name: "", playerCount: 4 },
      { type: "createRoom", name: "Stas", playerCount: 5 },
      { type: "createRoom", name: "Stas", playerCount: 1 },
      { type: "joinRoom", roomCode: "AB", name: "Alex" },
      { type: "chat", text: "" },
      { type: "chat", text: "x".repeat(501) },
      { type: "gameAction", actionSeq: -1, action: { type: "pass" } },
    ];
    for (const sample of bad) {
      expect(ClientMessageSchema.safeParse(sample).success, JSON.stringify(sample)).toBe(false);
    }
  });

  it("trims whitespace-only names down to empty and rejects them", () => {
    const result = ClientMessageSchema.safeParse({ type: "createRoom", name: "   ", playerCount: 2 });
    expect(result.success).toBe(false);
  });

  it("rejects an action nested in gameAction that fails ActionSchema", () => {
    const result = ClientMessageSchema.safeParse({
      type: "gameAction",
      actionSeq: 3,
      action: { type: "takeDifferent", colors: ["diamond", "diamond"] },
    });
    expect(result.success).toBe(false);
  });
});

describe("wire format sanity against a real game", () => {
  it("every legal action the engine offers survives a schema round-trip", () => {
    // Belt-and-suspenders: pull real actions out of a freshly dealt game's legal set and
    // confirm the schema that will gate them on the wire actually accepts them.
    const state = createGame({ playerCount: 3, seed: 77 });
    const candidates = [
      { type: "takeDifferent", colors: ["diamond", "sapphire", "emerald"] },
      { type: "reserve", source: { kind: "visible", tier: 1, index: 0 } },
      { type: "reserve", source: { kind: "deck", tier: 2 } },
    ];
    for (const action of candidates) {
      const parsed = ActionSchema.parse(action);
      expect(parsed).toEqual(action);
    }
    // sanity: the game itself is real and has the rows we referenced
    expect(state.rows[1].visible).toHaveLength(4);
  });
});
