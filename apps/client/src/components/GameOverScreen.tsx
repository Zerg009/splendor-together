import type { PlayerView } from "@splendor/protocol";
import { motion } from "motion/react";

export function GameOverScreen({
  view,
  names,
  onNewGame,
}: {
  readonly view: PlayerView;
  readonly names: readonly string[];
  readonly onNewGame: () => void;
}) {
  const winners = view.winners;
  const winnerNames = winners.map((seat) => names[seat] ?? `Seat ${seat}`);
  const youWon = winners.includes(view.seat);

  const ranked = [...view.players].sort((a, b) => b.points - a.points || a.purchased.length - b.purchased.length);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
        className="ch-body w-full max-w-md rounded-xl border-2 border-[var(--cream-2)] bg-[var(--parchment)] p-6 text-center shadow-2xl"
      >
        <div aria-hidden="true" className="mb-2 text-3xl text-[var(--gilt)]">
          ⛨
        </div>
        <h2 className="ch-heading mb-1 text-3xl text-[var(--ink)]">
          {winners.length > 1 ? "It's a tie!" : youWon ? "You win!" : `${winnerNames[0]} wins`}
        </h2>
        <p className="mb-5 text-sm text-[var(--ink)]/70">
          {winnerNames.join(" & ")} reached {view.config.targetPoints}+ prestige
          {winners.length > 1 ? " and tied on development cards too" : ""}.
        </p>

        <div className="mb-5 flex flex-col gap-1 text-left">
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
              className={`flex flex-col gap-0.5 rounded-lg px-3 py-1.5 text-sm ${
                winners.includes(p.seat)
                  ? "border-2 border-[var(--gilt)] bg-[var(--gilt)]/20 font-semibold"
                  : "border-2 border-transparent"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="ch-numeral w-4 text-[var(--ink)]/50">{i + 1}</span>
                  {names[p.seat] ?? `Seat ${p.seat}`}
                  {p.seat === view.seat ? " (you)" : ""}
                </span>
                <span className="flex gap-4">
                  <span className="ch-numeral w-14 text-right text-base">{p.points}</span>
                  <span className="w-12 text-right text-[var(--ink)]/70">{p.purchased.length}</span>
                  <span className="w-12 text-right text-[var(--ink)]/70">{p.nobles.length}</span>
                </span>
              </div>
            </div>
          ))}
        </div>

        <button
          onClick={onNewGame}
          className="w-full rounded px-4 py-2 font-bold text-[var(--ink)] hover:brightness-105"
          style={{ background: "var(--gilt)" }}
        >
          Play again
        </button>
      </motion.div>
    </motion.div>
  );
}
