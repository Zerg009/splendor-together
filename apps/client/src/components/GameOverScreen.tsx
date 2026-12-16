import type { PlayerView } from "@splendor/protocol";
import { seatColour } from "../lib/seatColour.js";
import { DialogShell } from "./DialogShell.js";
import { SeatAvatar } from "./rail/SeatPieces.js";

/**
 * specs/10: gilt top rule, a laurel mark (the sheet's own is "a rough stand-in" - a shield
 * reads close enough without a real laurel asset), standings table, a tiebreak note when the
 * engine's own tiebreaker (fewer cards bought) is what actually decided it.
 *
 * Only one of the spec's two footer buttons is real: this app has no "rematch in the same room"
 * action distinct from leaving it - `onNewGame` (`store.startOver()`) clears the session and
 * returns to the landing screen, which is "back to lobby," not an in-place "play again." Rather
 * than add a second button that does the identical thing under a more exciting label, the one
 * real button is labelled for what it actually does. "Review the log" is real and new - it opens
 * the existing log drawer rather than inventing a second one.
 */
export function GameOverScreen({
  view,
  names,
  onNewGame,
  onOpenLog,
  onClose,
}: {
  readonly view: PlayerView;
  readonly names: readonly string[];
  readonly onNewGame: () => void;
  readonly onOpenLog: () => void;
  /** Dismisses the dialog so the finished board can be inspected underneath - the game itself
   *  stays over (there's no action left to take), this just gets the sheet out of the way. */
  readonly onClose: () => void;
}) {
  const winners = view.winners;
  const winnerNames = winners.map((seat) => names[seat] ?? `Seat ${seat}`);
  const youWon = winners.includes(view.seat);

  const ranked = [...view.players].sort((a, b) => b.points - a.points || a.purchased.length - b.purchased.length);

  // The engine's own tiebreaker (decideWinners, rules.ts): equal prestige is broken by fewer
  // cards bought. Worth a note specifically when that's what happened - a player who matched the
  // winner's prestige but lost anyway needs to know why, not just that they didn't win.
  const topScore = ranked[0]?.points ?? 0;
  const tiedOnPoints = ranked.filter((p) => p.points === topScore);
  const tiebreakNote =
    tiedOnPoints.length > 1 && winners.length < tiedOnPoints.length
      ? `Tied on ${topScore} prestige. Fewer cards bought wins.`
      : null;

  return (
    <DialogShell labelId="game-over-title" tone="gilt-rule" maxWidthClassName="max-w-md" onClose={onClose}>
      <div className="text-center">
        <div aria-hidden="true" className="mb-2 text-3xl text-[var(--gilt-hi)]">
          ⛨
        </div>
        <h2 id="game-over-title" className="ch-heading mb-1 text-3xl text-[var(--ink)]">
          {winners.length > 1 ? "It's a tie!" : youWon ? "You win!" : `${winnerNames[0]} wins`}
        </h2>
        <p className="mb-1 text-sm text-[var(--ink)]/70">
          {winnerNames.join(" & ")} reached {view.config.targetPoints}+ prestige in round {view.round + 1}.
        </p>
        {tiebreakNote !== null && <p className="mb-4 text-xs italic text-[var(--ink)]/60">{tiebreakNote}</p>}
      </div>

      <div className={`flex flex-col gap-1 text-left ${tiebreakNote === null ? "mt-4" : ""} mb-5`}>
        <div className="ch-label flex justify-between px-3 text-[10px] text-[var(--ink)]/55">
          <span>Player</span>
          <span className="flex gap-4">
            <span className="w-14 text-right">Prestige</span>
            <span className="w-12 text-right">Cards</span>
            <span className="w-12 text-right">Nobles</span>
          </span>
        </div>
        {ranked.map((p, i) => (
          <div
            key={p.seat}
            className={`flex items-center justify-between rounded-lg px-3 py-1.5 text-sm ${
              winners.includes(p.seat) ? "border-2 border-[var(--gilt-hi)] bg-[var(--gilt-hi)]/20 font-semibold" : "border-2 border-transparent"
            }`}
          >
            <span className="flex items-center gap-2">
              <span className="ch-numeral w-4 text-[var(--ink)]/50">{i + 1}</span>
              <SeatAvatar name={names[p.seat] ?? `Seat ${p.seat}`} colour={seatColour(p.seat)} />
              {names[p.seat] ?? `Seat ${p.seat}`}
              {p.seat === view.seat ? " (you)" : ""}
            </span>
            <span className="flex gap-4">
              <span className="ch-numeral w-14 text-right text-base">{p.points}</span>
              <span className="w-12 text-right text-[var(--ink)]/70">{p.purchased.length}</span>
              <span className="w-12 text-right text-[var(--ink)]/70">{p.nobles.length}</span>
            </span>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2">
        <button
          onClick={onNewGame}
          className="min-h-11 w-full rounded px-4 py-2 font-bold text-[var(--ink)] hover:brightness-105"
          style={{ background: "var(--gilt)" }}
        >
          Back to lobby
        </button>
        <button
          onClick={onOpenLog}
          className="min-h-11 w-full rounded border border-[var(--cream-2)] bg-[var(--cream)] px-4 py-2 font-semibold text-[var(--ink)] hover:brightness-95"
        >
          Review the log
        </button>
      </div>
    </DialogShell>
  );
}
