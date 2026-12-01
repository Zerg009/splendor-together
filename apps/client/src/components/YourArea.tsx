import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, TOKEN_COLORS, type Card, type GemColor, cardById } from "@splendor/engine";
import type { RedactedPlayer } from "@splendor/protocol";
import { useAnchor } from "../lib/anchors.js";
import { cardArtUrl } from "../lib/artPack.js";
import { anchors } from "../lib/flight.js";
import { GemIcon, GemImage } from "./GemIcon.js";

/**
 * Your own side of the table.
 *
 * Everything here used to be a line of text in a side panel - `3c · 1n` for a whole engine of
 * purchased cards. That is the one number a Splendor player reads constantly, so it gets the
 * bottom band and the physical game's treatment: cards stacked by colour, fanned so each one
 * shows its prestige and gem, exactly how they end up on a real table.
 */

/**
 * Width of a card in a stack. Everything else is derived from it.
 *
 * Deliberately small: this band eats height the card rows would otherwise have, and on a
 * 1366x768 laptop every 40px here costs about 9px off the width of every card on the board.
 */
const CARD_W = 38;
const CARD_H = Math.round(CARD_W / 0.7);
/** How much of a card peeks out below the one above it, when there is room for the full fan. */
const FULL_STRIP = 13;
/** A stack never grows past this, however many cards are in it. */
const MAX_STACK_H = 84;
/**
 * How many cards actually get fanned out.
 *
 * Without a cap the fan just keeps tightening to fit the band, and the arithmetic is brutal:
 * one colour can reach 18 cards, which works out at a 1.8px strip - the covered cards stop
 * showing their prestige entirely and the stack becomes a solid block. Past seven, the honest
 * thing is to fan seven and say how many more there are.
 */
const FAN_MAX = 7;

/**
 * How far apart to fan `count` cards.
 *
 * A fixed offset looks right for three cards and runs off the bottom of the band at eight, so
 * the fan tightens as the stack grows - which is what a player does with real cards when the
 * table runs out of room. Never looser than `FULL_STRIP`, so two cards don't drift apart.
 */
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
 * a stack never outgrows its band, however many cards go into it - can be asserted rather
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

