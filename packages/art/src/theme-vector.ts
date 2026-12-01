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

function star(outer: number, inner: number, points: number, rotationDeg: number): string {
  const cx = 12;
  const cy = 12;
  const verts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const angle = ((180 / points) * i + rotationDeg) * (Math.PI / 180);
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    verts.push(`${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  return `M${verts[0]} L${verts.slice(1).join(" L")} Z`;
}

const GEMS: Record<string, GemVisual> = {
  diamond: { fill: "#f8fafc", accent: "#64748b", shapeName: "rhombus", path: regularPolygon(4, -90) },
  sapphire: { fill: "#2563eb", accent: "#1e3a8a", shapeName: "square", path: regularPolygon(4, -45) },
  emerald: { fill: "#16a34a", accent: "#14532d", shapeName: "pentagon", path: regularPolygon(5, -90) },
  ruby: { fill: "#dc2626", accent: "#7f1d1d", shapeName: "circle", path: regularPolygon(24, 0) },
  onyx: { fill: "#27272a", accent: "#a1a1aa", shapeName: "hexagon", path: regularPolygon(6, -90) },
  gold: { fill: "#eab308", accent: "#78350f", shapeName: "star", path: star(10, 4, 5, -90) },
};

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
  boardSurface: "#3b2a1c",
  cardFace: "#fffdf7",
};
