import type { TokenColor } from "@splendor/engine";

/**
 * A gem in hand (spendable), drawn as a coin - a coloured disc with a white number, sitting in
 * `Ledger`'s dark tray directly under its matching `CardTile`. No gem silhouette on the coin
 * itself (docs/OPPONENT_ROW_V2.md's colourblind note): the tile right above it already carries
 * the shape, and the two rows' own column alignment is what keeps a colour readable without one.
 */
export function GemCoin({ color, count, diameter }: { readonly color: TokenColor; readonly count: number; readonly diameter: number }) {
  if (count <= 0) {
    return (
      <span
        role="img"
        aria-label={`${color}: none in hand`}
        className="box-border block rounded-full border border-dashed"
        style={{ width: diameter, height: diameter, borderColor: "rgba(243,231,201,.28)" }}
      />
    );
  }
  const ink = color === "diamond" || color === "gold" ? "var(--ink)" : "#ffffff";
  return (
    <span
      role="img"
      aria-label={`${color}: ${count} in hand`}
      className="ch-numeral box-border grid place-items-center rounded-full"
      style={{
        width: diameter,
        height: diameter,
        background: `radial-gradient(circle at 35% 30%, var(--gem-${color}-hi), var(--gem-${color}) 70%)`,
        boxShadow: `0 0 0 1.5px rgba(245,236,214,.85), 0 0 0 2.5px var(--gem-${color}-dk), 0 1px 2px rgba(0,0,0,.6)`,
        fontFamily: "var(--font-body)",
        fontWeight: 800,
        fontSize: diameter * 0.62,
        lineHeight: 1,
        color: ink,
      }}
    >
      {count}
    </span>
  );
}
