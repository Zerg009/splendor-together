import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, type GemColor, type TokenCount } from "@splendor/engine";
import { AnimatePresence, motion } from "motion/react";
import { GemIcon } from "./GemIcon.js";

/**
 * The gem supply. Piles you can't take from are dimmed, piles in your current selection are
 * ringed - the selection itself is spelled out in the action bar rather than left implicit.
 */
export function TokenBank({
  theme,
  bank,
  draft,
  canClick,
  onClick,
}: {
  readonly theme: ThemePack;
  readonly bank: TokenCount;
  readonly draft: readonly GemColor[];
  readonly canClick: (colour: GemColor) => boolean;
  readonly onClick: (colour: GemColor) => void;
}) {
  return (
    <div className="flex shrink-0 items-center justify-center gap-2 rounded-lg bg-black/20 p-2">
      {GEM_COLORS.map((c) => {
        const picked = draft.filter((d) => d === c).length;
        const clickable = canClick(c);
        return (
          <button
            key={c}
            type="button"
            onClick={() => onClick(c)}
            disabled={!clickable && picked === 0}
            aria-label={`${c}: ${bank[c]} available`}
            className={`relative flex h-12 w-12 flex-col items-center justify-center gap-0.5 rounded-full border-2 bg-white/90 transition
              ${picked > 0 ? "border-amber-400 ring-2 ring-amber-300" : "border-transparent"}
              ${clickable ? "hover:scale-105" : ""}
              disabled:opacity-35`}
          >
            <GemIcon theme={theme} color={c} size={20} />
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={bank[c]}
                initial={{ scale: 1.4, opacity: 0.4 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.2 }}
                className="text-[11px] font-bold text-stone-700"
              >
                {bank[c]}
              </motion.span>
            </AnimatePresence>
            {picked > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-[10px] font-bold text-white">
                {picked}
              </span>
            )}
          </button>
        );
      })}

      {/* Gold is never taken directly - it only arrives with a reserve. */}
      <div
        className="flex h-12 w-12 flex-col items-center justify-center gap-0.5 rounded-full border-2 border-transparent bg-white/50"
        title="Gold (joker) - taken only by reserving a card"
      >
        <GemIcon theme={theme} color="gold" size={20} />
        <span className="text-[11px] font-bold text-stone-700">{bank.gold}</span>
      </div>
    </div>
  );
}
