import { type GemColor, cardById, nobleById } from "@splendor/engine";
import type { RedactedLogEntry } from "@splendor/protocol";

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

/** The full, name-prefixed sentence the side drawer's game log shows for one entry. */
export function describeEntry(entry: RedactedLogEntry, names: readonly string[]): string | null {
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

/**
 * The same phrasing with no subject - "bought a Tier II card" rather than "Alice bought a Tier
 * II card" - for a seat's own panel in the rail, where the name is already shown right above it.
 * Only entries that are themselves a turn's headline action have a subjectless form; `setup`,
 * `finalRound` and `gameOver` describe the game, not a seat's turn, so they return null here even
 * though `describeEntry` has something to say about them.
 */
export function describeAction(entry: RedactedLogEntry): string | null {
  switch (entry.type) {
    case "takeTokens":
      return `took ${describeTokens(entry.tokens)}`;
    case "discard":
      return `discarded ${describeTokens(entry.tokens)}`;
    case "reserve": {
      const blind = entry.blind ? " blind" : "";
      const gold = entry.gold ? " and took a gold" : "";
      const tier = "cardId" in entry ? cardById(entry.cardId).tier : entry.tier;
      return `reserved a Tier ${tier} card${blind}${gold}`;
    }
    case "purchase": {
      const card = cardById(entry.cardId);
      const points = card.points > 0 ? ` (+${card.points} pt)` : "";
      return `bought a Tier ${card.tier} card${points}`;
    }
    case "noble":
      return `welcomed a noble (+3 pt)`;
    case "setup":
    case "finalRound":
    case "gameOver":
      return null;
  }
}
