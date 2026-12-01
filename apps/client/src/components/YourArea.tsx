import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, TOKEN_COLORS, type Card, type GemColor, cardById } from "@splendor/engine";
import type { RedactedPlayer } from "@splendor/protocol";
import { useState } from "react";
import { useAnchor } from "../lib/anchors.js";
import { cardArtUrl } from "../lib/artPack.js";
import { anchors } from "../lib/flight.js";
import { DevCard } from "./DevCard.js";
import { GemIcon, GemImage } from "./GemIcon.js";

/**
 * Your own side of the table, which is three separate places rather than one band.
 *
 * Purchased cards went from `3c` in a side panel, to a cramped fan in a bottom band, to here:
 * the left column, where a colour stack gets the column's whole height instead of 84px. What
 * you own is the number a Splendor player reads constantly, so it gets the room. Reserved
 * cards go to the opposite corner, and the bottom keeps only prestige and loose tokens.
 */

/**
 * Width of a card in a stack.
 *
 * Five fans across a 208px column forced these down to 36px, which was too small to read.
 * They are laid out three to a row instead - the column has height to spare and width it
 * does not - which buys 72px per card, nearly double, for one extra row of height.
 */
const CARD_W = 62;
const CARD_H = Math.round(CARD_W / 0.7);
/** How much of a card peeks out below the one above it, when there is room for the full fan. */
const FULL_STRIP = 20;
/** A stack never grows past this, however many cards are in it. Two rows have to fit. */
const MAX_STACK_H = 190;
/**
 * How many cards actually get fanned out.
 *
 * Without a cap the fan just keeps tightening to fit, and the arithmetic is brutal: one colour
 * can reach 18 cards, and squeezed into the old 84px band that worked out at a 1.8px strip -
 * the covered cards stopped showing their prestige and the stack became a solid block. With
 * the column's height this cap now sits beyond anything a real game reaches, but it is what
 * keeps the guarantee true rather than merely usually true.
 */
const FAN_MAX = 14;

/** How many of `total` cards are drawn; the rest become a "+N" on the top one. */
export function fannedCount(total: number): number {
  return Math.min(total, FAN_MAX);
}

export function stripFor(count: number): number {
  if (count <= 1) return FULL_STRIP;
  return Math.min(FULL_STRIP, (MAX_STACK_H - CARD_H) / (count - 1));
}

/**
 * How tall a stack of `total` cards ends up. Exported so the invariant that actually matters -
 * a stack never outgrows its space, however many cards go into it - can be asserted rather
 * than eyeballed on whatever happened to be on screen.
 */
export function stackHeight(total: number): number {
  if (total <= 0) return 0;
  const shown = fannedCount(total);
  return (shown - 1) * stripFor(shown) + CARD_H;
}

/** The ceiling `stackHeight` must respect. */
export const STACK_LIMIT = MAX_STACK_H;
/** Below this a covered card's header strip stops being readable, which defeats the fan. */
export const MIN_READABLE_STRIP = 5;

/**
 * `exactOptionalPropertyTypes` forbids handing an optional prop an explicit `undefined`, so a
 * card with no illustration has to omit it rather than pass nothing.
 */
function artProp(url: string | undefined): { readonly artUrl?: string } {
  return url === undefined ? {} : { artUrl: url };
}

/** A card shrunk to its header strip: the painting, its prestige and its gem. */
function MiniCard({
  theme,
  cardId,
  width = CARD_W,
}: {
  readonly theme: ThemePack;
  readonly cardId: string;
  readonly width?: number;
}) {
  const card = cardById(cardId);
  const art = cardArtUrl(card);
  const ink = Math.max(8, Math.round(width * 0.26));
  return (
    <>
      {art !== undefined && <img src={art} alt="" className="absolute inset-0 h-full w-full object-cover" />}
      <div
        className="relative flex items-center justify-between bg-[var(--parchment)]/90 px-[3px] py-[1px] leading-none"
        style={{ fontSize: ink }}
      >
        <span className="ch-numeral text-[var(--ink)]">{card.points > 0 ? card.points : ""}</span>
        <GemIcon theme={theme} color={card.bonus} size={ink} />
      </div>
    </>
  );
}

