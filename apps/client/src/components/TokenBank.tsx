import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, type GemColor, type TokenColor, type TokenCount } from "@splendor/engine";
import { AnimatePresence, motion } from "motion/react";
import { useAnchor } from "../lib/anchors.js";
import { anchors } from "../lib/flight.js";
import { GemIcon } from "./GemIcon.js";

/** How many offset rings a pile shows, capped so a deep stack doesn't grow forever. */
const MAX_DEPTH = 3;

function stackDepth(count: number): number {
  if (count <= 0) return 0;
  if (count <= 2) return 1;
  if (count <= 4) return 2;
  return MAX_DEPTH;
}

/**
 * The offset rings behind the real chip - a diagonal corner offset (percentage transforms, so a
 * near-empty pile and a full one still occupy exactly the same box), the same stacked-edge hint
 * `rail/GemChip.tsx` draws for a hand's own gems. A straight-down offset used to sit here instead,
 * filled with the chip's own pale parchment tone - which is exactly what read as "a white shadow"
 * once `hover:scale-105` enlarged the gap and let more of that fill show through. A thin,
 * unfilled border doesn't have a fill to flash, hover or not.
 */
function StackRings({ depth }: { readonly depth: number }) {
  return (
    <>
      {Array.from({ length: depth }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="absolute inset-0 rounded-full border border-[var(--cream-2)]/70"
          style={{ transform: `translate(${(i + 1) * 8}%, -${(i + 1) * 8}%)`, zIndex: -i - 1 }}
        />
      ))}
    </>
  );
}

/**
 * One pile's circular body - a poker chip sized from whatever room the rail actually has
 * (`min(100% of the column's width, 100% of this slot's height)`), the same responsive idea as
 * a dev-card or noble-tile, rather than a fixed pixel size that reads too small on a roomy board
 * and would overflow a cramped one.
 *
 * Same recipe as a player's own held gems (`rail/GemChip.tsx`): a coloured face carrying the
 * gem's own silhouette, a count riding its own corner badge - "the gem in the center of the
 * circle, the number near it" was a user's own description of that chip, asked for here too,
 * replacing the former flat parchment disc with the count centred below the gem image. Unlike
 * that chip, the bank always shows its badge, "0" included - a pile reading empty is exactly
 * the information this column exists to give, not a state worth hiding the number for.
 */
function ChipBody({
  theme,
  colour,
  count,
  picked,
  depth,
}: {
  readonly theme: ThemePack;
  readonly colour: TokenColor;
  readonly count: number;
  readonly picked: number;
  readonly depth: number;
}) {
  const empty = count <= 0;
  const ink = colour === "diamond" || colour === "gold" ? "var(--ink)" : "#ffffff";
  return (
    <span className={`gem-chip relative block h-full w-full rounded-full transition ${picked > 0 ? "ring-2 ring-[var(--gilt)]" : ""}`}>
      <StackRings depth={depth} />
      <span
        className="relative flex h-full w-full items-center justify-center rounded-full"
        style={empty ? { border: "1.5px dashed rgba(243,231,201,.35)" } : { background: theme.gems[colour].fill, boxShadow: "0 0 0 1px rgba(42,27,16,.5), 0 2px 3px rgba(0,0,0,.35)", color: ink }}
      >
        {empty ? (
          <span className="flex h-full w-full items-center justify-center" style={{ opacity: 0.28, filter: "grayscale(1)" }}>
            <GemIcon theme={theme} color={colour} size="52%" />
          </span>
        ) : (
          <GemIcon theme={theme} color={colour} size="52%" mono />
        )}
      </span>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={count}
          initial={{ scale: 1.4, opacity: 0.4 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.2 }}
          className="gem-chip-badge ch-numeral absolute flex items-center justify-center rounded-full border-2 border-[var(--gilt-dk)] bg-[#e8dcc0] text-[var(--ink)]"
          style={{ right: "-10%", bottom: "-8%" }}
        >
          {count}
        </motion.span>
      </AnimatePresence>
      {picked > 0 && (
        <span className="gem-chip-badge absolute -left-[10%] -top-[8%] flex items-center justify-center rounded-full bg-[var(--gilt)] font-bold text-[var(--ink)]">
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
          <ChipBody theme={theme} colour={colour} count={count} picked={picked} depth={stackDepth(count)} />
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
        <ChipBody theme={theme} colour="gold" count={count} picked={0} depth={stackDepth(count)} />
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
