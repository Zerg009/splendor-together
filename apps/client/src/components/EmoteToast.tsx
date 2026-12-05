import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import type { EmoteEvent } from "../lib/store.js";

const DISPLAY_MS = 2200;

/** A brief floating reaction bubble. Emotes were already sent and tracked in state, but
 *  nothing ever rendered them - this is the only place that happens, so it's used from both
 *  the lobby and the board rather than duplicated in each. */
export function EmoteToast({ emote, names }: { readonly emote: EmoteEvent | null; readonly names: readonly string[] }) {
  const [visible, setVisible] = useState<EmoteEvent | null>(null);

  useEffect(() => {
    if (emote === null) return;
    setVisible(emote);
    const timer = setTimeout(() => {
      setVisible((current) => (current === emote ? null : current));
    }, DISPLAY_MS);
    return () => clearTimeout(timer);
  }, [emote]);

  return (
    <div className="pointer-events-none fixed left-1/2 top-4 z-50 -translate-x-1/2">
      <AnimatePresence>
        {visible !== null && (
          <motion.div
            key={visible.at}
            initial={{ opacity: 0, y: -12, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.9 }}
            transition={{ duration: 0.2 }}
            className="flex items-center gap-2 rounded-full border border-dashed border-[var(--gilt-hi)]/70 bg-black/80 px-4 py-2 text-white shadow-lg"
          >
            <span className="text-xs font-semibold text-white/80">{names[visible.seat] ?? `Seat ${visible.seat}`}</span>
            <span className="ch-label text-xs text-[var(--gilt-hi)]">{visible.emote}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