function OwnedStack({
  theme,
  colour,
  cards,
}: {
  readonly theme: ThemePack;
  readonly colour: GemColor;
  readonly cards: readonly Card[];
}) {
  // Highest prestige last, so when the fan is capped the cards worth seeing are the ones kept.
  const shown = cards.slice(-fannedCount(cards.length));
  const hidden = cards.length - shown.length;
  const strip = stripFor(shown.length);

  return (
    <div
      className="relative shrink-0"
      style={{ width: CARD_W, height: stackHeight(cards.length) }}
      title={`${cards.length} ${colour} — ${cards.reduce((n, c) => n + c.points, 0)} prestige`}
    >
      {hidden > 0 && (
        <span className="absolute -left-1 -top-1 z-10 rounded-full bg-stone-900 px-1 text-[9px] font-bold leading-[14px] text-white">
          +{hidden}
        </span>
      )}
      {shown.map((card, i) => (
        <div
          key={card.id}
          className="absolute left-0 overflow-hidden rounded border border-stone-900/50 shadow-sm"
          style={{ top: i * strip, width: CARD_W, height: CARD_H, background: theme.cardFace }}
        >
          <MiniCard theme={theme} cardId={card.id} />
        </div>
      ))}
    </div>
  );
}

/** Your engine: one fan per colour, side by side down the left column. */
export function OwnedStacks({ player, theme }: { readonly player: RedactedPlayer; readonly theme: ThemePack }) {
  const tableauAnchor = useAnchor(anchors.tableau(player.seat));
  const owned = player.purchased.map(cardById);
  const byColour = GEM_COLORS.map((colour) => ({
    colour,
    // Cheapest first, so the fan reads bottom-heavy like a hand squared up on a table.
    cards: owned.filter((c) => c.bonus === colour).sort((a, b) => a.points - b.points),
  })).filter((group) => group.cards.length > 0);

  return (
    <div ref={tableauAnchor} className="owned-stacks">
      {byColour.length === 0 && <span className="text-[11px] text-white/40">no cards yet</span>}
      {byColour.map(({ colour, cards }) => (
        <OwnedStack key={colour} theme={theme} colour={colour} cards={cards} />
      ))}
    </div>
  );
}

/** Thumbnail width in the reserved corner, and the slice of each card left visible. */
const RESERVE_W = 72;
const RESERVE_H = Math.round(RESERVE_W / 0.7);
const RESERVE_STRIP = 30;

/**
 * Reserved cards, stacked in the corner with a full-size preview on hover.
 *
 * Three at most - that is the rule - so the stack stays small and the preview has room beside
 * it. The preview is a real `DevCard` rather than a scaled-up thumbnail, so what you study
 * while deciding is exactly the card you will see on the board.
 *
 * Hover is not the only way in: the thumbnails are buttons, so keyboard focus raises the
 * preview too, and on a touch device the first tap selects the card - which is the action you
 * were reaching for anyway.
 */
