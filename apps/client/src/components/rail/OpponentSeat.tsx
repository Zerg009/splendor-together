import type { ThemePack } from "@splendor/art";
import type { RedactedPlayer } from "@splendor/protocol";
import { useAnchor } from "../../lib/anchors.js";
import { anchors } from "../../lib/flight.js";
import { GemLedger } from "./GemLedger.js";
import { ReservedMarks } from "./SeatPieces.js";

/**
 * One opponent's seat in the rail: name, prestige, a one-line summary, and the gem ledger.
 *
 * Claims all three of this seat's flight anchors (`tokens`, `tableau`, `reserve`) itself, rather
 * than leaving `GemLedger` to claim its own - every anchor for a seat is now claimed in exactly
 * one place, so there is no risk of two elements racing for the same name the way `tableau` used
 * to between this component's old bonus-pill row and the owned-cards column.
 */
export function OpponentSeat({
  player,
  name,
  theme,
  isActive,
}: {
  readonly player: RedactedPlayer;
  readonly name: string;
  readonly theme: ThemePack;
  readonly isActive: boolean;
}) {
  const tokensAnchor = useAnchor(anchors.tokens(player.seat));
  const tableauAnchor = useAnchor(anchors.tableau(player.seat));
  const reserveAnchor = useAnchor(anchors.reserve(player.seat));

  return (
    <div
      className={`player-seat flex flex-col gap-1.5 rounded-lg border-2 p-2 transition ${
        isActive
          ? "border-[var(--candle)] bg-[var(--candle)]/15 shadow-md shadow-[var(--candle)]/20"
          : "border-[var(--cream-2)]/70 bg-[var(--parchment)]/90"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="ch-body truncate text-xs font-semibold text-[var(--ink)]">{name}</span>
        <span className="ch-numeral shrink-0 rounded-full bg-[var(--ink)] px-1.5 py-0.5 text-[10px] text-[var(--cream)]">
          {player.points}
        </span>
      </div>

      <span className="ch-body text-[10px] text-[var(--ink)]/70">
        {player.purchased.length} card{player.purchased.length === 1 ? "" : "s"}
        {player.nobles.length > 0 ? ` · ${player.nobles.length} noble${player.nobles.length === 1 ? "" : "s"}` : ""}
      </span>

      {/* The flight target for this seat's reserves. An opponent's reserved card is secret,
          so there is nothing to draw here beyond the count - but a `reserve` log entry
          still names this seat, and the flight needs somewhere on screen to land. */}
      <span ref={reserveAnchor}>
        <ReservedMarks count={player.reserved.length} />
      </span>

      <GemLedger player={player} theme={theme} tokensRef={tokensAnchor} tableauRef={tableauAnchor} />
    </div>
  );
}
