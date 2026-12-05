import { cardById } from "@splendor/engine";
import { describe, expect, it } from "vitest";
import {
  CARDS_PER_COLUMN,
  MIN_READABLE_STRIP,
  STACK_LIMIT,
  columnHeight,
  columnsForBonus,
  groupByBonus,
  stripForColumn,
} from "../src/lib/bonusColumns.js";

/**
 * The column geometry for a player's purchased cards, specs/09: highest prestige first, at most
 * `CARDS_PER_COLUMN` per column, a new column to the right past that. Tested directly rather
 * than eyeballed, because a fixed offset or a wrong ceiling looks right for the three cards you
 * happen to have on screen and silently breaks once a real game reaches a full column.
 */
describe("bonus column geometry", () => {
  it("never lets a column outgrow the space a column is given", () => {
    for (let n = 0; n <= CARDS_PER_COLUMN; n += 1) {
      expect(columnHeight(n), `${n} cards`).toBeLessThanOrEqual(STACK_LIMIT);
    }
  });

  it("tightens the fan as a column fills, never loosens it", () => {
    for (let n = 2; n <= CARDS_PER_COLUMN; n += 1) {
      expect(stripForColumn(n), `${n} cards`).toBeLessThanOrEqual(stripForColumn(n - 1));
    }
  });

  it("never squeezes a strip below what a covered card's header needs to stay readable", () => {
    for (let n = 1; n <= CARDS_PER_COLUMN; n += 1) {
      expect(stripForColumn(n), `${n} cards`).toBeGreaterThanOrEqual(MIN_READABLE_STRIP);
    }
  });

  it("leaves a small column generously spread rather than cramming it", () => {
    expect(stripForColumn(2)).toBeGreaterThan(stripForColumn(CARDS_PER_COLUMN));
  });

  it("shows an empty or single-card column at the plain card height", () => {
    expect(columnHeight(0)).toBe(0);
    expect(columnHeight(1)).toBeLessThan(columnHeight(2));
  });
});

describe("grouping purchased cards by bonus colour", () => {
  const diamond1 = cardById("t1-diamond-1"); // 0 points
  const diamond2 = cardById("t2-diamond-3"); // 2 points - a genuine price difference to sort by
  const sapphire1 = cardById("t1-sapphire-1");

  it("always carries all five colours, even ones you own none of", () => {
    const groups = groupByBonus([]);
    expect([...groups.keys()].sort()).toEqual(["diamond", "emerald", "onyx", "ruby", "sapphire"]);
    expect(groups.get("diamond")).toEqual([]);
  });

  it("sends every card to its own bonus colour's group, none lost or duplicated", () => {
    const purchased = [diamond1, diamond2, sapphire1];
    const groups = groupByBonus(purchased);
    const total = [...groups.values()].reduce((n, cards) => n + cards.length, 0);
    expect(total).toBe(purchased.length);
    expect(groups.get("sapphire")).toEqual([sapphire1]);
  });
});

describe("splitting one colour's cards into columns", () => {
  const diamond1 = cardById("t1-diamond-1"); // 0 points
  const diamond2 = cardById("t2-diamond-3"); // 2 points
  const diamond3 = cardById("t3-diamond-1"); // highest points among these three

  it("returns one empty column for no cards, so a caller always has a column to render", () => {
    expect(columnsForBonus([])).toEqual([[]]);
  });

  it("keeps up to a full column's worth in one column", () => {
    const columns = columnsForBonus([diamond1, diamond2, diamond3]);
    expect(columns).toHaveLength(1);
    expect(columns[0]).toHaveLength(3);
  });

  it("starts a new column once a column is full, rather than growing it further", () => {
    const eight = Array.from({ length: CARDS_PER_COLUMN + 1 }, (_, i) => (i % 2 === 0 ? diamond1 : diamond2));
    const columns = columnsForBonus(eight);
    expect(columns).toHaveLength(2);
    expect(columns[0]).toHaveLength(CARDS_PER_COLUMN);
    expect(columns[1]).toHaveLength(1);
  });

  it("puts the highest-prestige cards in the first (leftmost) column", () => {
    const columns = columnsForBonus([diamond1, diamond3, diamond2]);
    expect(columns[0]?.map((c) => c.id)).toContain(diamond3.id);
  });

  it("still sorts each column's own cards ascending, so the column's highest renders frontmost", () => {
    const columns = columnsForBonus([diamond3, diamond1, diamond2]);
    expect(columns[0]?.map((c) => c.points)).toEqual([...columns[0] ?? []].map((c) => c.points).sort((a, b) => a - b));
  });
});
