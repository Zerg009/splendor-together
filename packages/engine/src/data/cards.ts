// GENERATED DATA - do not hand-edit. See packages/engine/test/data.test.ts for the
// invariants that lock this file, and docs/DATA-PROVENANCE.md for how it was verified.
//
// The 90 development cards and 10 noble tiles of Splendor (Marc Andre, Space Cowboys 2014).
// Costs, prestige values, bonus colours and noble requirements are functional game rules
// reproduced for interoperability; they are not creative content owned by this project.
//
// Cost column order: diamond, sapphire, emerald, ruby, onyx.

import type { Card, GemColor, Noble, Tier } from "../types.js";
import { GEM_COLORS } from "../types.js";

type CardRow = readonly [
  id: string,
  tier: Tier,
  bonus: GemColor,
  points: number,
  cost: readonly [number, number, number, number, number],
];

const CARD_ROWS: readonly CardRow[] = [
  ["t1-diamond-1", 1, "diamond", 0, [0, 0, 0, 2, 1]],
  ["t1-diamond-2", 1, "diamond", 0, [0, 1, 1, 1, 1]],
  ["t1-diamond-3", 1, "diamond", 0, [0, 1, 2, 1, 1]],
  ["t1-diamond-4", 1, "diamond", 0, [0, 2, 0, 0, 2]],
  ["t1-diamond-5", 1, "diamond", 0, [0, 2, 2, 0, 1]],
  ["t1-diamond-6", 1, "diamond", 0, [0, 3, 0, 0, 0]],
  ["t1-diamond-7", 1, "diamond", 0, [3, 1, 0, 0, 1]],
  ["t1-diamond-8", 1, "diamond", 1, [0, 0, 4, 0, 0]],
  ["t1-sapphire-1", 1, "sapphire", 0, [0, 0, 0, 0, 3]],
  ["t1-sapphire-2", 1, "sapphire", 0, [0, 0, 2, 0, 2]],
  ["t1-sapphire-3", 1, "sapphire", 0, [0, 1, 3, 1, 0]],
  ["t1-sapphire-4", 1, "sapphire", 0, [1, 0, 0, 0, 2]],
  ["t1-sapphire-5", 1, "sapphire", 0, [1, 0, 1, 1, 1]],
  ["t1-sapphire-6", 1, "sapphire", 0, [1, 0, 1, 2, 1]],
  ["t1-sapphire-7", 1, "sapphire", 0, [1, 0, 2, 2, 0]],
  ["t1-sapphire-8", 1, "sapphire", 1, [0, 0, 0, 4, 0]],
  ["t1-emerald-1", 1, "emerald", 0, [0, 0, 0, 3, 0]],
  ["t1-emerald-2", 1, "emerald", 0, [0, 1, 0, 2, 2]],
  ["t1-emerald-3", 1, "emerald", 0, [0, 2, 0, 2, 0]],
  ["t1-emerald-4", 1, "emerald", 0, [1, 1, 0, 1, 1]],
  ["t1-emerald-5", 1, "emerald", 0, [1, 1, 0, 1, 2]],
  ["t1-emerald-6", 1, "emerald", 0, [1, 3, 1, 0, 0]],
  ["t1-emerald-7", 1, "emerald", 0, [2, 1, 0, 0, 0]],
  ["t1-emerald-8", 1, "emerald", 1, [0, 0, 0, 0, 4]],
  ["t1-ruby-1", 1, "ruby", 0, [0, 2, 1, 0, 0]],
  ["t1-ruby-2", 1, "ruby", 0, [1, 0, 0, 1, 3]],
  ["t1-ruby-3", 1, "ruby", 0, [1, 1, 1, 0, 1]],
  ["t1-ruby-4", 1, "ruby", 0, [2, 0, 0, 2, 0]],
  ["t1-ruby-5", 1, "ruby", 0, [2, 0, 1, 0, 2]],
  ["t1-ruby-6", 1, "ruby", 0, [2, 1, 1, 0, 1]],
  ["t1-ruby-7", 1, "ruby", 0, [3, 0, 0, 0, 0]],
  ["t1-ruby-8", 1, "ruby", 1, [4, 0, 0, 0, 0]],
  ["t1-onyx-1", 1, "onyx", 0, [0, 0, 1, 3, 1]],
  ["t1-onyx-2", 1, "onyx", 0, [0, 0, 2, 1, 0]],
  ["t1-onyx-3", 1, "onyx", 0, [0, 0, 3, 0, 0]],
  ["t1-onyx-4", 1, "onyx", 0, [1, 1, 1, 1, 0]],
  ["t1-onyx-5", 1, "onyx", 0, [1, 2, 1, 1, 0]],
  ["t1-onyx-6", 1, "onyx", 0, [2, 0, 2, 0, 0]],
  ["t1-onyx-7", 1, "onyx", 0, [2, 2, 0, 1, 0]],
  ["t1-onyx-8", 1, "onyx", 1, [0, 4, 0, 0, 0]],

  ["t2-diamond-1", 2, "diamond", 1, [0, 0, 3, 2, 2]],
  ["t2-diamond-2", 2, "diamond", 1, [2, 3, 0, 3, 0]],
  ["t2-diamond-3", 2, "diamond", 2, [0, 0, 0, 5, 0]],
  ["t2-diamond-4", 2, "diamond", 2, [0, 0, 0, 5, 3]],
  ["t2-diamond-5", 2, "diamond", 2, [0, 0, 1, 4, 2]],
  ["t2-diamond-6", 2, "diamond", 3, [6, 0, 0, 0, 0]],
  ["t2-sapphire-1", 2, "sapphire", 1, [0, 2, 2, 3, 0]],
  ["t2-sapphire-2", 2, "sapphire", 1, [0, 2, 3, 0, 3]],
  ["t2-sapphire-3", 2, "sapphire", 2, [0, 5, 0, 0, 0]],
  ["t2-sapphire-4", 2, "sapphire", 2, [2, 0, 0, 1, 4]],
  ["t2-sapphire-5", 2, "sapphire", 2, [5, 3, 0, 0, 0]],
  ["t2-sapphire-6", 2, "sapphire", 3, [0, 6, 0, 0, 0]],
  ["t2-emerald-1", 2, "emerald", 1, [2, 3, 0, 0, 2]],
  ["t2-emerald-2", 2, "emerald", 1, [3, 0, 2, 3, 0]],
  ["t2-emerald-3", 2, "emerald", 2, [0, 0, 5, 0, 0]],
  ["t2-emerald-4", 2, "emerald", 2, [0, 5, 3, 0, 0]],
  ["t2-emerald-5", 2, "emerald", 2, [4, 2, 0, 0, 1]],
  ["t2-emerald-6", 2, "emerald", 3, [0, 0, 6, 0, 0]],
  ["t2-ruby-1", 2, "ruby", 1, [0, 3, 0, 2, 3]],
  ["t2-ruby-2", 2, "ruby", 1, [2, 0, 0, 2, 3]],
  ["t2-ruby-3", 2, "ruby", 2, [0, 0, 0, 0, 5]],
  ["t2-ruby-4", 2, "ruby", 2, [1, 4, 2, 0, 0]],
  ["t2-ruby-5", 2, "ruby", 2, [3, 0, 0, 0, 5]],
  ["t2-ruby-6", 2, "ruby", 3, [0, 0, 0, 6, 0]],
  ["t2-onyx-1", 2, "onyx", 1, [3, 0, 3, 0, 2]],
  ["t2-onyx-2", 2, "onyx", 1, [3, 2, 2, 0, 0]],
  ["t2-onyx-3", 2, "onyx", 2, [0, 0, 5, 3, 0]],
  ["t2-onyx-4", 2, "onyx", 2, [0, 1, 4, 2, 0]],
  ["t2-onyx-5", 2, "onyx", 2, [5, 0, 0, 0, 0]],
  ["t2-onyx-6", 2, "onyx", 3, [0, 0, 0, 0, 6]],

  ["t3-diamond-1", 3, "diamond", 3, [0, 3, 3, 5, 3]],
  ["t3-diamond-2", 3, "diamond", 4, [0, 0, 0, 0, 7]],
  ["t3-diamond-3", 3, "diamond", 4, [3, 0, 0, 3, 6]],
  ["t3-diamond-4", 3, "diamond", 5, [3, 0, 0, 0, 7]],
  ["t3-sapphire-1", 3, "sapphire", 3, [3, 0, 3, 3, 5]],
  ["t3-sapphire-2", 3, "sapphire", 4, [6, 3, 0, 0, 3]],
  ["t3-sapphire-3", 3, "sapphire", 4, [7, 0, 0, 0, 0]],
  ["t3-sapphire-4", 3, "sapphire", 5, [7, 3, 0, 0, 0]],
  ["t3-emerald-1", 3, "emerald", 3, [5, 3, 0, 3, 3]],
  ["t3-emerald-2", 3, "emerald", 4, [0, 7, 0, 0, 0]],
  ["t3-emerald-3", 3, "emerald", 4, [3, 6, 3, 0, 0]],
  ["t3-emerald-4", 3, "emerald", 5, [0, 7, 3, 0, 0]],
  ["t3-ruby-1", 3, "ruby", 3, [3, 5, 3, 0, 3]],
  ["t3-ruby-2", 3, "ruby", 4, [0, 0, 7, 0, 0]],
  ["t3-ruby-3", 3, "ruby", 4, [0, 3, 6, 3, 0]],
  ["t3-ruby-4", 3, "ruby", 5, [0, 0, 7, 3, 0]],
  ["t3-onyx-1", 3, "onyx", 3, [3, 3, 5, 3, 0]],
  ["t3-onyx-2", 3, "onyx", 4, [0, 0, 0, 7, 0]],
  ["t3-onyx-3", 3, "onyx", 4, [0, 0, 3, 6, 3]],
  ["t3-onyx-4", 3, "onyx", 5, [0, 0, 0, 7, 3]],
];

