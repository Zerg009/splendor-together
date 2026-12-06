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
import { CardsLedger, GemsTray } from "./GemLedger.js";
import { CardsNobleLine, PrestigeNumeral, SeatAvatar } from "./SeatPieces.js";

/**
 * One opponent's seat in the rail - PLAYER_PANEL_A.md's "two ledgers" structure: a header row
 * (prestige, identity, reserved), the cards ledger (paper tiles, permanent discounts), the gems
 * tray (poker chips, spendable), then what they did on their last turn underneath. Replaces the
 * old layout's single `GemLedger` - one flat-colour-fill grid shared by both bonus cards and
 * loose gems, which the brief's whole point is to stop doing.
 *
 * `k` is the brief's own size scale (1 = full, .72 = compact at 1366x768 with 2+ opponents) -
 * `PlayerRail`/`Board.tsx` choose it, this component just renders at whatever it's given.
 *
 * Claims all three of this seat's flight anchors (`tokens`, `tableau`, `reserve`) itself, rather
 * than leaving the ledgers to claim their own - every anchor for a seat is claimed in exactly
 * one place, so there is no risk of two elements racing for the same name.
 */
export function OpponentSeat({
  player,
  name,
  theme,
  isActive,
  log,
  k = 1,
}: {
  readonly player: RedactedPlayer;
  readonly name: string;
  readonly theme: ThemePack;
  readonly isActive: boolean;
  readonly log: readonly RedactedLogEntry[];
  /** The brief's size scale - defaults to full (1) for every existing caller. */
  readonly k?: number;
}) {
  const tokensAnchor = useAnchor(anchors.tokens(player.seat));
  const tableauAnchor = useAnchor(anchors.tableau(player.seat));
  const reserveAnchor = useAnchor(anchors.reserve(player.seat));

  const lastAction = lastActionFor(log, player.seat);
  const lastText = lastAction === null ? null : describeAction(lastAction);
  const lastGems = lastAction === null ? [] : gemsForAction(lastAction);

  return (
    <div
      className={`player-seat parchment-surface flex flex-col gap-2.5 rounded-lg border-2 p-3 transition ${
        isActive
          ? // specs/11: active player pulse, candle, 2.4s loop. A user compared this against
            // specs/08's own reference image and found it too dim, hence the separate, brighter
            // `opponent-candle` keyframe rather than the shared `candle` one `ActionCard` uses.
            "border-[var(--candle)] [animation:opponent-candle_2.4s_ease-in-out_infinite]"
          : "border-[var(--cream-2)]/70"
      }`}
    >
      <div className="flex items-center gap-3">
        <PrestigeNumeral points={player.points} />

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-center gap-1.5">
            <SeatAvatar name={name} colour={seatColour(player.seat)} />
            <span className="ch-body truncate text-xs font-semibold text-[var(--ink)]">{name}</span>
          </div>
          <CardsNobleLine cards={player.purchased.length} nobles={player.nobles.length} />
        </div>

        {/* "Reserved" always shows - a "none" fallback rather than hiding the row at zero, per
            PLAYER_PANEL_A.md's own `head()` formula. specs/08: "reserved + tiny tier-marked card
            backs (identity secret)". Each reserve the server sends for another seat is hidden
            ({hidden:true, tier}); the hidden:false branch only exists so this also renders
            correctly if it's ever reused somewhere identity isn't secret, falling back to the
            card's own tier. */}
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span className="ch-label text-[10px] text-[var(--ink)]/60">reserved</span>
          <div ref={reserveAnchor} className="flex items-center gap-1">
            {player.reserved.length > 0 ? (
              player.reserved.map((r, i) => (
                <HiddenReservedCard key={i} theme={theme} tier={r.hidden ? r.tier : cardById(r.cardId).tier} />
              ))
            ) : (
              <span className="ch-body text-xs text-[var(--ink)]/50">none</span>
            )}
          </div>
        </div>
      </div>

      <CardsLedger player={player} theme={theme} k={k} tableauRef={tableauAnchor} />
      <GemsTray player={player} theme={theme} k={k} tokensRef={tokensAnchor} />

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
