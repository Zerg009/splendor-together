import type { PlayerView } from "@splendor/protocol";

/**
 * The rail's own header - lifted verbatim out of `Board.tsx`, where it used to span the whole
 * screen above the board. The design puts it inside the rail instead, so it moves with the
 * panel rather than sitting as a second, separately-styled bar above everything.
 */
export function RailHeader({
  roomCode,
  view,
  names,
  unreadChat,
  onLeave,
  onOpenChat,
  onOpenMenu,
}: {
  readonly roomCode: string | null;
  readonly view: PlayerView;
  readonly names: readonly string[];
  readonly unreadChat: number;
  readonly onLeave: () => void;
  readonly onOpenChat: () => void;
  readonly onOpenMenu: () => void;
}) {
  // `config.playerCount - 1` is the fixed last seat every round already ends on (rules.ts's own
  // `endTurn` only ever checks `state.active === lastSeat`), so this needs no new data from the
  // server - it's been on the wire the whole time, just never surfaced.
  const lastSeat = view.config.playerCount - 1;
  const endsAfterName = names[lastSeat] ?? `Seat ${lastSeat}`;

  return (
    <header className="flex shrink-0 items-center gap-2">
      <button
        onClick={onLeave}
        className="shrink-0 rounded px-2 py-1 text-xs font-semibold text-white/60 hover:bg-white/10 hover:text-white"
      >
        &larr; Leave
      </button>
      {roomCode !== null && (
        <span className="ch-label min-w-0 truncate rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-white/70">
          Room {roomCode}
        </span>
      )}
      {view.finalRound ? (
        <span
          className="ch-label min-w-0 truncate rounded bg-[var(--gilt-hi)]/25 px-1.5 py-0.5 text-[10px] text-[var(--gilt-hi)]"
          title={`Round ${view.round + 1} · final round — ends after ${endsAfterName}'s turn`}
        >
          Round {view.round + 1} · final round — ends after {endsAfterName}'s turn
        </span>
      ) : (
        <span className="shrink-0 text-xs text-white/60">Round {view.round + 1}</span>
      )}

      <div className="min-w-0 flex-1" />

      <button
        onClick={onOpenChat}
        aria-label="Open chat"
        className="relative shrink-0 rounded px-2 py-1 text-lg leading-none text-white/60 hover:bg-white/10 hover:text-white"
      >
        &#128172;
        {unreadChat > 0 && (
          <span className="ch-numeral absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--gilt)] px-1 text-[10px] text-[var(--ink)]">
            {unreadChat}
          </span>
        )}
      </button>

      <button
        onClick={onOpenMenu}
        aria-label="Open game log and chat"
        className="shrink-0 rounded px-2 py-1 text-lg leading-none text-white/60 hover:bg-white/10 hover:text-white"
      >
        &#9776;
      </button>
    </header>
  );
}
