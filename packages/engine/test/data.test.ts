import { describe, expect, it } from "vitest";
import { CARDS, NOBLES, cardById, nobleById } from "../src/data/cards.js";
import { GEM_COLORS, type GemColor, type Tier } from "../src/types.js";

/**
 * These invariants are the reason the dataset can be trusted. They were first established
 * by diffing five independent open-source transcriptions: three agreed exactly and passed
 * every check below, two failed them (one invented a cost shape, the other dropped one
 * entirely). Locking them here means a future typo in a single cost cannot slip through.
 *
 * See docs/DATA-PROVENANCE.md.
 */

const costOf = (id: string): number[] => GEM_COLORS.map((c) => cardById(id).cost[c]);
const shapeOf = (id: string): number[] =>
  costOf(id)
    .filter((n) => n > 0)
    .sort((a, b) => b - a);

/** Every (tier, points, cost-shape) that exists in the real game, with its per-colour count. */
const EXPECTED_SHAPES: ReadonlyArray<readonly [Tier, number, readonly number[]]> = [
  [1, 0, [1, 1, 1, 1]],
  [1, 0, [2, 1, 1, 1]],
  [1, 0, [2, 2, 1]],
  [1, 0, [3, 1, 1]],
  [1, 0, [2, 1]],
  [1, 0, [2, 2]],
  [1, 0, [3]],
  [1, 1, [4]],
  [2, 1, [3, 2, 2]],
  [2, 1, [3, 3, 2]],
  [2, 2, [5]],
  [2, 2, [4, 2, 1]],
  [2, 2, [5, 3]],
  [2, 3, [6]],
  [3, 3, [5, 3, 3, 3]],
  [3, 4, [6, 3, 3]],
  [3, 4, [7]],
  [3, 5, [7, 3]],
];

describe("development card dataset", () => {
  it("has 90 cards split 40/30/20 across the three tiers", () => {
    expect(CARDS).toHaveLength(90);
    const byTier = (t: Tier): number => CARDS.filter((c) => c.tier === t).length;
    expect([byTier(1), byTier(2), byTier(3)]).toEqual([40, 30, 20]);
  });

  it("has unique ids", () => {
    expect(new Set(CARDS.map((c) => c.id)).size).toBe(90);
  });

  it("gives every gem colour exactly 18 cards (8 + 6 + 4 per tier)", () => {
    for (const colour of GEM_COLORS) {
      const mine = CARDS.filter((c) => c.bonus === colour);
      expect(mine, colour).toHaveLength(18);
      expect([1, 2, 3].map((t) => mine.filter((c) => c.tier === t).length), colour).toEqual([8, 6, 4]);
    }
  });

  it("totals 140 prestige across the deck", () => {
    expect(CARDS.reduce((n, c) => n + c.points, 0)).toBe(140);
  });

  it("totals 585 gems of cost, split exactly 117 per colour", () => {
    const total = CARDS.reduce((n, c) => n + GEM_COLORS.reduce((m, g) => m + c.cost[g], 0), 0);
    expect(total).toBe(585);
    for (const colour of GEM_COLORS) {
      expect(CARDS.reduce((n, c) => n + c.cost[colour], 0), colour).toBe(117);
    }
  });

  it("contains each cost shape exactly five times, once per colour", () => {
    for (const [tier, points, shape] of EXPECTED_SHAPES) {
      const matching = CARDS.filter(
        (c) => c.tier === tier && c.points === points && JSON.stringify(shapeOf(c.id)) === JSON.stringify(shape),
      );
      const label = `tier ${tier}, ${points}pt, cost ${shape.join("/")}`;
      expect(matching, label).toHaveLength(5);
      expect(new Set(matching.map((c) => c.bonus)).size, label).toBe(5);
    }
  });

  it("contains no cost shape beyond the expected ones", () => {
    const expected = new Set(EXPECTED_SHAPES.map(([t, p, s]) => `${t}|${p}|${s.join(",")}`));
    for (const card of CARDS) {
      const key = `${card.tier}|${card.points}|${shapeOf(card.id).join(",")}`;
      expect(expected.has(key), `${card.id} has unexpected shape ${key}`).toBe(true);
    }
  });

  it("is colour-symmetric: every colour owns an identical multiset of cards", () => {
    const signature = (colour: GemColor): string =>
      CARDS.filter((c) => c.bonus === colour)
        .map((c) => `${c.tier}|${c.points}|${shapeOf(c.id).join(",")}`)
        .sort()
        .join(" ");
    const signatures = new Set(GEM_COLORS.map(signature));
    expect(signatures.size).toBe(1);
  });

  it("has non-negative integer costs and sane prestige", () => {
    for (const card of CARDS) {
      expect(card.points).toBeGreaterThanOrEqual(0);
      expect(card.points).toBeLessThanOrEqual(5);
      for (const colour of GEM_COLORS) {
        expect(Number.isInteger(card.cost[colour])).toBe(true);
        expect(card.cost[colour]).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("throws on an unknown card id", () => {
    expect(() => cardById("nope")).toThrow(/unknown card/);
  });
});

describe("noble dataset", () => {
  it("has 10 tiles worth 3 prestige each", () => {
    expect(NOBLES).toHaveLength(10);
    expect(NOBLES.every((n) => n.points === 3)).toBe(true);
    expect(new Set(NOBLES.map((n) => n.id)).size).toBe(10);
    expect(new Set(NOBLES.map((n) => n.name)).size).toBe(10);
  });

  it("splits into five 4+4 tiles and five 3+3+3 tiles", () => {
    const shapes = NOBLES.map((n) =>
      GEM_COLORS.map((c) => n.requires[c])
        .filter((v) => v > 0)
        .sort((a, b) => b - a)
        .join("/"),
    );
    expect(shapes.filter((s) => s === "4/4")).toHaveLength(5);
    expect(shapes.filter((s) => s === "3/3/3")).toHaveLength(5);
  });

  it("is colour-symmetric: 17 demand per colour, 2 pair tiles and 3 triple tiles each", () => {
    for (const colour of GEM_COLORS) {
      expect(NOBLES.reduce((n, t) => n + t.requires[colour], 0), colour).toBe(17);
      expect(NOBLES.filter((t) => t.requires[colour] === 4).length, colour).toBe(2);
      expect(NOBLES.filter((t) => t.requires[colour] === 3).length, colour).toBe(3);
    }
  });

  it("has no duplicate requirement sets", () => {
    const keys = NOBLES.map((n) => GEM_COLORS.map((c) => n.requires[c]).join(","));
    expect(new Set(keys).size).toBe(10);
  });

  it("throws on an unknown noble id", () => {
    expect(() => nobleById("nope")).toThrow(/unknown noble/);
  });
});
