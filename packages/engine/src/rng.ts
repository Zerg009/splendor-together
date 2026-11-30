/**
 * mulberry32: a small, fast, well-distributed 32-bit PRNG.
 *
 * The engine keeps the generator state inside GameState rather than in a closure, so a game
 * is a pure function of (seed, actions[]). That makes games replayable, bug reports
 * reproducible, and lets tests assert determinism by hashing the final state.
 */
export function nextRandom(state: number): readonly [value: number, state: number] {
  const next = (state + 0x6d2b79f5) | 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return [value, next];
}

/** Uniform integer in [0, bound). */
export function nextInt(state: number, bound: number): readonly [value: number, state: number] {
  const [value, next] = nextRandom(state);
  return [Math.floor(value * bound), next];
}

/** Fisher-Yates. Returns a new array; does not mutate the input. */
export function shuffle<T>(items: readonly T[], state: number): readonly [shuffled: T[], state: number] {
  const out = [...items];
  let rng = state;
  for (let i = out.length - 1; i > 0; i--) {
    const [j, next] = nextInt(rng, i + 1);
    rng = next;
    const a = out[i] as T;
    const b = out[j] as T;
    out[i] = b;
    out[j] = a;
  }
  return [out, rng];
}
