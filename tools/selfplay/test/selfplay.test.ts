import { describe, expect, it } from "vitest";
import { applyAction, createGame } from "@splendor/engine";
import { checkInvariants, fingerprint } from "../src/invariants.js";
import { greedyPolicy, randomPolicy } from "../src/policies.js";
import { playGame } from "../src/run.js";

/**
 * The fuzzer is the real safety net for the engine. Hand-written tests cover the rules I
 * thought to check; this covers the ones I did not, by playing complete games and asserting
 * after every single action that no component was created or destroyed and that no cached
 * field drifted from reality.
 */

const GAMES = 120;

describe("self-play fuzzing", () => {
  it(`plays ${GAMES} random games to completion with every invariant intact`, () => {
    const failures: string[] = [];

    for (let i = 0; i < GAMES; i++) {
      const seed = 1000 + i;
      const playerCount = 2 + (i % 3);
      const result = playGame({ playerCount, seed, policy: randomPolicy, checkEvery: true });
      if (result.problems.length > 0) {
        failures.push(`seed ${seed} (${playerCount}p): ${result.problems[0] ?? "?"}`);
      }
    }

    expect(failures).toEqual([]);
  });

  it("plays greedy games to completion, which exercises the endgame properly", () => {
    const failures: string[] = [];
    let finished = 0;

    for (let i = 0; i < GAMES; i++) {
      const seed = 5000 + i;
      const playerCount = 2 + (i % 3);
      const result = playGame({ playerCount, seed, policy: greedyPolicy, checkEvery: true });
      if (result.problems.length > 0) failures.push(`seed ${seed}: ${result.problems[0] ?? "?"}`);
      if (result.finished) finished++;
    }

    expect(failures).toEqual([]);
    expect(finished).toBe(GAMES);
  });

  it("always produces a winner holding at least the target prestige", () => {
    for (let i = 0; i < 40; i++) {
      const result = playGame({ playerCount: 3, seed: 9000 + i, policy: greedyPolicy });
      expect(result.finished, `seed ${9000 + i}`).toBe(true);

      const { state } = result;
      expect(state.winners.length).toBeGreaterThan(0);
      const top = Math.max(...state.players.map((p) => p.points));
      expect(top).toBeGreaterThanOrEqual(state.config.targetPoints);
      for (const seat of state.winners) {
        expect(state.players[seat]?.points).toBe(top);
      }
    }
  });

  it("gives every player the same number of turns", () => {
    for (let i = 0; i < 30; i++) {
      const result = playGame({ playerCount: 4, seed: 7000 + i, policy: greedyPolicy });
      expect(result.finished).toBe(true);

      // Each seat must have started a turn the same number of times: the final round rule
      // exists precisely so the trigger does not hand seat 0 an extra move. A turn can span
      // several actions (discard, noble choice), so count only turn-opening ones.
      const starts = new Array<number>(4).fill(0);
      let state = createGame({ playerCount: 4, seed: 7000 + i });
      let rng = ((7000 + i) ^ 0x5bf03635) | 0;
      while (state.phase !== "finished") {
        const seat = state.active;
        const before = state.phase;
        const [action, next] = greedyPolicy.choose(state, seat, rng);
        rng = next;
        const applied = applyAction(state, seat, action);
        expect(applied.ok).toBe(true);
        if (!applied.ok) break;
        // count a turn start when we were awaiting an action (not mid-discard/noble)
        if (before === "awaitingAction") starts[seat] = (starts[seat] ?? 0) + 1;
        state = applied.value;
      }
      const unique = new Set(starts);
      expect(unique.size, `seed ${7000 + i}: turn counts ${starts.join(",")}`).toBe(1);
    }
  });
});

describe("determinism", () => {
  it("produces an identical game from the same seed and policy", () => {
    for (const seed of [1, 42, 777]) {
      const a = playGame({ playerCount: 3, seed, policy: greedyPolicy, checkEvery: false });
      const b = playGame({ playerCount: 3, seed, policy: greedyPolicy, checkEvery: false });
      expect(fingerprint(a.state), `seed ${seed}`).toBe(fingerprint(b.state));
      expect(a.actions).toBe(b.actions);
    }
  });

  it("produces different games from different seeds", () => {
    const a = playGame({ playerCount: 3, seed: 1, policy: greedyPolicy, checkEvery: false });
    const b = playGame({ playerCount: 3, seed: 2, policy: greedyPolicy, checkEvery: false });
    expect(fingerprint(a.state)).not.toBe(fingerprint(b.state));
  });

  it("is replayable: the same action list rebuilds the same state", () => {
    const seed = 31337;
    const first = playGame({ playerCount: 2, seed, policy: randomPolicy, checkEvery: false });

    // Replay by re-deriving the same actions from the same policy stream.
    let state = createGame({ playerCount: 2, seed });
    let rng = (seed ^ 0x5bf03635) | 0;
    let steps = 0;
    while (state.phase !== "finished" && steps < 5000) {
      const [action, next] = randomPolicy.choose(state, state.active, rng);
      rng = next;
      const applied = applyAction(state, state.active, action);
      if (!applied.ok) break;
      state = applied.value;
      steps++;
    }
    expect(fingerprint(state)).toBe(fingerprint(first.state));
  });
});

describe("invariant checker", () => {
  it("accepts a freshly dealt game", () => {
    const state = createGame({ playerCount: 4, seed: 5 });
    expect(checkInvariants(state, state)).toEqual([]);
  });

  it("notices a token conjured out of nowhere", () => {
    const initial = createGame({ playerCount: 2, seed: 5 });
    const tampered = structuredClone(initial);
    const seat = tampered.players[0];
    if (seat !== undefined) seat.tokens.ruby += 1;
    expect(checkInvariants(tampered, initial).join(" ")).toMatch(/ruby tokens/);
  });

  it("notices a duplicated card", () => {
    const initial = createGame({ playerCount: 2, seed: 5 });
    const tampered = structuredClone(initial);
    const seat = tampered.players[0];
    const stolen = tampered.rows[1].visible[0];
    if (seat !== undefined && typeof stolen === "string") seat.purchased.push(stolen);
    expect(checkInvariants(tampered, initial).join(" ")).toMatch(/appears 2 times/);
  });

  it("notices a cached points field that drifted", () => {
    const initial = createGame({ playerCount: 2, seed: 5 });
    const tampered = structuredClone(initial);
    const seat = tampered.players[0];
    if (seat !== undefined) seat.points = 7;
    expect(checkInvariants(tampered, initial).join(" ")).toMatch(/points cached 7/);
  });
});
