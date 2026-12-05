import type { ThemePack } from "@splendor/art";
import { cardById } from "@splendor/engine";
import type { RedactedLogEntry, RedactedPlayer } from "@splendor/protocol";
import { useAnchor } from "../../lib/anchors.js";
import { anchors } from "../../lib/flight.js";
import { gemsForAction, lastActionFor } from "../../lib/lastTurn.js";
import { describeAction } from "../../lib/logPhrases.js";
import { seatColour } from "../../lib/seatColour.js";
import { HiddenReservedCard } from "../DevCard.js";
import { GemIcon } from "../GemIcon.js";
import { GemLedger } from "./GemLedger.js";
import { CardsNobleLine, PrestigeNumeral, SeatAvatar } from "./SeatPieces.js";

/**
 * One opponent's seat in the rail: prestige, identity, a one-line summary and the gem ledger
 * across the top, then what they did on their last turn underneath.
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
  log,
}: {
  readonly player: RedactedPlayer;
  readonly name: string;
  readonly theme: ThemePack;
  readonly isActive: boolean;
  readonly log: readonly RedactedLogEntry[];
}) {
  const tokensAnchor = useAnchor(anchors.tokens(player.seat));
  const tableauAnchor = useAnchor(anchors.tableau(player.seat));
  const reserveAnchor = useAnchor(anchors.reserve(player.seat));

  const lastAction = lastActionFor(log, player.seat);
  const lastText = lastAction === null ? null : describeAction(lastAction);
  const lastGems = lastAction === null ? [] : gemsForAction(lastAction);

  return (
    <div
      className={`player-seat parchment-surface flex flex-col gap-1.5 rounded-lg border-2 p-2 transition ${
        isActive
          ? // specs/11: active player pulse, candle, 2.4s loop. A user compared this against
            // specs/08's own reference image and found it too dim, hence the separate, brighter
            // `opponent-candle` keyframe rather than the shared `candle` one `ActionCard` uses.
            "border-[var(--candle)] [animation:opponent-candle_2.4s_ease-in-out_infinite]"
          : "border-[var(--cream-2)]/70"
      }`}
    >
      <div className="flex items-start gap-3">
        <PrestigeNumeral points={player.points} />

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-center gap-1.5">
            <SeatAvatar name={name} colour={seatColour(player.seat)} />
            <span className="ch-body truncate text-xs font-semibold text-[var(--ink)]">{name}</span>
          </div>
          <CardsNobleLine cards={player.purchased.length} nobles={player.nobles.length} />
          {/* specs/08: "reserved + tiny tier-marked card backs (identity secret)" - was a bare
              count (`ReservedMarks`), which named how many without saying anything else. Each
              reserve the server sends for another seat is hidden (`{hidden:true, tier}`); the
              `hidden:false` branch only exists so this also renders correctly if it's ever
              reused somewhere identity isn't secret, falling back to the card's own tier. */}
          {player.reserved.length > 0 && (
            <div ref={reserveAnchor} className="flex items-center gap-1">
              <span className="ch-label text-[9px] text-[var(--ink)]/60">reserved</span>
              {player.reserved.map((r, i) => (
                <HiddenReservedCard key={i} theme={theme} tier={r.hidden ? r.tier : cardById(r.cardId).tier} />
              ))}
            </div>
          )}
        </div>

        <GemLedger player={player} theme={theme} tokensRef={tokensAnchor} tableauRef={tableauAnchor} />
      </div>

      {lastText !== null && (
        <p className="ch-body flex items-center gap-1 border-t border-[var(--cream-2)]/60 pt-1 text-[10px] italic text-[var(--ink)]/60">
          Last turn: {lastText}
          {lastGems.map((c, i) => (
            <GemIcon key={`${c}-${i}`} theme={theme} color={c} size={10} />
          ))}
        </p>
      )}
    </div>
  );
}
