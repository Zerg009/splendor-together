import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, type GemColor, type TokenColor, type TokenCount } from "@splendor/engine";
import { AnimatePresence, motion } from "motion/react";
import { useAnchor } from "../lib/anchors.js";
import { anchors } from "../lib/flight.js";
import { GemImage } from "./GemIcon.js";

/** How many shadow chips a pile shows, and how far each sits from the one above it. */
const STACK_STEP = 3;

function stackDepth(count: number): number {
  if (count <= 0) return 0;
  if (count <= 2) return 1;
  if (count <= 4) return 2;
  return 3;
}

/**
 * One pile. Its own component so it can claim a flight anchor - tokens taken and tokens
 * returned animate between this pile and a player panel, and a hook cannot live in a `map`.
 *
 * "Poker-chip tokens. Stack depth shows how many are left; the count badge gives the exact
 * number." A single flat circle told you the count only by reading it; a pile of 7 and a pile
 * of 1 looked identical until you did. A few offset edges behind the top chip make "there's a
 * lot left" or "this is nearly gone" a glance rather than a read.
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
  const depth = stackDepth(count);

  return (
    <div className="relative" style={{ paddingBottom: depth * STACK_STEP }}>
      {Array.from({ length: depth }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-16 rounded-full border-2 border-[var(--cream-2)]/60 bg-[var(--parchment)]/70"
          style={{ transform: `translateY(${(i + 1) * STACK_STEP}px)`, zIndex: -i - 1 }}
        />
      ))}
      <button
        ref={anchorRef}
        type="button"
        onClick={onClick}
        disabled={!clickable && picked === 0}
        aria-label={`${colour}: ${count} available`}
        className={`relative flex h-16 w-16 flex-col items-center justify-center gap-0.5 rounded-full border-2 bg-[var(--parchment)] transition
          ${picked > 0 ? "border-[var(--gilt)] ring-2 ring-[var(--gilt)]/70" : "border-[var(--cream-2)]"}
          ${clickable ? "hover:scale-105" : ""}
          disabled:opacity-35`}
      >
        <GemImage theme={theme} color={colour} size={38} />
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={count}
            initial={{ scale: 1.4, opacity: 0.4 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.2 }}
            className="ch-numeral text-xs text-[var(--ink)]"
          >
            {count}
          </motion.span>
        </AnimatePresence>
        {picked > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--gilt)] text-[10px] font-bold text-[var(--ink)]">
            {picked}
          </span>
        )}
      </button>
    </div>
  );
}

/** Gold is never taken directly - it only arrives with a reserve - so this pile is inert. */
function GoldPile({ theme, count }: { readonly theme: ThemePack; readonly count: number }) {
  const anchorRef = useAnchor(anchors.bank("gold" satisfies TokenColor));
  const depth = stackDepth(count);

  return (
    <div className="relative" style={{ paddingBottom: depth * STACK_STEP }}>
      {Array.from({ length: depth }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-16 rounded-full border-2 border-[var(--cream-2)]/50 bg-[var(--parchment)]/60"
          style={{ transform: `translateY(${(i + 1) * STACK_STEP}px)`, zIndex: -i - 1 }}
        />
      ))}
      <div
        ref={anchorRef}
        className="flex h-16 w-16 flex-col items-center justify-center gap-0.5 rounded-full border-2 border-[var(--cream-2)]/60 bg-[var(--parchment)]/60"
        title="Gold (joker) - taken only by reserving a card"
      >
        <GemImage theme={theme} color="gold" size={38} />
        <span className="ch-numeral text-xs text-[var(--ink)]">{count}</span>
      </div>
    </div>
  );
}

/**
 * The gem supply, now its own narrow column to the left of the market rather than a strip
 * across the top - closer to where the bank actually sits on a real table, off to one side.
 * Piles you can't take from are dimmed, piles in your current selection are ringed - the
 * selection itself is spelled out in the action bar rather than left implicit.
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
    <div className="flex shrink-0 flex-col items-center gap-2 rounded-lg bg-[var(--ink)]/70 px-2 py-3">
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
