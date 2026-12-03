import { type GemColor, cardById } from "@splendor/engine";
import type { RedactedLogEntry } from "@splendor/protocol";

/** The subset of log entries that name the seat whose turn produced them. */
type SeatEntry = Extract<RedactedLogEntry, { readonly seat: number }>;

function hasSeat(entry: RedactedLogEntry): entry is SeatEntry {
  return "seat" in entry;
}

/** Highest wins when a turn produced more than one entry - a purchase is the headline even
 *  when the noble it triggered comes after it in the log. */
const PRIORITY: Record<SeatEntry["type"], number> = {
  purchase: 3,
  reserve: 2,
  takeTokens: 1,
  discard: 1,
  noble: 0,
};

/**
 * The headline entry for `seat`'s most recent turn, for a one-line "Last turn: ..." summary.
 *
 * A single turn can produce more than one log entry (take-tokens then a forced discard,
 * a purchase then the noble it qualifies for), so this doesn't just take the log's last entry
 * for the seat - it finds that seat's most recent contiguous run of entries (walking back past
 * whatever other seats have done since) and picks the one that actually explains the turn.
 */
export function lastActionFor(log: readonly RedactedLogEntry[], seat: number): SeatEntry | null {
  let i = log.length - 1;

  // Skip back past anything that isn't this seat's, to find where their last turn ended.
  while (i >= 0) {
    const entry = log[i];
    if (entry !== undefined && hasSeat(entry) && entry.seat === seat) break;
    i -= 1;
  }
  if (i < 0) return null;

  // Collect the contiguous run of this seat's entries going backward from there.
  const run: SeatEntry[] = [];
  while (i >= 0) {
    const entry = log[i];
    if (entry === undefined || !hasSeat(entry) || entry.seat !== seat) break;
    run.push(entry);
    i -= 1;
  }

  return run.reduce((best, e) => (PRIORITY[e.type] > PRIORITY[best.type] ? e : best));
}

/** Gem colours worth showing as small icons next to a last-turn summary - never gold, since the
 *  icon row is about *which* stone, not the universal joker, and the count is already in the
 *  text. */
export function gemsForAction(entry: SeatEntry): readonly GemColor[] {
  switch (entry.type) {
    case "takeTokens":
    case "discard":
      return Object.entries(entry.tokens)
        .filter(([c, n]) => c !== "gold" && (n ?? 0) > 0)
        .map(([c]) => c as GemColor);
    case "purchase":
      return [cardById(entry.cardId).bonus];
    case "reserve":
      return "cardId" in entry ? [cardById(entry.cardId).bonus] : [];
    case "noble":
      return [];
  }
}
