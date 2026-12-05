import type { GemVisual, ThemePack } from "./types.js";

/**
 * Six distinct silhouettes on a 24x24 viewBox, one per token colour, each generated from a
 * regular polygon so a colourblind player can tell gems apart by shape as well as colour -
 * the same convention several other digital Splendor implementations use.
 */
function regularPolygon(sides: number, rotationDeg: number): string {
  const cx = 12;
  const cy = 12;
  const r = 10;
  const points: string[] = [];
  for (let i = 0; i < sides; i++) {
    const angle = ((360 / sides) * i + rotationDeg) * (Math.PI / 180);
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    points.push(`${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  return `M${points[0]} L${points.slice(1).join(" L")} Z`;
}

/**
 * An irregular rounded lump, hand-tuned on the same 24x24 viewBox rather than generated from a
 * formula like the other five - gold is the one gem whose real-world shape (DESIGN.md's shape
 * grammar: "gold = nugget") is itself irregular, so it's also the one silhouette here that
 * isn't a regular polygon. Previously a star, which a player reported as genuinely confusing in
 * play ("idk which is which and the gold is star for some reason") - a star reads as a rating
 * or a favourite, not a lump of a precious metal.
 */
const NUGGET_PATH =
  "M5.5 13.2 C4.6 10.4 6.1 7.4 9 6.1 C11.3 5.1 14.1 5 16.6 6.3 C19.4 7.8 20.4 10.9 19.1 13.8" +
  " C17.9 16.5 14.9 18.6 11.8 18.2 C8.5 17.8 6.5 16.1 5.5 13.2 Z";

const GEMS: Record<string, GemVisual> = {
  diamond: { fill: "#f8fafc", accent: "#64748b", shapeName: "rhombus", path: regularPolygon(4, -90) },
  sapphire: { fill: "#2563eb", accent: "#1e3a8a", shapeName: "square", path: regularPolygon(4, -45) },
  emerald: { fill: "#16a34a", accent: "#14532d", shapeName: "pentagon", path: regularPolygon(5, -90) },
  ruby: { fill: "#dc2626", accent: "#7f1d1d", shapeName: "circle", path: regularPolygon(24, 0) },
  onyx: { fill: "#27272a", accent: "#a1a1aa", shapeName: "hexagon", path: regularPolygon(6, -90) },
  gold: { fill: "#eab308", accent: "#78350f", shapeName: "nugget", path: NUGGET_PATH },
};

/**
 * "The Counting House" - a merchant's table after dark. A walnut room, a baize market, parchment
 * for anything read, and gilt reserved for what a player can actually act on. Named here once
 * so a component asks for `theme.palette.gilt`, never a bare hex, and a future theme pack can
 * propose a different room without a single component changing.
 */
const COUNTING_HOUSE = {
  ink: "#2a1b10",
  cream: "#f3e7c9",
  cream2: "#cdb68e",
  gilt: "#f0cf75",
  candle: "#f2b84b",
  oxblood: "#7e231b",
  smoke: "#d6c7a6",
} as const;

export const VECTOR_THEME: ThemePack = {
  id: "theme-vector",
  name: "Vector",
  gems: GEMS as ThemePack["gems"],
  tiers: {
    1: { background: "#fdf6e3", border: "#c9a86a", label: "I" },
    2: { background: "#f0e6d2", border: "#a67c3d", label: "II" },
    3: { background: "#e8d9b5", border: "#7c5a2a", label: "III" },
  },
  nobleFrame: { background: "#f5efe3", border: "#8a6d3b" },
  palette: COUNTING_HOUSE,
  walnutTable: "#3b2a1c",
  greenBaize: "#1f6b43",
  parchment: COUNTING_HOUSE.cream,
  leatherBlotter: "#4a2420",
  cardFace: "#fffdf7",
};