type NobleRow = readonly [
  id: string,
  name: string,
  requires: readonly [number, number, number, number, number],
];

const NOBLE_ROWS: readonly NobleRow[] = [
  ["machiavelli", "Machiavelli", [4, 4, 0, 0, 0]],
  ["suleiman", "Suleiman the Magnificent", [0, 4, 4, 0, 0]],
  ["mary-stuart", "Mary Stuart", [0, 0, 4, 4, 0]],
  ["henry-viii", "Henry VIII", [0, 0, 0, 4, 4]],
  ["isabella", "Isabella of Castile", [4, 0, 0, 0, 4]],
  ["anne", "Anne of Brittany", [3, 3, 3, 0, 0]],
  ["catherine", "Catherine de' Medici", [0, 3, 3, 3, 0]],
  ["francis-i", "Francis I of France", [0, 0, 3, 3, 3]],
  ["charles-v", "Charles V", [3, 0, 0, 3, 3]],
  ["elisabeth", "Elisabeth of Austria", [3, 3, 0, 0, 3]],
];

function gems(values: readonly [number, number, number, number, number]): Record<GemColor, number> {
  const out = {} as Record<GemColor, number>;
  GEM_COLORS.forEach((colour, i) => {
    out[colour] = values[i] as number;
  });
  return out;
}

/** All 90 development cards, in a stable order. Shuffling is the engine's job. */
export const CARDS: readonly Card[] = CARD_ROWS.map(([id, tier, bonus, points, cost]) => ({
  id,
  tier,
  bonus,
  points,
  cost: gems(cost),
}));

/** All 10 noble tiles. Each is worth 3 prestige. */
export const NOBLES: readonly Noble[] = NOBLE_ROWS.map(([id, name, requires]) => ({
  id,
  name,
  points: 3,
  requires: gems(requires),
}));

const CARD_BY_ID = new Map(CARDS.map((c) => [c.id, c]));
const NOBLE_BY_ID = new Map(NOBLES.map((n) => [n.id, n]));

export function cardById(id: string): Card {
  const card = CARD_BY_ID.get(id);
  if (!card) throw new Error(`unknown card id: ${id}`);
  return card;
}

export function nobleById(id: string): Noble {
  const noble = NOBLE_BY_ID.get(id);
  if (!noble) throw new Error(`unknown noble id: ${id}`);
  return noble;
}
