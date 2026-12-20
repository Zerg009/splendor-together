import type { SeatPay } from "./rail/SeatLedger.js";
import type { ThemePack } from "@splendor/art";
import type { GemColor } from "@splendor/engine";
import type { PlayerView, RedactedPlayer } from "@splendor/protocol";
import type { ReactNode } from "react";
import { RailHeader } from "./rail/RailHeader.js";
import { DetailsSheet } from "./rail/DetailsSheet.js";
import { OpponentRow } from "./rail/OpponentRow.js";
import { useOpponentSheet } from "./rail/useOpponentSheet.js";
import { YourSeat } from "./rail/YourSeat.js";
import { TokenBank } from "./TokenBank.js";

/**
 * The tablet-portrait board, specs/04: single column, header then a 2-column opponents grid
 * then the baize (bank+nobles as a top strip, market below) then your seat and the action
 * panel side by side. A separate top-level composition from the desktop board rather than a
 * CSS reflow of it - see styles.css's `.tablet-board` comment for why.
 */
export function TabletBoard({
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
  marketNode,
  actionPanel,
  buyableReservedIds,
  pay,
  selectedReservedId,
  onSelectReserved,
  localSelectionActive,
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
  readonly marketNode: ReactNode;
  readonly actionPanel: ReactNode;
  readonly buyableReservedIds: ReadonlySet<string>;
  /** Payment preview for the selected card, shown on your seat's ledger. */
  readonly pay: SeatPay | null;
  readonly selectedReservedId: string | null;
  readonly onSelectReserved: (cardId: string) => void;
  readonly localSelectionActive: boolean;
}) {
  const sheet = useOpponentSheet(view, localSelectionActive);
  // See PlayerRail.tsx's own copy of this comment: `view.active` is never cleared once the
  // game ends, so without this the last-active seat reads as "their turn" forever.
  const gameOver = view.phase === "finished";
  return (
    <div className="tablet-board">
      <RailHeader
        roomCode={roomCode}
        view={view}
        names={names}
        unreadChat={unreadChat}
        onLeave={onLeave}
        onOpenChat={onOpenChat}
        onOpenMenu={onOpenMenu}
      />

      {/* specs/04: "a 2-column grid of compact opponent panels... with 3 opponents use 3
          columns or let the third wrap; unverified." Letting it wrap is the simpler of the
          two and doesn't need a player-count special case. */}
      <div className="tablet-opponents">
        {view.players
          .filter((p) => p.seat !== view.seat)
          .map((p) => {
            const isActive = p.seat === view.active && !gameOver;
            const isOpen = sheet.open !== null && sheet.open.seat === p.seat;
            return (
              <div key={p.seat} ref={sheet.registerRow(p.seat)} {...sheet.hoverHandlers(p.seat)}>
                <OpponentRow
                  player={p}
                  name={names[p.seat] ?? `Seat ${p.seat}`}
                  theme={theme}
                  k={1}
                  isActive={isActive}
                  isOpen={isOpen}
                  onToggle={sheet.onRowClick(p.seat)}
                />
              </div>
            );
          })}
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

      <div className="tablet-baize">
        <div className="tablet-baize-top">
          <div className="tablet-bank-strip">
            <TokenBank theme={theme} bank={bank} draft={draft} canClick={canClickGem} onClick={onClickGem} orientation="row" />
          </div>
          <div className="tablet-nobles-strip">
            {/* Index keys: `nobleTiles` is a stable, non-reordering array built fresh each
                render in Board.tsx (one entry per live noble, in `view.nobles`' own order). */}
            {nobleTiles.map((tile, i) => (
              <div className="noble-slot" key={i}>
                {tile}
              </div>
            ))}
            {visitedNobleSlots.map((slot, i) => (
              <div className="noble-slot" key={`visited-${i}`}>
                {slot}
              </div>
            ))}
          </div>
        </div>

        {marketNode}
      </div>

      <div className="tablet-seat-row">
        <div className="tablet-seat-col">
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
        </div>
        <div className="tablet-action-col">{actionPanel}</div>
      </div>
    </div>
  );
}
