import type { SeatPay } from "./SeatLedger.js";
import type { ThemePack } from "@splendor/art";
import type { ReactNode } from "react";
import type { PlayerView, RedactedPlayer } from "@splendor/protocol";
import { useElementWidth } from "../../lib/hooks.js";
import { DetailsSheet } from "./DetailsSheet.js";
import { OpponentRow } from "./OpponentRow.js";
import { RailHeader } from "./RailHeader.js";
import { useOpponentSheet } from "./useOpponentSheet.js";
import { YourSeat } from "./YourSeat.js";

/** docs/OPPONENT_ROW_V2.md's own two sample points - 420px-wide rail -> k=1, 372px -> k=.84 -
 *  linearly extended past them rather than hard-switched at a breakpoint, then clamped to a
 *  sane range, so a rail width between (or beyond) those two samples still scales sensibly. */
function rowScale(railWidth: number): number {
  if (railWidth <= 0) return 1;
  const k = 0.84 + (railWidth - 372) * ((1 - 0.84) / (420 - 372));
  return Math.min(1.08, Math.max(0.72, k));
}

/**
 * The rail: your own header, every opponent as one compact row (`OpponentRow`,
 * docs/OPPONENT_ROW_V2.md - supersedes the old multi-line `OpponentSeat`/`PLAYER_PANEL_A` card),
 * your own seat, and the action panel.
 *
 * The opponent row's details-sheet state (which seat, if any, is open; hover-peek timers; the
 * rail's own measured `k` scale) lives in `useOpponentSheet`, shared with `TabletBoard`'s own
 * 2-column opponents grid rather than duplicated.
 *
 * The action panel itself is built by `Board.tsx`, not here (`actionPanel`, a plain node) -
 * below 1600px wide, on your own turn, specs/03 moves that same panel into a dock inside the
 * baize instead of the rail, which only `Board.tsx` is positioned to decide (it already computes
 * the viewport breakpoint and whose turn it is for other reasons). Passing `null` is how it
 * tells this component "the dock has it this time."
 */
export function PlayerRail({
  view,
  theme,
  names,
  me,
  roomCode,
  unreadChat,
  onLeave,
  onOpenChat,
  onOpenMenu,
  buyableReservedIds,
  pay,
  selectedReservedId,
  onSelectReserved,
  localSelectionActive,
  actionPanel,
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
  readonly buyableReservedIds: ReadonlySet<string>;
  /** Payment preview for the selected card, shown on your seat's ledger. */
  readonly pay: SeatPay | null;
  readonly selectedReservedId: string | null;
  readonly onSelectReserved: (cardId: string) => void;
  /** True while the local player has a card/deck mid-selection on the board - one of
   *  `DetailsSheet`'s two auto-close triggers (the other is the open seat's turn ending). */
  readonly localSelectionActive: boolean;
  readonly actionPanel: ReactNode;
}) {
  const [railRef, railWidth] = useElementWidth();
  const k = rowScale(railWidth);
  const sheet = useOpponentSheet(view, localSelectionActive);
  // `view.active` stays pointed at whoever's turn ended the game (rules.ts's `endTurn` never
  // clears it) - without this, that seat's row keeps reading as "their turn right now" (glow,
  // "choosing" badge) forever after the game is actually over.
  const gameOver = view.phase === "finished";
  const isMyTurn = view.active === view.seat && !gameOver;

  return (
    <aside ref={railRef} className="board-rail flex min-h-0 flex-col gap-2">
      <RailHeader
        roomCode={roomCode}
        view={view}
        names={names}
        unreadChat={unreadChat}
        onLeave={onLeave}
        onOpenChat={onOpenChat}
        onOpenMenu={onOpenMenu}
      />

      {/* Opponents only, and never the thing that gives: a user found that when the action
          panel below grows (a buy confirm's payment breakdown), the old `grow shrink` here
          let this list absorb the squeeze and scroll, while `YourSeat`'s `shrink-0` protected
          it from giving up anything - backwards, since the opponents are what you need to see
          to plan around, and your own hand is something you already know. `shrink-0` (no grow
          either - see `YourSeat`'s wrapper below for where the slack now goes) pins this list to
          exactly its natural row-sum height at the rail's current `k` scale, so it never scrolls
          from being squeezed, only from genuinely not fitting at this width's `k` at all (e.g. 3
          opponents in a very short window) - the same case this always had. */}
      <div className="flex shrink-0 flex-col gap-1.5">
        {view.players
          .filter((p) => p.seat !== view.seat)
          .map((p) => {
            const isActive = p.seat === view.active && !gameOver;
            const isOpen = sheet.open !== null && sheet.open.seat === p.seat;
            return (
              // Keyed on whether this seat is the active one, so the CSS pulse restarts
              // on each handoff instead of staying stuck in its finished state.
              <div key={`${p.seat}:${isActive}`} ref={sheet.registerRow(p.seat)} className={isActive ? "turn-pop" : undefined} {...sheet.hoverHandlers(p.seat)}>
                <OpponentRow
                  player={p}
                  name={names[p.seat] ?? `Seat ${p.seat}`}
                  theme={theme}
                  k={k}
                  isActive={isActive}
                  isOpen={isOpen}
                  onToggle={sheet.onRowClick(p.seat)}
                />
              </div>
            );
          })}
      </div>

      {me !== undefined && (
        <div
          key={`you:${isMyTurn}`}
          className={`flex min-h-0 grow shrink flex-col ${isMyTurn ? "turn-pop" : ""}`}
        >
          <YourSeat
            player={me}
            name={names[view.seat] ?? `Seat ${view.seat}`}
            theme={theme}
            k={k}
            log={view.log}
            pay={pay}
            isActive={isMyTurn}
            targetPoints={view.config.targetPoints}
            maxTokens={view.config.maxTokens}
            maxReserved={view.config.maxReserved}
            buyableReservedIds={buyableReservedIds}
            selectedReservedId={selectedReservedId}
            onSelectReserved={onSelectReserved}
          />
        </div>
      )}

      {/* `shrink-0`: a user found the buy-confirm body (payment breakdown, gold toggles) getting
          squeezed by the old flex-shrink split with the opponents list above, which - combined
          with `.action-card`'s own `overflow-hidden` - clipped its footer "OR: take 3 different
          gems..." line almost out of view instead of scrolling it. Never shrinking this fixes
          that the same way protecting the opponents list does: the slack comes from `YourSeat`
          now instead (see its wrapper above). */}
      <div className="shrink-0">{actionPanel}</div>

      {sheet.open !== null && sheet.openPlayer !== undefined && sheet.anchorRect !== null && (
        <DetailsSheet
          player={sheet.openPlayer}
          name={names[sheet.open.seat] ?? `Seat ${sheet.open.seat}`}
          theme={theme}
          k={k}
          log={view.log}
          anchor={sheet.anchorRect}
          excludeNode={sheet.openNode}
          focusCloseOnMount={sheet.open.focusClose}
          onClose={sheet.close}
          {...sheet.sheetHoverHandlers}
        />
      )}
    </aside>
  );
}
