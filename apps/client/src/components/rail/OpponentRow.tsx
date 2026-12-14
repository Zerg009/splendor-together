import type { ThemePack } from "@splendor/art";
import { cardById } from "@splendor/engine";
import type { RedactedPlayer } from "@splendor/protocol";
import type { CSSProperties, ReactNode } from "react";
import { useAnchor } from "../../lib/anchors.js";
import { anchors } from "../../lib/flight.js";
import { seatColour } from "../../lib/seatColour.js";
import { HiddenReservedCard } from "../DevCard.js";
import { Ledger } from "./Ledger.js";
import { PrestigeNumeral, WaxSeal } from "./SeatPieces.js";

/**
 * One opponent, one row - docs/OPPONENT_ROW_V2.md, superseding the old multi-line
 * `OpponentSeat`/`PLAYER_PANEL_A` card (too tall: 3 opponents caused a scrollbar). The whole row
 * is one `<button aria-expanded>` that opens `DetailsSheet` (built by the parent `PlayerRail`,
 * which owns "which seat's sheet is open" so only one is ever open at once).
 *
 * Claims all three of this seat's flight anchors itself (`tokens`, `tableau`, `reserve`),
 * passing ref callbacks down to `Ledger` for two of them - every anchor for a seat is claimed in
 * exactly one place, so there is no risk of two elements racing for the same name.
 *
 * `isActive`/`isOpen` are mutually describable but not mutually exclusive - the active player's
 * row can also be the one whose sheet is open. `isOpen`'s ring wins visually (it's the state the
 * user's cursor is literally on), but the candle glow still plays underneath it.
 */
export function OpponentRow({
  player,
  name,
  theme,
  k,
  isActive,
  isOpen,
  onToggle,
}: {
  readonly player: RedactedPlayer;
  readonly name: string;
  readonly theme: ThemePack;
  readonly k: number;
  readonly isActive: boolean;
  readonly isOpen: boolean;
  /** Takes the triggering event so the caller can tell a keyboard activation (`detail === 0`)
   *  from a mouse click - docs/OPPONENT_ROW_V2.md's keyboard section wants focus moved to the
   *  sheet's close button only for the former. */
  readonly onToggle: (event: { readonly detail: number }) => void;
}) {
  const tokensAnchor = useAnchor(anchors.tokens(player.seat));
  const tableauAnchor = useAnchor(anchors.tableau(player.seat));
  const reserveAnchor = useAnchor(anchors.reserve(player.seat));

  const nCards = player.purchased.length;
  const nGems = Object.values(player.tokens).reduce((a, b) => a + b, 0);
  const label = `${name}, ${player.points} prestige, ${nCards} card${nCards === 1 ? "" : "s"}, ${nGems} gem${
    nGems === 1 ? "" : "s"
  }. Show details`;

  let sub: ReactNode;
  if (isActive) {
    sub = (
      <span
        className="ch-label inline-flex w-fit items-center gap-1 rounded-[10px] px-[7px] py-[2px]"
        style={{ background: "var(--ink)", color: "var(--gilt-hi)", fontSize: Math.max(10, Math.round(11 * k)) }}
      >
        <span aria-hidden="true">⏳</span>choosing
      </span>
    );
  } else {
    const crowns = Array.from({ length: player.nobles.length }, (_, i) => (
      <span
        key={i}
        aria-hidden="true"
        className="shrink-0 rounded-[2px]"
        style={{ width: Math.round(11 * k), height: Math.round(11 * k), background: "linear-gradient(135deg, var(--gilt-hi), var(--gilt-dk))" }}
      />
    ));
    sub = (
      <span ref={reserveAnchor} className="ch-body flex items-center gap-1 text-[var(--ink-2)]" style={{ fontSize: Math.round(12 * k) }}>
        {player.reserved.length > 0 ? (
          player.reserved.map((r, i) => (
            <HiddenReservedCard key={i} theme={theme} tier={r.hidden ? r.tier : cardById(r.cardId).tier} width={Math.round(11 * k)} />
          ))
        ) : (
          <span>none</span>
        )}
        {crowns.length > 0 && <span style={{ width: 6 }} />}
        {crowns}
      </span>
    );
  }

  let shadow = "var(--parchment-edge)";
  let extraStyle: CSSProperties = {};
  if (isActive) {
    extraStyle = { animation: "opponent-candle 2.4s ease-in-out infinite" };
    shadow = "0 0 0 3px #f0cf75, 0 0 36px 9px rgba(242,184,75,.65), 0 10px 22px rgba(0,0,0,.5)";
  }
  if (isOpen) {
    shadow = "0 0 0 2px var(--gilt-hi), 0 0 0 4px rgba(26,18,12,.9), 0 8px 18px rgba(0,0,0,.45)";
  }

  return (
    <button
      type="button"
      aria-expanded={isOpen}
      aria-label={label}
      onClick={onToggle}
      className="parchment-surface flex w-full cursor-pointer items-center text-left"
      style={{
        borderRadius: 10,
        boxShadow: shadow,
        padding: `${Math.round(8 * k)}px ${Math.round(10 * k)}px ${Math.round(8 * k)}px ${Math.round(8 * k)}px`,
        gap: Math.round(9 * k),
        ...extraStyle,
      }}
    >
      <PrestigeNumeral points={player.points} k={k} />

      <span className="flex min-w-0 flex-1 flex-col" style={{ gap: Math.round(6 * k) }}>
        <span className="flex min-w-0 items-center" style={{ gap: Math.round(6 * k) }}>
          <WaxSeal name={name} colour={seatColour(player.seat)} size={Math.round(22 * k)} />
          <span
            className="ch-heading truncate text-[var(--ink)]"
            style={{ fontSize: Math.round(17 * k), fontWeight: 700 }}
          >
            {name}
          </span>
          <span
            aria-hidden="true"
            className="ml-auto shrink-0"
            style={{ fontSize: Math.round(14 * k), color: isOpen ? "var(--ink)" : "var(--ink-2)" }}
          >
            ‹
          </span>
        </span>
        {sub}
      </span>

      <Ledger player={player} theme={theme} k={k} tokensRef={tokensAnchor} tableauRef={tableauAnchor} />
    </button>
  );
}
