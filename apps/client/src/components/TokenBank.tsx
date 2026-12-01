import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, type GemColor, type TokenColor, type TokenCount } from "@splendor/engine";
import { AnimatePresence, motion } from "motion/react";
import { useAnchor } from "../lib/anchors.js";
import { anchors } from "../lib/flight.js";
import { GemImage } from "./GemIcon.js";

/**
 * One pile. Its own component so it can claim a flight anchor - tokens taken and tokens
 * returned animate between this pile and a player panel, and a hook cannot live in a `map`.
 */
function TokenPile({
  theme,
  colour,
  count,
  picked,
  clickable,
  onClick,
}: {
  readonly theme: ThemePack;
  readonly colour: GemColor;
  readonly count: number;
  readonly picked: number;
  readonly clickable: boolean;
  readonly onClick: () => void;
}) {
  const anchorRef = useAnchor(anchors.bank(colour));
  return (
    <button
      ref={anchorRef}
      type="button"
      onClick={onClick}
      disabled={!clickable && picked === 0}
      aria-label={`${colour}: ${count} available`}
      className={`relative flex h-12 w-12 flex-col items-center justify-center gap-0.5 rounded-full border-2 bg-white/90 transition
        ${picked > 0 ? "border-amber-400 ring-2 ring-amber-300" : "border-transparent"}
        ${clickable ? "hover:scale-105" : ""}
        disabled:opacity-35`}
    >
      <GemImage theme={theme} color={colour} size={26} />
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={count}
          initial={{ scale: 1.4, opacity: 0.4 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.2 }}
          className="text-[11px] font-bold text-stone-700"
        >
          {count}
        </motion.span>
      </AnimatePresence>
      {picked > 0 && (
        <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-[10px] font-bold text-white">
          {picked}
        </span>
      )}
    </button>
  );
}

/** Gold is never taken directly - it only arrives with a reserve - so this pile is inert. */
function GoldPile({ theme, count }: { readonly theme: ThemePack; readonly count: number }) {
  const anchorRef = useAnchor(anchors.bank("gold" satisfies TokenColor));
  return (
    <div
      ref={anchorRef}
      className="flex h-12 w-12 flex-col items-center justify-center gap-0.5 rounded-full border-2 border-transparent bg-white/50"
      title="Gold (joker) - taken only by reserving a card"
    >
      <GemImage theme={theme} color="gold" size={26} />
      <span className="text-[11px] font-bold text-stone-700">{count}</span>
    </div>
  );
}

/**
 * The gem supply, sitting in the top strip beside the nobles the way the pool sits at the head
 * of a real table. Piles you can't take from are dimmed, piles in your current selection are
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
    <div className="flex shrink-0 items-center justify-center gap-2 rounded-lg bg-black/25 px-3 py-2">
      {GEM_COLORS.map((c) => (
        <TokenPile
          key={c}
          theme={theme}
          colour={c}
          count={bank[c]}
          picked={draft.filter((d) => d === c).length}
          clickable={canClick(c)}
          onClick={() => onClick(c)}
        />
      ))}
      <GoldPile theme={theme} count={bank.gold} />
    </div>
  );
}
