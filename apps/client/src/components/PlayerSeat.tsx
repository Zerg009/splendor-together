import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, TOKEN_COLORS, type Card, type GemColor, cardById } from "@splendor/engine";
import type { RedactedPlayer } from "@splendor/protocol";
import { useState } from "react";
import { useAnchor } from "../lib/anchors.js";
import { cardArtUrl } from "../lib/artPack.js";
import { anchors } from "../lib/flight.js";
import { DevCard } from "./DevCard.js";
import { CostDisc, GemIcon, GemImage } from "./GemIcon.js";

/**
 * One seat in the player rail, opponent or you, at two densities rather than two components.
 *
 * This replaces `PlayerPanel` (opponents only) and `YourArea`'s three pieces (a left column
 * for your cards, a bottom strip for your tokens, a corner stack for your reserves) with one
 * place: all player state, yours included, lives in the rail, the way the design draws it. An
 * opponent gets the compact form - name, prestige, tokens, bonus counts, a face-down reserved
 * count. You get the same card expanded: prestige, gems in hand, bonuses as owned-card
 * swatches, your purchased cards, and your reserved cards with their hover preview.
 *
 * Every flight anchor for a seat (`tokens`, `reserve`, `tableau`) is claimed exactly once, by
 * whichever density is actually mounted for that seat - a seat is never rendered twice, so the
 * registry's one-element-per-name guarantee holds the same way it always has.
 */

/** Width of a card in the owned-card columns, and the slice of a reserved card left visible. */
const CARD_W = 52;
const CARD_H = Math.round(CARD_W / 0.7);
/** A column holds at most this many cards before a colour spills into a second column - "18
 *  sapphire cards make three short columns," per the design, rather than one card fanned to
 *  illegibility or an uncapped "+N" badge hiding real cards. */
const COLUMN_CAP = 7;
/** How much of a card peeks out above the one below it, tightest at a full column. */
const FULL_STRIP = 15;
const MIN_STRIP = 6;
const RESERVE_STRIP = 24;

function stripForColumn(n: number): number {
  if (n <= 1) return FULL_STRIP;
  const t = (n - 1) / (COLUMN_CAP - 1);
  return FULL_STRIP - t * (FULL_STRIP - MIN_STRIP);
}

function columnHeight(n: number): number {
  if (n <= 0) return 0;
  return (n - 1) * stripForColumn(n) + CARD_H;
}

/** Splits `count` cards into columns of at most `COLUMN_CAP`, front-loaded: 18 -> [7, 7, 4]. */
function splitIntoColumns(count: number): readonly number[] {
  const sizes: number[] = [];
  let remaining = count;
  while (remaining > 0) {
    const size = Math.min(COLUMN_CAP, remaining);
    sizes.push(size);
    remaining -= size;
  }
  return sizes;
}

/** The ceiling `columnHeight` must respect, and the floor a strip must never cross. */
export const STACK_LIMIT = (COLUMN_CAP - 1) * FULL_STRIP + CARD_H;
export const MIN_READABLE_STRIP = MIN_STRIP;
export { COLUMN_CAP, splitIntoColumns, columnHeight, stripForColumn };

/**
 * `exactOptionalPropertyTypes` forbids handing an optional prop an explicit `undefined`, so a
 * card with no illustration has to omit it rather than pass nothing.
 */
function artProp(url: string | undefined): { readonly artUrl?: string } {
  return url === undefined ? {} : { artUrl: url };
}

