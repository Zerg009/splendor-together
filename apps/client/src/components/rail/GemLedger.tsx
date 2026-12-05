import type { ThemePack } from "@splendor/art";
import { TOKEN_COLORS, type TokenColor } from "@splendor/engine";
import type { RedactedPlayer } from "@splendor/protocol";
import { GemIcon } from "../GemIcon.js";

/**
 * A plain number on a solid gem-coloured ground - no silhouette, no border ring. The reference
 * image the user pointed at draws both the opponent ledger's rows this way (a user request,
 * replacing the pill-with-icon treatment `CostDisc` uses elsewhere): this ledger is small and
 * dense enough across six columns that the colour alone, read against the column's own header
 * icon just above, is clearer than packing an icon into the same few pixels as the number.
 * `round` tells bonus cards (card-shaped) and loose gems (poker-chip disc) apart - the one piece
 * of the design's shape grammar this still keeps. The bonus chip is a true rectangle, not a
 * square - a second user request, after the first pass used the same square footprint for both:
 * a card is taller than it is wide, so a narrower-than-tall shape reads as "card" at a glance
 * the way an actual square doesn't, regardless of what DESIGN.md's own prose calls it.
 * Builds its own empty (dashed, zero) state rather than delegating to `SeatPieces.tsx`'s
 * `EmptyCell`, so the dashed placeholder is the same rectangle as the filled chip, not a square.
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
  // Scaled 1.5x from the first pass (15px / 17x12) - a user found this ledger still too small
  // to fit the room the rail column actually gives it.
  const shapeClass = round ? "h-[23px] w-[23px] rounded-full" : "h-[26px] w-[18px] rounded-[3px]";
  if (count <= 0) {
    return <span aria-hidden="true" className={`block border border-dashed border-[var(--ink)]/30 ${shapeClass}`} />;
  }
  const ink = color === "diamond" || color === "gold" ? "var(--ink)" : "#ffffff";
  return (
    <span
      className={`ch-numeral flex items-center justify-center text-[15px] leading-none ${shapeClass}`}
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
          <GemIcon key={c} theme={theme} color={c} size={16} />
        ))}
      </div>
      <div ref={tableauRef} className="grid grid-cols-6 items-center justify-items-center gap-1">
        {TOKEN_COLORS.map((c) =>
          c === "gold" ? (
            <span key={c} aria-hidden="true" className="block h-[26px] w-[18px]" />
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
