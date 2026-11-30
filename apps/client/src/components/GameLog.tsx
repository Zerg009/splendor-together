import { type GemColor, cardById, nobleById } from "@splendor/engine";
import type { RedactedLogEntry } from "@splendor/protocol";
import { motion } from "motion/react";

const GEM_LABEL: Record<GemColor, string> = {
  diamond: "diamond",
  sapphire: "sapphire",
  emerald: "emerald",
  ruby: "ruby",
  onyx: "onyx",
};

function describeTokens(tokens: Partial<Record<string, number>>): string {
  const parts: string[] = [];
  for (const [colour, count] of Object.entries(tokens)) {
    if (count === undefined || count <= 0) continue;
    parts.push(`${count} ${colour}${count > 1 ? "s" : ""}`);
  }
  return parts.join(", ");
}

function describe(entry: RedactedLogEntry, names: readonly string[]): string | null {
  const name = (seat: number): string => names[seat] ?? `Seat ${seat}`;

  switch (entry.type) {
    case "setup":
      return null; // not interesting to a player watching the log scroll by
    case "takeTokens":
      return `${name(entry.seat)} took ${describeTokens(entry.tokens)}`;
    case "discard":
      return `${name(entry.seat)} discarded ${describeTokens(entry.tokens)}`;
    case "reserve": {
      const blind = entry.blind ? " blind" : "";
      const gold = entry.gold ? " and took a gold" : "";
      if ("cardId" in entry) {
        const card = cardById(entry.cardId);
        return `${name(entry.seat)} reserved a tier ${card.tier} card (${GEM_LABEL[card.bonus]})${blind}${gold}`;
      }
      return `${name(entry.seat)} reserved a tier ${entry.tier} card${blind}${gold}`;
    }
    case "purchase": {
      const card = cardById(entry.cardId);
      const points = card.points > 0 ? ` (+${card.points} pt)` : "";
      return `${name(entry.seat)} bought a tier ${card.tier} card${points}`;
    }
    case "noble":
      return `A noble (${nobleById(entry.nobleId).name}) visited ${name(entry.seat)} (+3 pt)`;
    case "finalRound":
      return `${name(entry.triggeredBy)} reached 15 points — final round!`;
    case "gameOver": {
      if (entry.winners.length > 1) return `Game over — tied: ${entry.winners.map(name).join(" & ")}`;
      const winner = entry.winners[0];
      return winner === undefined ? "Game over" : `Game over — ${name(winner)} wins!`;
    }
  }
}

export function GameLog({
  log,
  names,
  className = "h-48",
}: {
  readonly log: readonly RedactedLogEntry[];
  readonly names: readonly string[];
  readonly className?: string;
}) {
  const lines = log.map((entry, i) => ({ key: i, text: describe(entry, names) })).filter((l) => l.text !== null);
  const recent = lines.slice(-30);

  return (
    <div className={`flex flex-col rounded-lg border border-white/10 bg-black/20 ${className}`}>
      <div className="border-b border-white/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-white/70">
        Game log
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-2 text-xs text-white/90">
        {recent.length === 0 && <p className="text-white/40">Nothing has happened yet.</p>}
        {recent.map((line) => (
          <motion.p
            key={line.key}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="mb-0.5 leading-snug"
          >
            {line.text}
          </motion.p>
        ))}
      </div>
    </div>
  );
}