/** A card shrunk to its header strip: the painting, its prestige and its gem. */
function MiniCard({ theme, cardId }: { readonly theme: ThemePack; readonly cardId: string }) {
  const card = cardById(cardId);
  const art = cardArtUrl(card);
  const ink = Math.max(8, Math.round(CARD_W * 0.26));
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

function OwnedColumn({
  theme,
  cards,
  onHover,
}: {
  readonly theme: ThemePack;
  readonly cards: readonly Card[];
  readonly onHover: (cardId: string | null) => void;
}) {
  const strip = stripForColumn(cards.length);
  return (
    <div className="relative shrink-0" style={{ width: CARD_W, height: columnHeight(cards.length) }}>
      {cards.map((card, i) => (
        <div
          key={card.id}
          tabIndex={0}
          onMouseEnter={() => onHover(card.id)}
          onMouseLeave={() => onHover(null)}
          onFocus={() => onHover(card.id)}
          onBlur={() => onHover(null)}
          className="absolute left-0 overflow-hidden rounded border border-[var(--ink)]/50 shadow-sm transition hover:-translate-y-1 focus:-translate-y-1 focus:outline-none focus:ring-2 focus:ring-[var(--gilt)]"
          style={{ top: i * strip, width: CARD_W, height: CARD_H, background: theme.cardFace, zIndex: i }}
        >
          <MiniCard theme={theme} cardId={card.id} />
        </div>
      ))}
    </div>
  );
}

/**
 * Your purchased cards, by colour, each colour split into columns of at most seven. The fan
 * only ever shows a sliver of most cards, so - same as the reserved stack - hovering or
 * focusing one shows the whole card at full size; without this, a bought card that isn't the
 * last one in its column was nearly impossible to actually look at.
 */
function OwnedCards({ player, theme }: { readonly player: RedactedPlayer; readonly theme: ThemePack }) {
  const tableauAnchor = useAnchor(anchors.tableau(player.seat));
  const [preview, setPreview] = useState<string | null>(null);
  const owned = player.purchased.map(cardById);
  const byColour = GEM_COLORS.map((colour) => ({
    colour,
    // Cheapest first: the fan reads bottom-heavy, like a hand squared up on a table, and a
    // second column for the same colour picks up where the first one's cards left off.
    cards: owned.filter((c) => c.bonus === colour).sort((a, b) => a.points - b.points),
  })).filter((group) => group.cards.length > 0);

  return (
    <div ref={tableauAnchor} className="relative owned-columns">
      {byColour.length === 0 && <span className="text-[11px] text-[var(--cream)]/50">no cards yet</span>}
      {byColour.map(({ colour, cards }) =>
        splitIntoColumns(cards.length).map((size, i) => {
          const start = splitIntoColumns(cards.length)
            .slice(0, i)
            .reduce((n, s) => n + s, 0);
          return (
            <OwnedColumn
              key={`${colour}-${i}`}
              theme={theme}
              cards={cards.slice(start, start + size)}
              onHover={setPreview}
            />
          );
        }),
      )}

      {preview !== null && (
        <div className="reserved-preview pointer-events-none absolute bottom-0 right-full z-30 mr-2">
          <DevCard card={cardById(preview)} theme={theme} affordance="idle" registerAnchor={false} {...artProp(cardArtUrl(cardById(preview)))} />
        </div>
      )}
    </div>
  );
}

/**
 * Your reserved cards, stacked with a full-size preview on hover or keyboard focus. The
 * preview is a real `DevCard`, not a scaled-up thumbnail, so what you study while deciding is
 * exactly what the card looks like once bought.
 */
function ReservedCards({
  player,
  theme,
  buyableReservedIds,
  selectedReservedId,
  onSelectReserved,
}: {
  readonly player: RedactedPlayer;
  readonly theme: ThemePack;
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
  const stackH = mine.length > 0 ? (mine.length - 1) * RESERVE_STRIP + CARD_H : 10;

  return (
    <div className="relative shrink-0" style={{ width: CARD_W, height: stackH }} ref={reserveAnchor}>
      {/* A plain div, not a button: `DevCard` already renders one, and nesting buttons is
          invalid. React's onFocus is focusin and bubbles, so keyboard focus still reaches it. */}
      {mine.map((cardId, i) => (
        <div
          key={cardId}
          onMouseEnter={() => setPreview(cardId)}
          onMouseLeave={() => setPreview((c) => (c === cardId ? null : c))}
          onFocus={() => setPreview(cardId)}
          onBlur={() => setPreview((c) => (c === cardId ? null : c))}
          className="absolute left-0 transition hover:-translate-x-1"
          style={{ top: i * RESERVE_STRIP, width: CARD_W, height: CARD_H, zIndex: i }}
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

      {/* Full scale, to the left of the stack and anchored to its bottom - anchored to the
          top it can run off the bottom of the screen when the seat sits low in the rail. */}
      {preview !== null && (
        <div className="reserved-preview pointer-events-none absolute bottom-0 right-full z-30 mr-2">
          {/* The thumbnail already holds this card's flight anchor; a second copy would
              silently take it over and flights would start from the preview instead. */}
          <DevCard card={cardById(preview)} theme={theme} affordance="idle" registerAnchor={false} {...artProp(cardArtUrl(cardById(preview)))} />
        </div>
      )}
    </div>
  );
}

/** A zero in the ledger, per the shape grammar: a dashed outline, never a written "0". */
function EmptyCell({ round }: { readonly round: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`block h-[14px] w-[14px] border border-dashed border-[var(--ink)]/30 ${round ? "rounded-full" : "rounded-[3px]"}`}
    />
  );
}

/**
 * An opponent's ledger: a fixed 6-column grid (the 5 gems, then gold), bonus cards owned on top
 * and loose gems held below, so every colour sits in the same column whether or not it's the one
 * you're currently comparing. Gold has no bonus row of its own - it is never a permanent
 * discount - so that cell is left as plain space rather than a dashed zero, which would claim a
 * currency that doesn't exist.
 */
function OpponentLedger({ player, theme }: { readonly player: RedactedPlayer; readonly theme: ThemePack }) {
  const tokensAnchor = useAnchor(anchors.tokens(player.seat));
  const tableauAnchor = useAnchor(anchors.tableau(player.seat));

  return (
    <div className="flex flex-col gap-1">
      <div ref={tableauAnchor} className="grid grid-cols-6 items-center justify-items-center gap-1">
        {TOKEN_COLORS.map((c) =>
          c === "gold" ? (
            <span key={c} aria-hidden="true" className="block h-[14px] w-[14px]" />
          ) : player.bonuses[c] > 0 ? (
            <CostDisc key={c} theme={theme} color={c} count={player.bonuses[c]} shape="rect" className="text-[13px]" />
          ) : (
            <EmptyCell key={c} round={false} />
          ),
        )}
      </div>
      <div ref={tokensAnchor} className="grid grid-cols-6 items-center justify-items-center gap-1">
        {TOKEN_COLORS.map((c) =>
          player.tokens[c] > 0 ? (
            <span
              key={c}
              className="inline-flex h-[14px] items-center justify-center gap-0.5 rounded-full border border-[var(--cream-2)] bg-[var(--parchment)] px-0.5"
            >
              <GemImage theme={theme} color={c} size={9} />
              <span className="ch-numeral text-[9px] text-[var(--ink)]">{player.tokens[c]}</span>
            </span>
          ) : (
            <EmptyCell key={c} round />
          ),
        )}
      </div>
    </div>
  );
}

/**
 * How many cards an opponent has reserved, as small filled marks rather than a bare number -
 * closer to the shape grammar's spirit of showing quantity as shapes. Identity stays hidden
 * (reserved cards are secret), so this is a count only, never a tier or colour.
 */
function ReservedMarks({ count }: { readonly count: number }) {
  return (
    <span className="flex items-center gap-1.5 text-[10px] text-[var(--ink)]/60">
      <span className="ch-label text-[9px]">reserved</span>
      {count === 0 ? (
        <span>none</span>
      ) : (
        <span className="flex items-center gap-0.5">
          {Array.from({ length: count }, (_, i) => (
            <span key={i} aria-hidden="true" className="block h-[10px] w-[8px] rounded-[1px] bg-[var(--ink)]/50" />
          ))}
        </span>
      )}
    </span>
  );
}

export function PlayerSeat({
  player,
  name,
  theme,
  isActive,
  isMe,
  maxReserved,
  buyableReservedIds,
  selectedReservedId,
  onSelectReserved,
}: {
  readonly player: RedactedPlayer;
  readonly name: string;
  readonly theme: ThemePack;
  readonly isActive: boolean;
  readonly isMe: boolean;
  /** The rest are only meaningful - and only passed - for your own seat. */
  readonly maxReserved?: number;
  readonly buyableReservedIds?: ReadonlySet<string>;
  readonly selectedReservedId?: string | null;
  readonly onSelectReserved?: (cardId: string) => void;
}) {
  const tokensAnchor = useAnchor(isMe ? anchors.tokens(player.seat) : undefined);
  const reserveAnchor = useAnchor(isMe ? undefined : anchors.reserve(player.seat));
  const tableauAnchor = useAnchor(isMe ? anchors.tableau(player.seat) : undefined);

  const tokens = TOKEN_COLORS.filter((c) => player.tokens[c] > 0);
  const bonuses = GEM_COLORS.filter((c) => player.bonuses[c] > 0);

  return (
    <div
      className={`player-seat flex flex-col gap-1.5 rounded-lg border-2 p-2 transition ${
        isActive
          ? "border-[var(--candle)] bg-[var(--candle)]/15 shadow-md shadow-[var(--candle)]/20"
          : isMe
            ? "border-[var(--cream-2)]/50 bg-[var(--leather)]"
            : "border-[var(--cream-2)]/70 bg-[var(--parchment)]/90"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className={`ch-body truncate text-xs font-semibold ${isMe && !isActive ? "text-[var(--cream)]" : "text-[var(--ink)]"}`}>
          {name}
          {isMe ? " (you)" : ""}
        </span>
        <span className="ch-numeral shrink-0 rounded-full bg-[var(--ink)] px-1.5 py-0.5 text-[10px] text-[var(--cream)]">
          {player.points}
        </span>
      </div>

      {!isMe && (
        <span className="ch-body text-[10px] text-[var(--ink)]/70">
          {player.purchased.length} card{player.purchased.length === 1 ? "" : "s"}
          {player.nobles.length > 0 ? ` · ${player.nobles.length} noble${player.nobles.length === 1 ? "" : "s"}` : ""}
        </span>
      )}

      {isMe ? (
        <>
          {/* gems in hand - the photographed stone, since this is large enough to show one */}
          <div ref={tokensAnchor} className="flex min-h-[20px] flex-wrap items-center gap-1.5">
            {tokens.length === 0 && <span className="text-[10px] text-[var(--cream)]/50">no tokens</span>}
            {tokens.map((c) => (
              <span key={c} className="inline-flex items-center gap-0.5 rounded-full bg-black/10 px-1 py-0.5">
                <GemImage theme={theme} color={c} size={16} />
                <span className="ch-numeral text-[10px] text-[var(--cream)]">{player.tokens[c]}</span>
              </span>
            ))}
          </div>

          {/* permanent bonuses - card-shaped swatches, the shape grammar's sign for "a bonus
              you own" rather than a loose gem chip */}
          {bonuses.length > 0 && (
            <div ref={tableauAnchor} className="flex flex-wrap items-center gap-1 border-t border-[var(--cream)]/20 pt-1">
              {bonuses.map((c) => (
                <span
                  key={c}
                  title={`${player.bonuses[c]} ${c} bonus`}
                  className="inline-flex items-center gap-0.5 rounded border border-[var(--cream-2)] bg-[var(--parchment)] px-1 py-0.5"
                >
                  <GemIcon theme={theme} color={c} size={11} />
                  <span className="ch-numeral text-[10px] text-[var(--ink)]">{player.bonuses[c]}</span>
                </span>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          {/* The flight target for this seat's reserves. An opponent's reserved card is secret,
              so there is nothing to draw here beyond the count - but a `reserve` log entry
              still names this seat, and the flight needs somewhere on screen to land. */}
          <span ref={reserveAnchor}>
            <ReservedMarks count={player.reserved.length} />
          </span>
          <OpponentLedger player={player} theme={theme} />
        </>
      )}

      {isMe && (
        <div className="flex items-start gap-2 border-t border-[var(--cream)]/20 pt-1.5">
          <OwnedCards player={player} theme={theme} />
          {maxReserved !== undefined && buyableReservedIds !== undefined && onSelectReserved !== undefined && (
            <ReservedCards
              player={player}
              theme={theme}
              buyableReservedIds={buyableReservedIds}
              selectedReservedId={selectedReservedId ?? null}
              onSelectReserved={onSelectReserved}
            />
          )}
        </div>
      )}
    </div>
  );
}
