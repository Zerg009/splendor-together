import type { RedactedLogEntry } from "@splendor/protocol";
import { motion } from "motion/react";
import { describeEntry } from "../lib/logPhrases.js";

export function GameLog({
  log,
  names,
  className = "h-48",
}: {
  readonly log: readonly RedactedLogEntry[];
  readonly names: readonly string[];
  readonly className?: string;
}) {
  const lines = log.map((entry, i) => ({ key: i, text: describeEntry(entry, names) })).filter((l) => l.text !== null);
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

