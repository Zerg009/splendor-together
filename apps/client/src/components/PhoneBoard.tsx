import type { SeatPay } from "./rail/SeatLedger.js";
import type { ThemePack } from "@splendor/art";
import type { GemColor, Tier } from "@splendor/engine";
import type { PlayerView, RedactedPlayer } from "@splendor/protocol";
import type { ReactNode } from "react";
import type { TurnPrompt } from "../lib/turnPrompt.js";
import { seatColour } from "../lib/seatColour.js";
import { ActionPrompt } from "./ActionPrompt.js";
import { DetailsSheet } from "./rail/DetailsSheet.js";
import { RailHeader } from "./rail/RailHeader.js";
import { SeatAvatar } from "./rail/SeatPieces.js";
import { useOpponentSheet } from "./rail/useOpponentSheet.js";
import { YourSeat } from "./rail/YourSeat.js";
import { TokenBank } from "./TokenBank.js";

/** One opponent, reduced to a chip: wax-seal initial, name, prestige. Tapping it opens that
 *  opponent's details as a bottom sheet (`DetailsSheet`'s own phone variant) - the same cards,
 *  gems and "can pay" table the desktop rail's rows open. The 44px minimum height is the touch
 *  target. */
function OpponentChip({
  player,
  name,
  isActive,
  isOpen,
  onOpen,
}: {
  readonly player: RedactedPlayer;
  readonly name: string;
  readonly isActive: boolean;
  readonly isOpen: boolean;
  readonly onOpen: (event: { readonly detail: number }) => void;
}) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      aria-label={`${name}, ${player.points} prestige. Show details`}
      onClick={onOpen}
      className={`flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 transition active:bg-white/15 ${
        isActive ? "border-[var(--candle)] bg-[var(--candle)]/15" : "border-white/15 bg-white/5"
      } ${isOpen ? "ring-2 ring-[var(--gilt-hi)]" : ""}`}
    >
      <SeatAvatar name={name} colour={seatColour(player.seat)} />
      <span className="ch-body truncate text-sm font-semibold text-white/90">{name}</span>
      <span className="ch-numeral text-sm text-white/70">{player.points}</span>
    </button>
  );
}

/** Pips + "Tier III/II/I" label above each deck button - specs/05 asks for this; Stage 5b
 *  missed it entirely (only the deck button and card row were built). */
function TierHead({ tier, label }: { readonly tier: Tier; readonly label: string }) {
  return (
    <div className="phone-tier-head">
      {Array.from({ length: tier }, (_, i) => (
        <span key={i} aria-hidden="true" className="phone-tier-pip" />
      ))}
      <span className="ch-label text-xs text-white/70">Tier {label}</span>
    </div>
  );
}

/**
 * The phone board, specs/05: a sticky top bar, a scrolling baize (nobles row, then each tier as
 * its own section with a deck *button* instead of a deck card), your seat, and an action dock
 * pinned to the bottom of the viewport.
 *
 * `RailHeader` stays (Leave / room code / round / chat / menu) above the new opponent-chip row
 * rather than being replaced by it - the spec's "top bar" calls out chips/chat/menu specifically,
 * but says nothing about where leave/room-code/round go on phone, and dropping them silently
 * would be a real regression, not a visual simplification.
 */
