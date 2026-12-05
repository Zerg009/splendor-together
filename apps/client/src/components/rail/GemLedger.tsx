import type { ThemePack } from "@splendor/art";
import { TOKEN_COLORS, type TokenColor } from "@splendor/engine";
import type { RedactedPlayer } from "@splendor/protocol";
import { GemIcon } from "../GemIcon.js";
import { EmptyCell } from "./SeatPieces.js";

/**
 * A plain number on a solid gem-coloured ground - no silhouette, no border ring. The reference
 * image the user pointed at draws both the opponent ledger's rows this way (a user request,
 * replacing the pill-with-icon treatment `CostDisc` uses elsewhere): this ledger is small and
 * dense enough across six columns that the colour alone, read against the column's own header
 * icon just above, is clearer than packing an icon into the same few pixels as the number.
 * `round` tells bonus cards (card-shaped, square corners) and loose gems (poker-chip disc) apart
 * - the one piece of the design's shape grammar this still keeps.
 */
function ColorCount({
  theme,
  color,
  count,
  round,
}: {
  readonly theme: ThemePack;
  readonly color: TokenColor;
  readonly count: number;
  readonly round: boolean;
}) {
  if (count <= 0) return <EmptyCell round={round} />;
  const ink = color === "diamond" || color === "gold" ? "var(--ink)" : "#ffffff";
  return (
    <span
      className={`ch-numeral flex h-[15px] min-w-[15px] items-center justify-center px-[2px] text-[10px] leading-none ${
        round ? "rounded-full" : "rounded-[3px]"
      }`}
      style={{ background: theme.gems[color].fill, color: ink }}
    >
      {count}
    </span>
  );
}

/**
 * An opponent's ledger: a fixed 6-column grid (the 5 gems, then gold), bonus cards owned on top
 * and loose gems held below, so every colour sits in the same column whether or not it's the one
 * you're currently comparing. Gold has no bonus row of its own - it is never a permanent
 * discount - so that cell is left as plain space rather than a dashed zero, which would claim a
 * currency that doesn't exist.
 *
 * The flight anchors for this seat's tokens/bonuses are claimed by the parent `OpponentSeat`,
 * not here - every anchor for a seat is claimed in exactly one place now, so the ref callbacks
 * just land wherever this component happens to put the right element.
 */
export function GemLedger({
  player,
  theme,
  tokensRef,
  tableauRef,
}: {
  readonly player: RedactedPlayer;
  readonly theme: ThemePack;
  readonly tokensRef: (node: HTMLElement | null) => void;
  readonly tableauRef: (node: HTMLElement | null) => void;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      {/* Which column is which colour, named once at the top rather than re-reading it off
          every chip below - the chips themselves carry colour and shape, not a label. */}
      <div className="grid grid-cols-6 items-center justify-items-center gap-1" aria-hidden="true">
        {TOKEN_COLORS.map((c) => (
          <GemIcon key={c} theme={theme} color={c} size={11} />
        ))}
      </div>
      <div ref={tableauRef} className="grid grid-cols-6 items-center justify-items-center gap-1">
        {TOKEN_COLORS.map((c) =>
          c === "gold" ? (
            <span key={c} aria-hidden="true" className="block h-[15px] w-[15px]" />
          ) : (
            <ColorCount key={c} theme={theme} color={c} count={player.bonuses[c]} round={false} />
          ),
        )}
      </div>
      <div ref={tokensRef} className="grid grid-cols-6 items-center justify-items-center gap-1">
        {TOKEN_COLORS.map((c) => (
          <ColorCount key={c} theme={theme} color={c} count={player.tokens[c]} round />
        ))}
      </div>
    </div>
  );
}
