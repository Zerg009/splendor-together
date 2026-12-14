import type { ThemePack } from "@splendor/art";
import type { GemColor } from "@splendor/engine";
import { GemIcon } from "../GemIcon.js";

/**
 * A card owned (permanent discount), drawn as a paper tile - cream face, ink number, the gem on
 * top, a gem-coloured bottom edge. `GemCoin` (spendable gems) is the dark-tray coin this sits
 * directly above in `Ledger`; the two shapes, not just two colours, are what makes cards and
 * gems impossible to confuse at a glance (docs/OPPONENT_ROW_V2.md).
 *
 * Diamond's own fill (`--gem-diamond`) is near-white, the same as the tile's own paper - using
 * it for the bottom edge would vanish into the paper, so diamond borrows its darker `-dk` tone
 * for that edge instead. Every other colour uses its plain fill.
 */
export function CardTile({
  theme,
  color,
  count,
  width,
  height,
}: {
  readonly theme: ThemePack;
  readonly color: GemColor;
  readonly count: number;
  readonly width: number;
  readonly height: number;
}) {
  if (count <= 0) {
    return (
      <span
        role="img"
        aria-label={`no ${color} cards`}
        className="box-border grid place-items-center rounded-[3px] border border-dashed"
        style={{ width, height, borderColor: "rgba(90,68,48,.45)" }}
      >
        <span style={{ color: "#8c8478", opacity: 0.25 }}>
          <GemIcon theme={theme} color={color} size={height * 0.3} mono />
        </span>
      </span>
    );
  }
  const edge = color === "diamond" ? "var(--gem-diamond-dk)" : `var(--gem-${color})`;
  return (
    <span
      role="img"
      aria-label={`${count} ${color} card${count === 1 ? "" : "s"}, discount ${count}`}
      className="box-border flex flex-col items-center justify-center gap-0 rounded-[3px] pt-px"
      style={{
        width,
        height,
        background: "linear-gradient(180deg,#fffaf0,#efe2c2)",
        borderBottom: `${Math.max(3, height * 0.12)}px solid ${edge}`,
        boxShadow: "0 0 0 1px rgba(42,27,16,.55), 0 1px 2px rgba(0,0,0,.35)",
      }}
    >
      <GemIcon theme={theme} color={color} size={height * 0.34} />
      <span className="ch-numeral leading-[0.95]" style={{ fontSize: height * 0.52, color: "var(--ink)" }}>
        {count}
      </span>
    </span>
  );
}
