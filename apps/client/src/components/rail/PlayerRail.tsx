import type { ThemePack } from "@splendor/art";
import type { ReactNode } from "react";
import type { PlayerView, RedactedPlayer } from "@splendor/protocol";
import { OpponentSeat } from "./OpponentSeat.js";
import { RailHeader } from "./RailHeader.js";
import { YourSeat } from "./YourSeat.js";

/**
 * The rail: your own header, every opponent, your own seat, and the action panel - everything
 * that used to be assembled directly in `Board.tsx`'s JSX, pulled out so that file doesn't also
 * have to carry the rail's own growing internal structure.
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
  selectedReservedId,
  onSelectReserved,
  actionPanel,
  narrowRail,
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
  readonly selectedReservedId: string | null;
  readonly onSelectReserved: (cardId: string) => void;
  readonly actionPanel: ReactNode;
  /** Below 1600px wide (`Board.tsx`'s own breakpoint) - PLAYER_PANEL_A.md's sizes table: full
   *  size everywhere except "rail with 2+ opponents at 1366x768," which this and the opponent
   *  count below are what that condition actually means in code. */
  readonly narrowRail: boolean;
}) {
  const opponentCount = view.players.length - 1;
  // PLAYER_PANEL_A.md's own sizes table names k=1 (full) for "2-player rail," but a measured
  // full-size opponent panel (300px) didn't actually fit the rail's own measured budget for one
  // opponent (260px) at a 1366x768-ish window - the brief's own "about 285" full-size height
  // target already doesn't clear that budget either, so this isn't a one-off implementation
  // slip to chase, it's the real height cost of stacking header+ledger+tray+footer vertically.
  // A user chose "shrink the tile/chip size a little" over tightening padding or dropping the
  // footer line - .88 is empirically what closes that gap at this width, not a number the brief
  // names (its own table only has 1 and .72); recheck this if the rail's own chrome
  // (RailHeader/YourSeat/the action panel) ever changes height.
  const k = narrowRail ? (opponentCount >= 2 ? 0.72 : 0.88) : 1;

  return (
    <aside className="board-rail flex min-h-0 flex-col gap-2">
      <RailHeader
        roomCode={roomCode}
        round={view.round + 1}
        finalRound={view.finalRound}
        unreadChat={unreadChat}
        onLeave={onLeave}
        onOpenChat={onOpenChat}
        onOpenMenu={onOpenMenu}
      />

      {/* Opponents only, and only this part scrolls. Your own seat sits outside this
          scrolling ancestor on purpose: its reserved-card preview pops out to the left
          via `position: absolute`, and a scrolling ancestor forces that overflow to clip
          even on the axis that was never set to scroll - the exact bug a comment in the
          previous layout already names once. There is also always exactly one of you, so
          nothing about "you" ever needed to be part of a scrollable list. */}
      {/*
        `flex-initial` (grow:0, shrink:1), not `flex-1`: this list should take exactly the
        height its own cards need, not claim the rail's whole remaining space and leave your
        own seat squeezed to its minimum with a blank gap below the last opponent. It still
        shrinks (and scrolls) rather than overflowing the rail when there genuinely isn't room.
      */}
      <div className="flex min-h-0 flex-initial flex-col gap-2 overflow-y-auto">
        {view.players
          .filter((p) => p.seat !== view.seat)
          .map((p) => (
            // Keyed on whether this seat is the active one, so the CSS pulse restarts
            // on each handoff instead of staying stuck in its finished state.
            <div key={`${p.seat}:${p.seat === view.active}`} className={p.seat === view.active ? "turn-pop" : undefined}>
              <OpponentSeat
                player={p}
                name={names[p.seat] ?? `Seat ${p.seat}`}
                theme={theme}
                isActive={p.seat === view.active}
                log={view.log}
                k={k}
              />
            </div>
          ))}
      </div>

      {me !== undefined && (
        <div
          key={`you:${view.active === view.seat}`}
          className={`grow shrink-0 ${view.active === view.seat ? "turn-pop" : ""}`}
        >
          <YourSeat
            player={me}
            name={names[view.seat] ?? `Seat ${view.seat}`}
            theme={theme}
            isActive={view.active === view.seat}
            targetPoints={view.config.targetPoints}
            maxTokens={view.config.maxTokens}
            maxReserved={view.config.maxReserved}
            buyableReservedIds={buyableReservedIds}
            selectedReservedId={selectedReservedId}
            onSelectReserved={onSelectReserved}
          />
        </div>
      )}

      {actionPanel}
    </aside>
  );
}
