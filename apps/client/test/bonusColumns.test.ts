import { cardById } from "@splendor/engine";
import { describe, expect, it } from "vitest";
import {
  MIN_READABLE_STRIP,
  STACK_LIMIT,
  columnHeight,
  groupByBonus,
  stripForColumn,
} from "../src/lib/bonusColumns.js";

/**
 * The column geometry for a player's purchased cards, one fixed column per bonus colour.
 *
 * This used to be a fan that spilled into a second, capped column once a colour passed seven
 * cards; the design's five fixed columns have nowhere to spill into, so the same curve that used
 * to run from one card up to the cap now has to run all the way to eighteen - every card of one
 * colour across all three tiers. Tested directly rather than eyeballed, because a fixed offset
 * or a wrong ceiling looks right for the three cards you happen to have on screen and silently
 * breaks once a real game reaches the colour that actually has eighteen.
 */
describe("bonus column geometry", () => {
  it("never lets a column outgrow the space a column is given", () => {
    for (let n = 0; n <= 18; n += 1) {
      expect(columnHeight(n), `${n} cards`).toBeLessThanOrEqual(STACK_LIMIT);
    }
  });

  it("tightens the fan as a column fills, never loosens it", () => {
    for (let n = 2; n <= 18; n += 1) {
      expect(stripForColumn(n), `${n} cards`).toBeLessThanOrEqual(stripForColumn(n - 1));
    }
  });

  it("never squeezes a strip below what a covered card's header needs to stay readable", () => {
    for (let n = 1; n <= 18; n += 1) {
      expect(stripForColumn(n), `${n} cards`).toBeGreaterThanOrEqual(MIN_READABLE_STRIP);
    }
  });

  it("leaves a small column generously spread rather than cramming it", () => {
    expect(stripForColumn(2)).toBeGreaterThan(stripForColumn(18));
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

  it("sorts cheapest first within a colour", () => {
    const groups = groupByBonus([diamond2, diamond1]);
    expect(groups.get("diamond")?.map((c) => c.id)).toEqual([diamond1.id, diamond2.id]);
  });

  it("sends every card to its own bonus colour's group, none lost or duplicated", () => {
    const purchased = [diamond1, diamond2, sapphire1];
    const groups = groupByBonus(purchased);
    const total = [...groups.values()].reduce((n, cards) => n + cards.length, 0);
    expect(total).toBe(purchased.length);
    expect(groups.get("sapphire")).toEqual([sapphire1]);
  });
});
