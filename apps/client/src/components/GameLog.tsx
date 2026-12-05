import type { ThemePack } from "@splendor/art";
import type { RedactedLogEntry } from "@splendor/protocol";
import { motion } from "motion/react";
import { gemsForAction } from "../lib/lastTurn.js";
import { describeAction, describeEntry } from "../lib/logPhrases.js";
import { seatColour } from "../lib/seatColour.js";
import { GemIcon } from "./GemIcon.js";
import { SeatAvatar } from "./rail/SeatPieces.js";

/** The subset of log entries that name the seat whose turn produced them - same narrowing
 *  `lastTurn.ts` uses, needed again here to pick an avatar and gem icons per row. */
type SeatEntry = Extract<RedactedLogEntry, { readonly seat: number }>;
function hasSeat(entry: RedactedLogEntry): entry is SeatEntry {
  return "seat" in entry;
}

/**
 * specs/10: "rows = wax-seal initial + sentence + small gem icons + relative time; noble visits
 * are gilt-highlighted rows." Built here, not implemented: the *relative time* and the *per-round
 * dividers* the spec also wants - `LogEntry` (engine/types.ts) carries neither a timestamp nor a
 * round number on any variant, so there is nothing to compute either from without inventing data
 * the server never sends. Everything else is real: the avatar reuses `SeatAvatar` (the same one
 * the rail's opponent panels use, keyed on the same seat colour), the gem icons reuse
 * `gemsForAction` (already built for the rail's own "last turn" line), and noble rows get the
 * gilt tint.
 */
export function GameLog({
  theme,
  log,
  names,
  className = "h-48",
}: {
  readonly theme: ThemePack;
  readonly log: readonly RedactedLogEntry[];
  readonly names: readonly string[];
  readonly className?: string;
}) {
  const rows = log
    .map((entry, i) => {
      const seated = hasSeat(entry);
      const text = seated ? (describeAction(entry) ?? describeEntry(entry, names)) : describeEntry(entry, names);
      if (text === null) return null;
      return {
        key: i,
        seat: seated ? entry.seat : null,
        name: seated ? (names[entry.seat] ?? `Seat ${entry.seat}`) : null,
        text,
        gems: seated ? gemsForAction(entry) : [],
        noble: entry.type === "noble",
      };
    })
    .filter((r) => r !== null);
  const recent = rows.slice(-30);

  return (
    <div className={`parchment-surface flex flex-col rounded-lg ${className}`}>
      <div className="ch-label border-b border-[var(--ink)]/15 px-3 py-1.5 text-[10px] text-[var(--ink)]/60">
        Log
      </div>
      <div className="flex-1 overflow-y-auto px-2 py-2">
        {recent.length === 0 && <p className="px-1 text-xs text-[var(--ink)]/50">Nothing has happened yet.</p>}
        {recent.map((row) => (
          <motion.div
            key={row.key}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className={`mb-1 flex items-center gap-1.5 rounded px-1.5 py-1 text-xs leading-snug ${
              row.noble ? "bg-[var(--gilt-hi)]/25" : ""
            }`}
          >
            {row.seat !== null ? (
              <SeatAvatar name={row.name ?? ""} colour={seatColour(row.seat)} />
            ) : (
              <span aria-hidden="true" className="h-6 w-6 shrink-0" />
            )}
            <span className="min-w-0 flex-1 text-[var(--ink)]">
              {row.name !== null && <span className="font-semibold">{row.name} </span>}
              {row.text}
            </span>
            {row.gems.length > 0 && (
              <span className="flex shrink-0 items-center gap-0.5">
                {row.gems.map((c, i) => (
                  <GemIcon key={`${c}-${i}`} theme={theme} color={c} size={10} />
                ))}
              </span>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
}
