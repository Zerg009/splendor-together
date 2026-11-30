import { CARDS, GEM_COLORS, NOBLES, TIERS, type Tier } from "@splendor/engine";
import { describe, expect, it } from "vitest";
import { CARD_ART_KEYS, NOBLE_ART_KEYS, VARIANTS, artKeyFor, nobleArtKey } from "../src/cardArt.js";

describe("card art keys", () => {
  it("declares one key per tier, colour and variant", () => {
    expect(CARD_ART_KEYS).toHaveLength(TIERS.length * GEM_COLORS.length * VARIANTS.length);
    expect(new Set(CARD_ART_KEYS).size).toBe(CARD_ART_KEYS.length);
  });

  it("gives every one of the 90 cards a declared key", () => {
    const declared = new Set(CARD_ART_KEYS);
    expect(CARDS).toHaveLength(90);
    for (const card of CARDS) expect(declared.has(artKeyFor(card))).toBe(true);
  });

  it("leaves no illustration unused - every key is worn by at least one card", () => {
    const used = new Set(CARDS.map(artKeyFor));
    expect([...CARD_ART_KEYS].filter((k) => !used.has(k))).toEqual([]);
  });

  it("names the key after the card's own tier and bonus, so art is tinted to the gem", () => {
    for (const card of CARDS) {
      expect(artKeyFor(card)).toMatch(new RegExp(`^t${card.tier}-${card.bonus}-[abc]$`));
    }
  });

  it("spreads a bucket's cards across its variants instead of repeating one", () => {
    // Tier 1 has 8 cards per colour, tier 2 six, tier 3 four - so every bucket is big enough
    // to use all three variants, and none should lean on a single illustration.
    for (const tier of TIERS) {
      for (const colour of GEM_COLORS) {
        const bucket = CARDS.filter((c) => c.tier === tier && c.bonus === colour);
        const used = new Set(bucket.map(artKeyFor));
        expect(used.size, `tier ${tier} ${colour}`).toBe(VARIANTS.length);
      }
    }
  });

  it("is stable: the same card always gets the same illustration", () => {
    for (const card of CARDS) expect(artKeyFor(card)).toBe(artKeyFor(card));
  });

  it("gives each of the ten nobles its own portrait", () => {
    expect(NOBLE_ART_KEYS).toHaveLength(10);
    expect(new Set(NOBLE_ART_KEYS).size).toBe(10);
    for (const noble of NOBLES) expect(NOBLE_ART_KEYS).toContain(nobleArtKey(noble));
  });
});

describe("bucket sizes (a guard on the dataset as much as on the keys)", () => {
  it("has the official per-tier card counts", () => {
    const counts: Record<Tier, number> = { 1: 0, 2: 0, 3: 0 };
    for (const card of CARDS) counts[card.tier] += 1;
    expect(counts).toEqual({ 1: 40, 2: 30, 3: 20 });
  });
});
