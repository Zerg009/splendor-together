import type { ThemePack } from "@splendor/art";
import type { TokenColor } from "@splendor/engine";
import { GemImage } from "../GemIcon.js";
import { EmptyCell } from "./SeatPieces.js";

/**
 * The "jewel" half of PLAYER_PANEL_A.md's two-ledger panel: a spendable gem in hand - exactly
 * `YourSeat.tsx`'s own "gems in hand" recipe (a thin ring on a dark recessed face, the
 * photographed stone sitting in it, the count on its own badge riding the ring's outer corner),
 * the same recipe `TokenBank.tsx`'s piles were brought over to as well, so all three places a
 * gem count is shown - the bank, an opponent's hand, your own - now read as the same object.
 * Always shows its badge, "0" included, same as the bank.
 *
 * Diameter-driven the same way `CardTile` is width-driven, so one component covers full (36),
 * compact (26) and the k-scale in between.
 */
export function GemChip({
  theme,
  color,
  count,
  diameter = 36,
}: {
  readonly theme: ThemePack;
  readonly color: TokenColor;
  readonly count: number;
  readonly diameter?: number;
}) {
  const empty = count <= 0;
  const badgeMin = Math.max(16, Math.round(diameter * 0.4));
  return (
    <span className="relative inline-block shrink-0" style={{ width: diameter, height: diameter }}>
      <span
        role="img"
        aria-label={`${color}: ${count} in hand`}
        className="relative flex h-full w-full items-center justify-center rounded-full border-2 shadow-inner"
        style={{ borderColor: "rgba(205,182,142,.4)", background: "rgba(0,0,0,.15)" }}
      >
        {empty ? <EmptyCell round size={Math.round(diameter * 0.71)} /> : <GemImage theme={theme} color={color} size={Math.round(diameter * 0.86)} />}
      </span>
      <span
        className="ch-numeral absolute flex items-center justify-center rounded-full border-2 border-[var(--gilt)] bg-[var(--parchment)] text-[var(--ink)]"
        style={{
          minWidth: badgeMin,
          height: badgeMin,
          right: -diameter * 0.06,
          bottom: -diameter * 0.06,
          fontSize: Math.round(badgeMin * 0.58) + 2,
          padding: "0 4px",
        }}
      >
        {count}
      </span>
    </span>
  );
}
