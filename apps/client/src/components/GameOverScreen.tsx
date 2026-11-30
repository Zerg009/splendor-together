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
        className="w-full max-w-sm rounded-xl bg-white p-6 text-center shadow-2xl"
      >
        <h2 className="mb-1 text-2xl font-bold text-stone-800">
          {winners.length > 1 ? "It's a tie!" : youWon ? "You win!" : `${winnerNames[0]} wins!`}
        </h2>
        <p className="mb-5 text-sm text-stone-600">
          {winnerNames.join(" & ")} reached {view.config.targetPoints}+ prestige
          {winners.length > 1 ? " and tied on development cards too" : ""}.
        </p>
        <div className="mb-5 flex flex-col gap-1.5 text-left">
          {ranked.map((p) => (
            <div
              key={p.seat}
              className={`flex items-center justify-between rounded px-3 py-1.5 text-sm ${
                winners.includes(p.seat) ? "bg-amber-100 font-semibold" : "bg-stone-50"
              }`}
            >
              <span>
                {names[p.seat] ?? `Seat ${p.seat}`}
                {p.seat === view.seat ? " (you)" : ""}
              </span>
              <span>
                {p.points} pt · {p.purchased.length} cards
              </span>
            </div>
          ))}
        </div>
        <button onClick={onNewGame} className="w-full rounded bg-emerald-700 py-2 font-semibold text-white">
          Start a new game
        </button>
      </motion.div>
    </motion.div>
  );
}
