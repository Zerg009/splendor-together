import { describe, expect, it } from "vitest";
import { createGame, defaultConfig } from "../src/setup.js";
import { GEM_COLORS, TIERS } from "../src/types.js";
import { freshGame } from "./helpers.js";

describe("setup", () => {
  it.each([
    [2, 4, 3],
    [3, 5, 4],
    [4, 7, 5],
  ])("scales components for %i players: %i tokens per gem, %i nobles", (players, perGem, nobles) => {
    const state = freshGame(players);
    for (const colour of GEM_COLORS) {
      expect(state.bank[colour], colour).toBe(perGem);
    }
    expect(state.bank.gold).toBe(5);
    expect(state.nobles).toHaveLength(nobles);
    expect(state.players).toHaveLength(players);
  });

  it("rejects player counts outside 2-4", () => {
    for (const n of [0, 1, 5, 6]) {
      expect(() => createGame({ playerCount: n, seed: 1 }), String(n)).toThrow(/unsupported player count/);
    }
  });

  it("deals four face-up cards per tier and keeps the rest face down", () => {
    const state = freshGame(4);
    const remaining = { 1: 36, 2: 26, 3: 16 } as const;
    for (const tier of TIERS) {
      expect(state.rows[tier].visible, `tier ${tier}`).toHaveLength(4);
      expect(state.rows[tier].visible.every((id) => id !== null), `tier ${tier}`).toBe(true);
      expect(state.rows[tier].deck, `tier ${tier}`).toHaveLength(remaining[tier]);
    }
  });

  it("only ever puts cards of the right tier in a row", () => {
    const state = freshGame(3);
    for (const tier of TIERS) {
      const row = state.rows[tier];
      const ids = [...row.visible.filter((id): id is string => id !== null), ...row.deck];
      expect(ids.every((id) => id.startsWith(`t${tier}-`)), `tier ${tier}`).toBe(true);
    }
  });

  it("uses all 90 cards exactly once across the three rows", () => {
    const state = freshGame(2);
    const ids = TIERS.flatMap((t) => [
      ...state.rows[t].visible.filter((id): id is string => id !== null),
      ...state.rows[t].deck,
    ]);
    expect(ids).toHaveLength(90);
    expect(new Set(ids).size).toBe(90);
  });

  it("starts players empty, on seat 0, awaiting an action", () => {
    const state = freshGame(3);
    expect(state.active).toBe(0);
    expect(state.phase).toBe("awaitingAction");
    expect(state.finalRound).toBe(false);
    expect(state.round).toBe(0);
    for (const player of state.players) {
      expect(player.points).toBe(0);
      expect(player.purchased).toEqual([]);
      expect(player.reserved).toEqual([]);
      expect(player.nobles).toEqual([]);
      expect(Object.values(player.tokens).every((n) => n === 0)).toBe(true);
    }
  });

  it("is deterministic in the seed, and different seeds differ", () => {
    const a = createGame({ playerCount: 3, seed: 999 });
    const b = createGame({ playerCount: 3, seed: 999 });
    const c = createGame({ playerCount: 3, seed: 1000 });
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(JSON.stringify(a)).not.toBe(JSON.stringify(c));
  });

  it("picks nobles without repeats", () => {
    const state = freshGame(4);
    expect(new Set(state.nobles).size).toBe(state.nobles.length);
  });

  it("accepts config overrides", () => {
    const state = freshGame(2, 1, { targetPoints: 5, maxTokens: 8 });
    expect(state.config.targetPoints).toBe(5);
    expect(state.config.maxTokens).toBe(8);
    // untouched defaults survive
    expect(state.config.maxReserved).toBe(defaultConfig(2).maxReserved);
  });
});
