import { type GameState, applyAction, createGame } from "@splendor/engine";
import { checkInvariants, fingerprint } from "./invariants.js";
import { POLICIES, type Policy, randomPolicy } from "./policies.js";

export interface PlayOptions {
  readonly playerCount: number;
  readonly seed: number;
  readonly policy?: Policy;
  /** Guards against a stalled game; a real one ends in a few hundred actions. */
  readonly maxActions?: number;
  /** Check every invariant after every action. Slower, but pinpoints the culprit. */
  readonly checkEvery?: boolean;
  readonly config?: Partial<GameState["config"]>;
}

export interface PlayResult {
  readonly state: GameState;
  readonly actions: number;
  readonly problems: readonly string[];
  readonly finished: boolean;
}

export function playGame({
  playerCount,
  seed,
  policy = randomPolicy,
  maxActions = 5000,
  checkEvery = true,
  config,
}: PlayOptions): PlayResult {
  const initial = createGame(config === undefined ? { playerCount, seed } : { playerCount, seed, config });
  let state = initial;
  // A second stream so policy randomness never perturbs the game's own shuffle.
  let rng = (seed ^ 0x5bf03635) | 0;
  const problems: string[] = [];
  let actions = 0;

  while (state.phase !== "finished" && actions < maxActions) {
    const [action, nextRng] = policy.choose(state, state.active, rng);
    rng = nextRng;

    const result = applyAction(state, state.active, action);
    if (!result.ok) {
      problems.push(
        `action ${actions} (${action.type}) by seat ${state.active} rejected: ${result.error.code} - ${result.error.message}`,
      );
      break;
    }
    state = result.value;
    actions++;

    if (checkEvery) {
      const found = checkInvariants(state, initial);
      if (found.length > 0) {
        problems.push(...found.map((p) => `after action ${actions} (${action.type}): ${p}`));
        break;
      }
    }
  }

  if (state.phase !== "finished" && problems.length === 0) {
    problems.push(`game did not finish within ${maxActions} actions`);
  }

  return { state, actions, problems, finished: state.phase === "finished" };
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

function arg(name: string, fallback: number): number {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  if (hit === undefined) return fallback;
  const value = Number(hit.split("=")[1]);
  return Number.isFinite(value) ? value : fallback;
}

function main(): void {
  const games = arg("games", 500);
  const fromSeed = arg("seed", 1);
  const policyName = process.argv.find((a) => a.startsWith("--policy="))?.split("=")[1] ?? "random";
  const policy = POLICIES[policyName];
  if (policy === undefined) {
    console.error(`unknown policy: ${policyName} (have: ${Object.keys(POLICIES).join(", ")})`);
    process.exit(2);
  }
  // Invariant checks dominate the runtime; sample them on long runs.
  const checkEvery = games <= 2000;

  const started = Date.now();
  const failures: string[] = [];
  let finished = 0;
  let totalActions = 0;
  const lengths: number[] = [];

  for (let i = 0; i < games; i++) {
    const seed = fromSeed + i;
    const playerCount = 2 + (i % 3);
    const result = playGame({ playerCount, seed, policy, checkEvery });
    totalActions += result.actions;
    if (result.finished) {
      finished++;
      lengths.push(result.actions);
    }
    if (result.problems.length > 0) {
      failures.push(`seed ${seed}, ${playerCount}p: ${result.problems[0] ?? "unknown"}`);
    }
  }

  const seconds = (Date.now() - started) / 1000;
  lengths.sort((a, b) => a - b);
  const median = lengths[Math.floor(lengths.length / 2)] ?? 0;

  console.log(`policy          ${policy.name}`);
  console.log(`games           ${games} (seeds ${fromSeed}..${fromSeed + games - 1}, 2-4 players)`);
  console.log(`finished        ${finished}/${games}`);
  console.log(`actions         ${totalActions} total, median ${median} per finished game`);
  console.log(`invariants      ${checkEvery ? "checked after every action" : "not checked (large run)"}`);
  console.log(`time            ${seconds.toFixed(2)}s (${Math.round(totalActions / seconds)} actions/s)`);

  if (failures.length > 0) {
    console.log(`\nFAILURES (${failures.length}):`);
    for (const f of failures.slice(0, 20)) console.log(`  ${f}`);
    if (failures.length > 20) console.log(`  ... and ${failures.length - 20} more`);
    process.exit(1);
  }
  console.log("\nall games clean");
}

if (process.argv[1]?.includes("run")) main();

export { checkInvariants, fingerprint, POLICIES };
