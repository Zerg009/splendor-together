import type { ThemePack } from "@splendor/art";
import { TOKEN_COLORS } from "@splendor/engine";
import type { RedactedPlayer } from "@splendor/protocol";
import { GemIcon, CostDisc, GemImage } from "../GemIcon.js";
import { EmptyCell } from "./SeatPieces.js";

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
            <span key={c} aria-hidden="true" className="block h-[14px] w-[14px]" />
          ) : player.bonuses[c] > 0 ? (
            <CostDisc key={c} theme={theme} color={c} count={player.bonuses[c]} shape="rect" className="text-[13px]" />
          ) : (
            <EmptyCell key={c} round={false} />
          ),
        )}
      </div>
      <div ref={tokensRef} className="grid grid-cols-6 items-center justify-items-center gap-1">
        {TOKEN_COLORS.map((c) =>
          player.tokens[c] > 0 ? (
            <span
              key={c}
              className="inline-flex h-[14px] items-center justify-center gap-0.5 rounded-full border border-[var(--cream-2)] bg-[var(--parchment)] px-0.5"
            >
              <GemImage theme={theme} color={c} size={9} />
              <span className="ch-numeral text-[9px] text-[var(--ink)]">{player.tokens[c]}</span>
            </span>
          ) : (
            <EmptyCell key={c} round />
          ),
        )}
      </div>
    </div>
  );
}
