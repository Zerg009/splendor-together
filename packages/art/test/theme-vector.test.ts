import { TOKEN_COLORS } from "@splendor/engine";
import { describe, expect, it } from "vitest";
import { VECTOR_THEME } from "../src/theme-vector.js";

describe("theme-vector", () => {
  it("defines a visual for every token colour, gold included", () => {
    for (const colour of TOKEN_COLORS) {
      expect(VECTOR_THEME.gems[colour], colour).toBeDefined();
      expect(VECTOR_THEME.gems[colour].fill).toMatch(/^#[0-9a-f]{6}$/i);
      expect(VECTOR_THEME.gems[colour].accent).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it("gives every colour a distinct shape, so colour is never the only signal", () => {
    const shapes = TOKEN_COLORS.map((c) => VECTOR_THEME.gems[c].shapeName);
    expect(new Set(shapes).size).toBe(TOKEN_COLORS.length);

    const paths = TOKEN_COLORS.map((c) => VECTOR_THEME.gems[c].path);
    expect(new Set(paths).size).toBe(TOKEN_COLORS.length);
  });

  it("produces well-formed SVG path data starting with a moveto", () => {
    for (const colour of TOKEN_COLORS) {
      expect(VECTOR_THEME.gems[colour].path).toMatch(/^M-?\d/);
      expect(VECTOR_THEME.gems[colour].path.trim().endsWith("Z")).toBe(true);
    }
  });

  it("defines a visual for every tier", () => {
    for (const tier of [1, 2, 3] as const) {
      expect(VECTOR_THEME.tiers[tier].label).toBeTruthy();
      expect(VECTOR_THEME.tiers[tier].background).toMatch(/^#[0-9a-f]{6}$/i);
    }
    expect(VECTOR_THEME.tiers[1].label).toBe("I");
    expect(VECTOR_THEME.tiers[2].label).toBe("II");
    expect(VECTOR_THEME.tiers[3].label).toBe("III");
  });
});
