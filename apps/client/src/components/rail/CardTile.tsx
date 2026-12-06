import type { ThemePack } from "@splendor/art";
import type { GemColor } from "@splendor/engine";
import { GemImage, GemIcon } from "../GemIcon.js";

/**
 * The "paper" half of PLAYER_PANEL_A.md's two-ledger panel: a permanent card-colour discount,
 * drawn as a printed card stock would be - a light top band carrying the gem, the count large
 * below it - rather than the flat colour-fill number `GemLedger`'s old `ColorCount` used for
 * both cards and gems alike, which is exactly the "share one column grid, same colours, same
 * style of number" problem the brief names. `GemChip` (below) is this tile's "jewel" twin;
 * together they're meant to look like two different kinds of object even shrunk to compact size.
 *
 * All measurements follow the brief's own `ctile` formulas (docs/design/reference/panel.py),
 * driven purely off `width` so the same component serves full, compact and anything the k-scale
 * asks for - no separate size variants to keep in sync.
 */
export function CardTile({
  theme,
  color,
  count,
  width = 46,
}: {
  readonly theme: ThemePack;
  readonly color: GemColor;
  readonly count: number;
  readonly width?: number;
}) {
  const h = Math.round(width * 1.36);
  const edge = color === "diamond" ? "#a99f90" : theme.gems[color].fill;

  if (count <= 0) {
    return (
      <span
        role="img"
        aria-label={`no ${color} cards`}
        className="grid shrink-0 place-items-center rounded"
        style={{ width, height: h, border: "1.5px dashed rgba(90,68,48,.42)" }}
      >
        <span style={{ opacity: 0.28, filter: "grayscale(1)" }}>
          <GemIcon theme={theme} color={color} size={Math.round(width * 0.4)} />
        </span>
      </span>
    );
  }

  const bandHeight = Math.round(h * 0.36);
  const borderWidth = Math.max(3, Math.round(width * 0.07));
  // The pile hint: one extra offset layer at 2+ cards, a second at 4+ - never more than two,
  // since the numeral (not the stack depth) is what has to carry a count that can reach 18+.
  const pileLayers: string[] = [];
  if (count >= 2) pileLayers.push("3px -3px 0 -1px #e4d6b2");
  if (count >= 4) pileLayers.push("6px -6px 0 -2px #d3c29a");
  const boxShadow = [...pileLayers, "0 0 0 1px rgba(42,27,16,.5)", "0 2px 3px rgba(0,0,0,.35)"].join(",");

  return (
    <span
      role="img"
      aria-label={`${count} ${color} cards, discount ${count}`}
      className="relative flex shrink-0 flex-col rounded"
      style={{ width, height: h, background: "linear-gradient(180deg,#fbf4e3,#efe2c2)", boxShadow }}
    >
      <span
        className="box-content grid place-items-center"
        style={{ height: bandHeight, borderBottom: `${borderWidth}px solid ${edge}` }}
      >
        <GemImage theme={theme} color={color} size={Math.round(bandHeight * 0.74)} />
      </span>
      <span
        className="ch-numeral flex-1"
        style={{ display: "grid", placeItems: "center", fontSize: Math.round(h * 0.34), lineHeight: 1, color: "#2a1b10" }}
      >
        {count}
      </span>
    </span>
  );
}
