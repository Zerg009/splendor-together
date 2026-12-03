/**
 * The rail's own header - lifted verbatim out of `Board.tsx`, where it used to span the whole
 * screen above the board. The design puts it inside the rail instead, so it moves with the
 * panel rather than sitting as a second, separately-styled bar above everything.
 */
export function RailHeader({
  roomCode,
  round,
  finalRound,
  unreadChat,
  onLeave,
  onOpenChat,
  onOpenMenu,
}: {
  readonly roomCode: string | null;
  readonly round: number;
  readonly finalRound: boolean;
  readonly unreadChat: number;
  readonly onLeave: () => void;
  readonly onOpenChat: () => void;
  readonly onOpenMenu: () => void;
}) {
  return (
    <header className="flex shrink-0 items-center gap-2">
      <button
        onClick={onLeave}
        className="shrink-0 rounded px-2 py-1 text-xs font-semibold text-white/60 hover:bg-white/10 hover:text-white"
      >
        &larr; Leave
      </button>
      {roomCode !== null && (
        <span className="ch-label shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-white/70">
          Room {roomCode}
        </span>
      )}
      <span className="shrink-0 text-xs text-white/60">
        Round {round}
        {finalRound ? " · final round" : ""}
      </span>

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
