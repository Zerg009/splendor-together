import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, type GemColor, type TokenColor, type TokenCount } from "@splendor/engine";
import { AnimatePresence, motion } from "motion/react";
import { useAnchor } from "../lib/anchors.js";
import { anchors } from "../lib/flight.js";
import { GemImage } from "./GemIcon.js";
import { EmptyCell } from "./rail/SeatPieces.js";

/**
 * One pile's circular body - a poker chip sized from whatever room the rail actually has
 * (`min(100% of the column's width, 100% of this slot's height)`), the same responsive idea as
 * a dev-card or noble-tile, rather than a fixed pixel size that reads too small on a roomy board
 * and would overflow a cramped one.
 *
 * Exactly `YourSeat.tsx`'s own "gems in hand" recipe, not `rail/GemChip.tsx`'s coloured coin - a
 * user pointed at that row by name as the look to match: a thin ring on a dark recessed face, the
 * photographed stone sitting in it rather than a flat colour fill, the count on its own badge
 * riding the ring's outer corner rather than inset over the face. Unlike that row, the bank always
 * shows its badge, "0" included - a pile reading empty is exactly the information this column
 * exists to give, not a state worth hiding the number for.
 */
function ChipBody({
  theme,
  colour,
  count,
  picked,
}: {
  readonly theme: ThemePack;
  readonly colour: TokenColor;
  readonly count: number;
  readonly picked: number;
}) {
  const empty = count <= 0;
  return (
    <span className={`gem-chip relative block h-full w-full rounded-full transition ${picked > 0 ? "ring-2 ring-[var(--gilt)]" : ""}`}>
      <span className="flex h-full w-full items-center justify-center rounded-full border-2 border-[var(--cream-2)]/40 bg-black/15 shadow-inner">
        {empty ? <EmptyCell round size="71%" /> : <GemImage theme={theme} color={colour} size="86%" />}
      </span>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={count}
          initial={{ scale: 1.4, opacity: 0.4 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.2 }}
          className="gem-chip-badge ch-numeral absolute flex items-center justify-center rounded-full border-2 border-[var(--gilt)] bg-[var(--parchment)] text-[var(--ink)]"
          style={{ right: "-6%", bottom: "-6%" }}
        >
          {count}
        </motion.span>
      </AnimatePresence>
      {picked > 0 && (
        <span className="gem-chip-badge absolute -left-[6%] -top-[6%] flex items-center justify-center rounded-full bg-[var(--gilt)] font-bold text-[var(--ink)]">
          {picked}
        </span>
      )}
    </span>
  );
}

/**
 * specs/08's "can't add" state wants a tooltip that says why, e.g. "Only 3 left. Taking two of
 * one colour needs 4." The engine's legal-move lists (`legal.takeTwo`/`legal.takeDifferent`)
 * already decide the boolean (`clickable`, passed down from Board.tsx's `canClickGem`) - this
 * derives the human reason for the one case specific enough to name precisely, and falls back
 * to a general explanation rather than inventing a false specific for the rest (e.g. a third
 * colour that doesn't extend the current draft to a legal combination).
 */
function whyNot(count: number, picked: number, draftLength: number): string | null {
  if (count <= 0) return "None left.";
  if (draftLength === 1 && picked === 0 && count < 4) {
    return `Only ${count} left. Taking two of one colour needs ${4}.`;
  }
  if (draftLength > 0) return "Would make an invalid take - choose up to 3 different colours or 2 of one.";
  return null;
}

/**
 * One pile. Its own component so it can claim a flight anchor - tokens taken and tokens
 * returned animate between this pile and a player panel, and a hook cannot live in a `map`.
 */
function TokenPile({
  theme,
  colour,
  count,
  picked,
  draftLength,
  clickable,
  onClick,
}: {
  readonly theme: ThemePack;
  readonly colour: GemColor;
  readonly count: number;
  readonly picked: number;
  readonly draftLength: number;
  readonly clickable: boolean;
  readonly onClick: () => void;
}) {
  const anchorRef = useAnchor(anchors.bank(colour));
  const disabled = !clickable && picked === 0;
  const reason = disabled ? whyNot(count, picked, draftLength) : null;

  return (
    <div className="gem-slot">
      <div className="gem-chip-wrap">
        <button
          ref={anchorRef}
          type="button"
          onClick={onClick}
          disabled={disabled}
          aria-label={`${colour}: ${count} available${reason !== null ? `. ${reason}` : ""}`}
          title={reason ?? undefined}
          className={`relative block h-full w-full rounded-full transition ${clickable ? "hover:scale-105" : ""} disabled:opacity-35`}
        >
          <ChipBody theme={theme} colour={colour} count={count} picked={picked} />
        </button>
      </div>
    </div>
  );
}

/** Gold is never taken directly - it only arrives with a reserve - so this pile is inert. */
function GoldPile({ theme, count }: { readonly theme: ThemePack; readonly count: number }) {
  const anchorRef = useAnchor(anchors.bank("gold" satisfies TokenColor));

  return (
    <div className="gem-slot">
      <div className="gem-chip-wrap" ref={anchorRef} title="Gold (joker) - taken only by reserving a card">
        <ChipBody theme={theme} colour="gold" count={count} picked={0} />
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
  orientation = "column",
}: {
  readonly theme: ThemePack;
  readonly bank: TokenCount;
  readonly draft: readonly GemColor[];
  readonly canClick: (colour: GemColor) => boolean;
  readonly onClick: (colour: GemColor) => void;
  /** specs/04-05: tablet and phone put the bank in a horizontal top strip rather than the
   *  desktop's vertical column to its own left of the market. Each `TokenPile`/`GoldPile`
   *  already sizes itself from whatever its own flex slot gives it either way - only the
   *  wrapper's own flex direction (and which axis therefore gets a fixed size) changes. */
  readonly orientation?: "column" | "row";
}) {
  const row = orientation === "row";
  return (
    <div
      className={`flex shrink-0 items-stretch gap-1.5 rounded-lg bg-[var(--ink)]/70 ${
        row ? "h-full w-full flex-row px-3 py-2" : "h-full w-full flex-col px-2 py-3"
      }`}
    >
      {GEM_COLORS.map((c) => (
        <TokenPile
          key={c}
          theme={theme}
          colour={c}
          count={bank[c]}
          picked={draft.filter((d) => d === c).length}
          draftLength={draft.length}
          clickable={canClick(c)}
          onClick={() => onClick(c)}
        />
      ))}
      <GoldPile theme={theme} count={bank.gold} />
    </div>
  );
}