function OwnedStack({ theme, colour, cards }: { readonly theme: ThemePack; readonly colour: GemColor; readonly cards: readonly Card[] }) {
  // Highest prestige last, so when the fan is capped the cards worth seeing are the ones kept.
  const shown = cards.slice(-fannedCount(cards.length));
  const hidden = cards.length - shown.length;
  const strip = stripFor(shown.length);
  const height = stackHeight(cards.length);

  return (
    <div
      className="relative shrink-0"
      style={{ width: CARD_W, height }}
      title={`${cards.length} ${colour} — ${cards.reduce((n, c) => n + c.points, 0)} prestige`}
    >
      {hidden > 0 && (
        <span className="absolute -left-1 -top-1 z-10 rounded-full bg-stone-900 px-1 text-[9px] font-bold leading-[14px] text-white">
          +{hidden}
        </span>
      )}
      {shown.map((card, i) => {
        const art = cardArtUrl(card);
        return (
          <div
            key={card.id}
            className="absolute left-0 overflow-hidden rounded border border-stone-900/50 shadow-sm"
            style={{ top: i * strip, width: CARD_W, height: CARD_H, background: theme.cardFace }}
          >
            {art !== undefined && <img src={art} alt="" className="absolute inset-0 h-full w-full object-cover" />}
            <div className="relative flex items-center justify-between bg-white/85 px-[3px] py-[1px] text-[9px] leading-none">
              <span className="font-bold text-stone-900">{card.points > 0 ? card.points : ""}</span>
              <GemIcon theme={theme} color={colour} size={9} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function YourArea({
  player,
  name,
  theme,
  isActive,
  selectedReservedId,
  buyableReservedIds,
  onSelectReserved,
}: {
  readonly player: RedactedPlayer;
  readonly name: string;
  readonly theme: ThemePack;
  readonly isActive: boolean;
  readonly selectedReservedId: string | null;
  readonly buyableReservedIds: ReadonlySet<string>;
  readonly onSelectReserved: (cardId: string) => void;
}) {
  const tokensAnchor = useAnchor(anchors.tokens(player.seat));
  const tableauAnchor = useAnchor(anchors.tableau(player.seat));
  const reserveAnchor = useAnchor(anchors.reserve(player.seat));

  const owned = player.purchased.map(cardById);
  const byColour = GEM_COLORS.map((colour) => ({
    colour,
    // Cheapest first so the fan reads bottom-heavy, like a hand squared up on a table.
    cards: owned.filter((c) => c.bonus === colour).sort((a, b) => a.points - b.points),
  })).filter((group) => group.cards.length > 0);

  const tokens = TOKEN_COLORS.filter((c) => player.tokens[c] > 0);

  return (
    <section
      className={`board-you flex shrink-0 items-start gap-3 rounded-lg border-2 px-3 py-2 transition ${
        isActive ? "border-amber-400 bg-amber-50/95" : "border-stone-300/50 bg-white/85"
      }`}
    >
      {/* who, and the only number that wins the game */}
      <div className="flex w-24 shrink-0 flex-col gap-1">
        <span className="truncate text-xs font-semibold text-stone-800">{name} (you)</span>
        <span className="text-lg font-bold leading-none text-stone-900">
          {player.points}
          <span className="ml-1 text-[10px] font-medium text-stone-500">prestige</span>
        </span>
      </div>

      {/* tokens in hand */}
      <div ref={tokensAnchor} className="flex min-h-[32px] w-36 shrink-0 flex-wrap content-start gap-1">
        {tokens.length === 0 && <span className="text-[11px] text-stone-400">no tokens</span>}
        {tokens.map((c) => (
          <span key={c} className="inline-flex items-center gap-0.5 rounded-full bg-black/5 px-1 py-0.5">
            <GemImage theme={theme} color={c} size={16} />
            <span className="text-[11px] font-bold text-stone-800">{player.tokens[c]}</span>
          </span>
        ))}
      </div>

      {/* the engine */}
      <div ref={tableauAnchor} className="flex min-h-[32px] flex-1 items-start gap-2 overflow-x-auto">
        {byColour.length === 0 && <span className="text-[11px] text-stone-400">no cards yet</span>}
        {byColour.map(({ colour, cards }) => (
          <OwnedStack key={colour} theme={theme} colour={colour} cards={cards} />
        ))}
      </div>

      {/* reserved, still yours to buy */}
      <div ref={reserveAnchor} className="flex shrink-0 items-start gap-1">
        {player.reserved.map((r, i) =>
          r.hidden ? null : (
            <button
              key={r.cardId}
              type="button"
              onClick={() => onSelectReserved(r.cardId)}
              title={`Reserved: ${cardById(r.cardId).bonus}`}
              className={`relative overflow-hidden rounded border transition hover:-translate-y-0.5
                ${selectedReservedId === r.cardId ? "ring-2 ring-amber-400" : ""}
                ${buyableReservedIds.has(r.cardId) ? "ring-2 ring-emerald-400" : ""}`}
              style={{ width: CARD_W, height: CARD_H, borderColor: theme.tiers[cardById(r.cardId).tier].border }}
            >
              <ReservedFace theme={theme} cardId={r.cardId} />
            </button>
          ),
        ) }
        {player.reserved.length === 0 && (
          <span className="self-center text-[11px] text-stone-400" title="You may hold up to three">
            none reserved
          </span>
        )}
        {/* A hidden reserve can only belong to someone else, so there is nothing to draw here;
            the key keeps React happy if the view ever changes shape. */}
      </div>
    </section>
  );
}

function ReservedFace({ theme, cardId }: { readonly theme: ThemePack; readonly cardId: string }) {
  const card = cardById(cardId);
  const art = cardArtUrl(card);
  return (
    <>
      {art !== undefined && <img src={art} alt="" className="absolute inset-0 h-full w-full object-cover" />}
      <div className="relative flex items-center justify-between bg-white/85 px-[3px] py-[1px] text-[9px] leading-none">
        <span className="font-bold text-stone-900">{card.points > 0 ? card.points : ""}</span>
        <GemIcon theme={theme} color={card.bonus} size={9} />
      </div>
    </>
  );
}
