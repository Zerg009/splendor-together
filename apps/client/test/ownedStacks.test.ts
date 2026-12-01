import { describe, expect, it } from "vitest";
import { MIN_READABLE_STRIP, STACK_LIMIT, fannedCount, stackHeight, stripFor } from "../src/components/YourArea.js";

/**
 * The fan geometry for a player's purchased cards.
 *
 * Worth testing rather than eyeballing: a fixed offset looks right for the three cards you
 * happen to have on screen and silently runs off the bottom of the band at eight, by which
 * point you are deep in a real game and unlikely to call it a layout bug.
 */
describe("owned card stacks", () => {
  it("never outgrows the band, at any size a real game can reach", () => {
    // 8 tier-1 + 6 tier-2 + 4 tier-3 is every card of one colour in the deck.
    for (let n = 1; n <= 18; n += 1) {
      expect(stackHeight(n), `${n} cards`).toBeLessThanOrEqual(STACK_LIMIT);
    }
  });

  it("tightens the fan as the stack grows, never loosens it", () => {
    for (let n = 2; n <= 18; n += 1) {
      expect(stripFor(fannedCount(n)), `${n} cards`).toBeLessThanOrEqual(stripFor(fannedCount(n - 1)));
    }
  });

  it("stops fanning rather than squeezing strips below readability", () => {
    for (let n = 1; n <= 18; n += 1) {
      expect(stripFor(fannedCount(n)), `${n} cards`).toBeGreaterThanOrEqual(MIN_READABLE_STRIP);
    }
    expect(fannedCount(18)).toBeLessThan(18);
    expect(fannedCount(3)).toBe(3);
  });

  it("leaves a small stack generously spread rather than cramming it", () => {
    expect(stripFor(1)).toBe(stripFor(3));
  });

  it("shows a single card at full height", () => {
    expect(stackHeight(1)).toBeLessThan(stackHeight(2));
    expect(stackHeight(0)).toBe(0);
  });
});
