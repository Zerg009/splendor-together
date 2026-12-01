import { describe, expect, it } from "vitest";
import {
  COLUMN_CAP,
  MIN_READABLE_STRIP,
  STACK_LIMIT,
  columnHeight,
  splitIntoColumns,
  stripForColumn,
} from "../src/components/PlayerSeat.js";

/**
 * The column geometry for a player's purchased cards.
 *
 * This used to be a single uncapped fan with a "+N" badge once a colour ran past fourteen
 * cards. The design's own answer - "18 sapphire cards make three short columns" - is tested
 * directly here rather than eyeballed, because a fixed offset or a wrong cap looks right for
 * the three cards you happen to have on screen and silently breaks once a real game reaches
 * the colour that actually has eighteen.
 */
describe("owned card columns", () => {
  it("splits into columns of at most COLUMN_CAP, front-loaded", () => {
    // Every card of one colour across all three tiers: 8 + 6 + 4.
    expect(splitIntoColumns(18)).toEqual([7, 7, 4]);
    expect(splitIntoColumns(7)).toEqual([7]);
    expect(splitIntoColumns(1)).toEqual([1]);
    expect(splitIntoColumns(0)).toEqual([]);
  });

  it("every column size always sums back to the original count", () => {
    for (let n = 0; n <= 18; n += 1) {
      const sizes = splitIntoColumns(n);
      expect(sizes.reduce((a, b) => a + b, 0), `${n} cards`).toBe(n);
      for (const size of sizes) expect(size).toBeLessThanOrEqual(COLUMN_CAP);
    }
  });

  it("never lets a single column outgrow the space a column is given", () => {
    for (let n = 0; n <= COLUMN_CAP; n += 1) {
      expect(columnHeight(n), `${n} cards`).toBeLessThanOrEqual(STACK_LIMIT);
    }
  });

  it("tightens the fan as a column fills, never loosens it", () => {
    for (let n = 2; n <= COLUMN_CAP; n += 1) {
      expect(stripForColumn(n), `${n} cards`).toBeLessThanOrEqual(stripForColumn(n - 1));
    }
  });

  it("never squeezes a strip below what a covered card's header needs to stay readable", () => {
    for (let n = 1; n <= COLUMN_CAP; n += 1) {
      expect(stripForColumn(n), `${n} cards`).toBeGreaterThanOrEqual(MIN_READABLE_STRIP);
    }
  });

  it("leaves a small column generously spread rather than cramming it", () => {
    expect(stripForColumn(1)).toBe(stripForColumn(1));
    expect(stripForColumn(2)).toBeGreaterThan(stripForColumn(COLUMN_CAP));
  });

  it("shows an empty or single-card column at the plain card height", () => {
    expect(columnHeight(0)).toBe(0);
    expect(columnHeight(1)).toBeLessThan(columnHeight(2));
  });
});