export function PhoneBoard({
  view,
  theme,
  names,
  me,
  roomCode,
  unreadChat,
  onLeave,
  onOpenChat,
  onOpenMenu,
  bank,
  draft,
  canClickGem,
  onClickGem,
  nobleTiles,
  visitedNobleSlots,
  tierSections,
  prompt,
  actionPanel,
  buyableReservedIds,
  pay,
  selectedReservedId,
  onSelectReserved,
}: {
  readonly view: PlayerView;
  readonly theme: ThemePack;
  readonly names: readonly string[];
  readonly me: RedactedPlayer | undefined;
  readonly roomCode: string | null;
  readonly unreadChat: number;
  readonly onLeave: () => void;
  readonly onOpenChat: () => void;
  readonly onOpenMenu: () => void;
  readonly bank: PlayerView["bank"];
  readonly draft: readonly GemColor[];
  readonly canClickGem: (colour: GemColor) => boolean;
  readonly onClickGem: (colour: GemColor) => void;
  readonly nobleTiles: readonly ReactNode[];
  readonly visitedNobleSlots: readonly ReactNode[];
  readonly tierSections: readonly { readonly tier: Tier; readonly deck: ReactNode; readonly cards: ReactNode }[];
  /** For the sticky top banner only - specs/05 doesn't call for this (it wasn't there to find
   *  a problem with yet), but a real player found the turn/waiting status "hardly visible" at
   *  the bottom and asked for it up front instead. The bottom dock keeps the full `actionPanel`
   *  (actual controls); this is just the one-line status, always visible without scrolling. */
  readonly prompt: TurnPrompt;
  readonly actionPanel: ReactNode;
  readonly buyableReservedIds: ReadonlySet<string>;
  /** Payment preview for the selected card, shown on your seat's ledger. */
  readonly pay: SeatPay | null;
  readonly selectedReservedId: string | null;
  readonly onSelectReserved: (cardId: string) => void;
}) {
  // See PlayerRail.tsx's own copy of this comment: `view.active` is never cleared once the
  // game ends, so without this the last-active seat reads as "their turn" forever.
  const gameOver = view.phase === "finished";
  // Tap-only: `useOpponentSheet`'s hover-peek is gated on a hover-capable pointer, so on a phone
  // only the chip's click opens it. Nothing here starts a card selection that should close it.
  const sheet = useOpponentSheet(view, false);
  return (
    <div className="phone-board">
      <div className="phone-topbar">
        <RailHeader
          roomCode={roomCode}
          view={view}
          names={names}
          unreadChat={unreadChat}
          onLeave={onLeave}
          onOpenChat={onOpenChat}
          onOpenMenu={onOpenMenu}
        />
        <div className="phone-opponents-row">
          {view.players
            .filter((p) => p.seat !== view.seat)
            .map((p) => (
              <div key={p.seat} ref={sheet.registerRow(p.seat)} className="shrink-0">
                <OpponentChip
                  player={p}
                  name={names[p.seat] ?? `Seat ${p.seat}`}
                  isActive={p.seat === view.active && !gameOver}
                  isOpen={sheet.open !== null && sheet.open.seat === p.seat}
                  onOpen={sheet.onRowClick(p.seat)}
                />
              </div>
            ))}
        </div>
        <ActionPrompt prompt={prompt} />
      </div>

      {sheet.open !== null && sheet.openPlayer !== undefined && sheet.anchorRect !== null && (
        <DetailsSheet
          player={sheet.openPlayer}
          name={names[sheet.open.seat] ?? `Seat ${sheet.open.seat}`}
          theme={theme}
          k={1}
          log={view.log}
          anchor={sheet.anchorRect}
          excludeNode={sheet.openNode}
          focusCloseOnMount={sheet.open.focusClose}
          onClose={sheet.close}
          {...sheet.sheetHoverHandlers}
        />
      )}

      <div className="phone-baize">
        <div className="phone-nobles-row">
          {nobleTiles.map((tile, i) => (
            <div className="phone-noble-slot" key={i}>
              {tile}
            </div>
          ))}
          {visitedNobleSlots.map((slot, i) => (
            <div className="phone-noble-slot" key={`visited-${i}`}>
              {slot}
            </div>
          ))}
        </div>

        {tierSections.map(({ tier, deck, cards }) => (
          <div key={tier} className="phone-tier-section">
            <TierHead tier={tier} label={theme.tiers[tier].label} />
            {deck}
            <div className="phone-card-row">{cards}</div>
          </div>
        ))}
      </div>

      {me !== undefined && (
        <YourSeat
          player={me}
          name={names[view.seat] ?? `Seat ${view.seat}`}
          theme={theme}
          log={view.log}
          pay={pay}
          isActive={view.active === view.seat && !gameOver}
          targetPoints={view.config.targetPoints}
          maxTokens={view.config.maxTokens}
          maxReserved={view.config.maxReserved}
          buyableReservedIds={buyableReservedIds}
          selectedReservedId={selectedReservedId}
          onSelectReserved={onSelectReserved}
        />
      )}

      {/* specs/05: "The bank lives in the dock while taking gems (it is the control), not in
          the market" - pinned to the viewport bottom rather than scrolling with the baize. */}
      <div className="phone-dock">
        <div className="phone-dock-bank">
          <TokenBank theme={theme} bank={bank} draft={draft} canClick={canClickGem} onClick={onClickGem} orientation="row" />
        </div>
        {actionPanel}
      </div>
    </div>
  );
}