export function ReservedCorner({
  player,
  theme,
  maxReserved,
  buyableReservedIds,
  selectedReservedId,
  onSelectReserved,
}: {
  readonly player: RedactedPlayer;
  readonly theme: ThemePack;
  readonly maxReserved: number;
  readonly buyableReservedIds: ReadonlySet<string>;
  readonly selectedReservedId: string | null;
  readonly onSelectReserved: (cardId: string) => void;
}) {
  const reserveAnchor = useAnchor(anchors.reserve(player.seat));
  const [preview, setPreview] = useState<string | null>(null);

  // Scoring cards first, so the prestige you are holding is what the stack shows you.
  const mine = player.reserved
    .flatMap((r) => (r.hidden ? [] : [r.cardId]))
    .sort((a, b) => cardById(b).points - cardById(a).points || cardById(b).tier - cardById(a).tier);
  const stackH = mine.length > 0 ? (mine.length - 1) * RESERVE_STRIP + RESERVE_H : 10;

  return (
    <div className="reserved-corner flex flex-col items-end gap-1">
      <span className="text-[10px] font-semibold uppercase tracking-wide text-white/45">
        reserved {mine.length}/{maxReserved}
      </span>
      <div className="relative" style={{ width: RESERVE_W, height: stackH }} ref={reserveAnchor}>
        {/*
          A real `DevCard`, just small: the same frame, header band, costs and rings as on the
          board, rather than a separate thumbnail that drifts out of step with it. The wrapper
          is a plain div because `DevCard` already renders a button, and nesting buttons is
          invalid - React's onFocus is focusin and bubbles, so keyboard focus still reaches it.
        */}
        {mine.map((cardId, i) => (
          <div
            key={cardId}
            onMouseEnter={() => setPreview(cardId)}
            onMouseLeave={() => setPreview((c) => (c === cardId ? null : c))}
            onFocus={() => setPreview(cardId)}
            onBlur={() => setPreview((c) => (c === cardId ? null : c))}
            className="absolute right-0 transition hover:-translate-x-1"
            style={{ top: i * RESERVE_STRIP, width: RESERVE_W, height: RESERVE_H, zIndex: i }}
          >
            <DevCard
              card={cardById(cardId)}
              theme={theme}
              affordance={buyableReservedIds.has(cardId) ? "buyable" : "idle"}
              selected={selectedReservedId === cardId}
              interactive
              onSelect={() => onSelectReserved(cardId)}
              {...artProp(cardArtUrl(cardById(cardId)))}
            />
          </div>
        ))}

        {/*
          Full scale, to the left of the stack and anchored to its *bottom*. Anchored to the
          top it ran straight off the bottom of the screen, because the stack already sits in
          the bottom corner and the preview is taller than it.
        */}
        {preview !== null && (
          <div className="reserved-preview pointer-events-none absolute bottom-0 right-full z-30 mr-2">
            {/* The thumbnail already holds this card's flight anchor; a second copy would
                silently take it over and flights would start from the preview instead. */}
            <DevCard
              card={cardById(preview)}
              theme={theme}
              affordance="idle"
              registerAnchor={false}
              {...artProp(cardArtUrl(cardById(preview)))}
            />
          </div>
        )}
      </div>
    </div>
  );
}

/** The slim bottom strip: who you are, what you have scored, and what is in your hand. */
export function YourStrip({
  player,
  name,
  theme,
  isActive,
}: {
  readonly player: RedactedPlayer;
  readonly name: string;
  readonly theme: ThemePack;
  readonly isActive: boolean;
}) {
  const tokensAnchor = useAnchor(anchors.tokens(player.seat));
  const tokens = TOKEN_COLORS.filter((c) => player.tokens[c] > 0);

  return (
    <section
      className={`board-you flex shrink-0 items-center gap-4 rounded-lg border-2 px-3 py-1.5 transition ${
        isActive ? "border-[var(--candle)] bg-[var(--candle)]/15" : "border-[var(--cream-2)]/50 bg-[var(--parchment)]/90"
      }`}
    >
      <span className="shrink-0 truncate text-xs font-semibold text-stone-800">{name} (you)</span>
      <span className="shrink-0 text-lg font-bold leading-none text-stone-900">
        {player.points}
        <span className="ml-1 text-[10px] font-medium text-stone-500">prestige</span>
      </span>

      <div ref={tokensAnchor} className="flex min-h-[26px] flex-1 flex-wrap items-center gap-1.5">
        {tokens.length === 0 && <span className="text-[11px] text-stone-400">no tokens</span>}
        {tokens.map((c) => (
          <span key={c} className="inline-flex items-center gap-0.5 rounded-full bg-black/5 px-1 py-0.5">
            <GemImage theme={theme} color={c} size={18} />
            <span className="text-xs font-bold text-stone-800">{player.tokens[c]}</span>
          </span>
        ))}
      </div>
    </section>
  );
}
