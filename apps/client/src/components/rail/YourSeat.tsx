import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, TOKEN_COLORS, type Card, cardById } from "@splendor/engine";
import type { RedactedPlayer } from "@splendor/protocol";
import { useState } from "react";
import { useAnchor } from "../../lib/anchors.js";
import { cardArtUrl } from "../../lib/artPack.js";
import { BAR_H, BAR_W, columnHeight, columnsForBonus, groupByBonus, MAX_OWN_CARD_W, stripForColumn } from "../../lib/bonusColumns.js";
import { anchors } from "../../lib/flight.js";
import { useElementWidth } from "../../lib/hooks.js";
import { DevCard } from "../DevCard.js";
import { GemIcon, GemImage } from "../GemIcon.js";
import { MiniCard } from "./MiniCard.js";
import { EmptyCell, ProgressRing } from "./SeatPieces.js";

/**
 * `exactOptionalPropertyTypes` forbids handing an optional prop an explicit `undefined`, so a
 * card with no illustration has to omit it rather than pass nothing.
 */
function artProp(url: string | undefined): { readonly artUrl?: string } {
  return url === undefined ? {} : { artUrl: url };
}

/**
 * Your reserved cards as `maxReserved` slots side by side, each stretched to share the row's
 * full width evenly (`flex-1` plus the card's own 7:10 ratio deriving height from that) rather
 * than a small fixed size - a user found the old fixed `BAR_W` (the same compact size the owned-
 * card bonus strips use, tuned for density since up to 18 of those can stack in one column) left
 * most of the row's own width empty, when reserved cards - capped at `maxReserved`, so there's
 * no density problem to solve here - can simply be as large as the row lets them be. Filled ones
 * a real face, empty ones a dashed placeholder, same as before. A card is still small enough
 * here that the slice visible doesn't say much, so hovering or focusing a filled slot still
 * shows the whole card at full size, the same affordance the old stack had.
 *
 * `reserveRef` is claimed by the parent `YourSeat`. This row is always mounted at `maxReserved`
 * slots regardless of how many are actually filled, so the anchor always has a real, non-zero
 * box to land a reserve flight on, even at zero reserved cards.
 */
function ReservedSlots({
  player,
  theme,
  maxReserved,
  reserveRef,
  buyableReservedIds,
  selectedReservedId,
  onSelectReserved,
}: {
  readonly player: RedactedPlayer;
  readonly theme: ThemePack;
  readonly maxReserved: number;
  readonly reserveRef: (node: HTMLElement | null) => void;
  readonly buyableReservedIds: ReadonlySet<string>;
  readonly selectedReservedId: string | null;
  readonly onSelectReserved: (cardId: string) => void;
}) {
  const [preview, setPreview] = useState<string | null>(null);
  const mine = player.reserved.flatMap((r) => (r.hidden ? [] : [r.cardId]));

  return (
    <div ref={reserveRef} className="relative flex w-full justify-end gap-1.5">
      {Array.from({ length: maxReserved }, (_, i) => {
        const cardId = mine[i];
        if (cardId === undefined) {
          return (
            <span
              key={`empty-${i}`}
              aria-hidden="true"
              className="block flex-1 rounded border border-dashed border-[var(--cream)]/30"
              style={{ aspectRatio: "7 / 10", maxWidth: MAX_OWN_CARD_W }}
            />
          );
        }
        return (
          <div
            key={cardId}
            className="flex-1"
            style={{ aspectRatio: "7 / 10", maxWidth: MAX_OWN_CARD_W }}
            onMouseEnter={() => setPreview(cardId)}
            onMouseLeave={() => setPreview((c) => (c === cardId ? null : c))}
            onFocus={() => setPreview(cardId)}
            onBlur={() => setPreview((c) => (c === cardId ? null : c))}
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
        );
      })}

      {/* Anchored to the parent row's bottom-left, not any one slot's - a flight to the first
          slot you ever reserve should not depend on finding a relatively-positioned ancestor
          that happens to also be the slot that triggered it. */}
      {preview !== null && (
        <div className="reserved-preview pointer-events-none absolute bottom-0 right-full z-30 mr-2">
          <DevCard card={cardById(preview)} theme={theme} affordance="idle" registerAnchor={false} {...artProp(cardArtUrl(cardById(preview)))} />
        </div>
      )}
    </div>
  );
}

/**
 * One column of up to `CARDS_PER_COLUMN` owned cards, optionally with the icon-and-count header
 * above it - specs/09's header is "above each group," i.e. once per colour, not once per column,
 * so a colour's second and later (overflow) columns pass `showHeader={false}` and get a blank
 * spacer instead, to stay aligned with the columns that do have one.
 *
 * `cardWidth`/`cardHeight` are the actual on-screen size to render at - a user found the fixed
 * `BAR_W` (52px) left most of the rail's own width unused and asked for these bigger, adaptive to
 * the rail's actual (measured) width, same as `ReservedSlots` above. Unlike that row, this one
 * can't just be `flex-1` + `aspect-ratio`: `stripForColumn`/`columnHeight` (bonusColumns.ts) stack
 * overflow cards with an absolute `top: i * strip` pixel offset computed ahead of render, which a
 * pure-CSS size can't feed. `scale` (actual width / the base `BAR_W` those functions were tuned
 * against) carries the *measured* size into that otherwise-unchanged base-unit math, rather than
 * reworking `stripForColumn`/`columnHeight` themselves into some size-agnostic unit - they stay
 * exactly as tested (`bonusColumns.test.ts`'s own assertions are all relative, e.g. "tightens as a
 * column fills," so rescaling their output doesn't touch anything those tests actually check).
 */
function BonusColumn({
  theme,
  colour,
  cards,
  totalCount,
  showHeader,
  onHover,
  cardWidth,
  cardHeight,
}: {
  readonly theme: ThemePack;
  readonly colour: (typeof GEM_COLORS)[number];
  readonly cards: readonly Card[];
  /** The colour's *total* across every column, not just this one - specs/09: "the number every
   *  price is compared against," which has to be the whole bonus, not one column's slice of it. */
  readonly totalCount: number;
  readonly showHeader: boolean;
  readonly onHover: (cardId: string | null) => void;
  readonly cardWidth: number;
  readonly cardHeight: number;
}) {
  const scale = cardWidth / BAR_W;
  const strip = stripForColumn(cards.length) * scale;
  return (
    <div className="flex flex-col items-center gap-0.5">
      {showHeader ? (
        <div className="flex items-center gap-0.5">
          <GemIcon theme={theme} color={colour} size={11} />
          <span className="ch-numeral text-[10px] text-[var(--cream)]">{totalCount}</span>
        </div>
      ) : (
        <div aria-hidden="true" className="h-[11px]" />
      )}
      {cards.length === 0 ? (
        <span
          aria-hidden="true"
          className="block rounded border border-dashed border-[var(--cream)]/25"
          style={{ width: cardWidth, height: cardHeight }}
        />
      ) : (
        <div className="relative shrink-0" style={{ width: cardWidth, height: columnHeight(cards.length) * scale }}>
          {cards.map((card, i) => (
            <div
              key={card.id}
              tabIndex={0}
              onMouseEnter={() => onHover(card.id)}
              onMouseLeave={() => onHover(null)}
              onFocus={() => onHover(card.id)}
              onBlur={() => onHover(null)}
              // Solid, not translucent (was `border-[var(--ink)]/50`) - a user asked for a solid
              // black border on card thumbnails specifically so a strip doesn't blend into a
              // similarly dark painting behind it.
              className="absolute left-0 overflow-hidden rounded border border-black shadow-sm transition hover:-translate-y-1 focus:-translate-y-1 focus:outline-none focus:ring-2 focus:ring-[var(--gilt)]"
              style={{ top: i * strip, width: cardWidth, height: cardHeight, background: theme.cardFace, zIndex: i }}
            >
              <MiniCard theme={theme} cardId={card.id} width={cardWidth} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Your bonuses, one group per gem colour, each a column of up to `CARDS_PER_COLUMN` cards that
 * adds a sibling column to its right once a colour grows past that (specs/09) - 18 sapphire
 * (every sapphire-bonus card in the game) becomes 3 columns, not one column squeezed illegibly
 * tight. `overflow-x-auto` on the row is the fallback for the (rare - it needs two colours both
 * several columns deep) case where every group's columns together don't fit the rail's width.
 *
 * `tableauRef` is claimed by the parent `YourSeat`, on this always-mounted row - the same anchor
 * used to be claimed a second time, unconditionally, right here, which is what let it race
 * against the bonus-pill row's own claim for the same name.
 *
 * `w-full` on the root matters even though `justify-between` is already there: this row's own
 * parent is a plain flex row with one child, so without `w-full` the row only ever claimed as
 * much width as its five (mostly empty, dashed) placeholder groups needed and sat shrink-wrapped
 * against the left edge - `justify-between` had no slack to spread them across, the same shape
 * of bug the reserved-card row (`ReservedSlots`, above) and its own header column both had.
 *
 * `useElementWidth` measures this row's own actual rendered width, to size every colour's
 * cards from it - a user found the fixed `BAR_W` left most of that width unused once `w-full`
 * fixed the spreading bug above, and separately asked to shrink the gap between colour groups
 * (`GROUP_GAP` below) in favour of bigger cards rather than leaving it as spacing. Always exactly
 * `GEM_COLORS.length` groups share the row regardless of any one colour's own overflow columns -
 * a colour with several columns just packs more of the same per-card width into its own group,
 * `overflow-x-auto` remaining the fallback for the point where that no longer fits.
 */
const GROUP_GAP = 4; // px - gap-1, tightened from gap-1.5's 6px to give the cards more of the row.

function BonusColumns({
  player,
  theme,
  tableauRef,
}: {
  readonly player: RedactedPlayer;
  readonly theme: ThemePack;
  readonly tableauRef: (node: HTMLElement | null) => void;
}) {
  const [preview, setPreview] = useState<string | null>(null);
  const [measureRef, rowWidth] = useElementWidth();
  const owned = player.purchased.map(cardById);
  const byColour = groupByBonus(owned);

  const totalGap = (GEM_COLORS.length - 1) * GROUP_GAP;
  const cardWidth = rowWidth > 0 ? Math.min(MAX_OWN_CARD_W, Math.max(BAR_W, (rowWidth - totalGap) / GEM_COLORS.length)) : BAR_W;
  const cardHeight = rowWidth > 0 ? cardWidth / 0.7 : BAR_H;

  return (
    <div
      ref={(node) => {
        tableauRef(node);
        measureRef(node);
      }}
      className="relative flex w-full items-start justify-between gap-1 overflow-x-auto"
    >
      {GEM_COLORS.map((colour) => {
        const cards = byColour.get(colour) ?? [];
        const columns = columnsForBonus(cards);
        return (
          // A tighter gap within one colour's own overflow columns than between different
          // colours, so the group still reads as one thing even once it spills past one column.
          <div key={colour} className="flex items-start gap-0.5">
            {columns.map((column, i) => (
              <BonusColumn
                key={i}
                theme={theme}
                colour={colour}
                cards={column}
                totalCount={cards.length}
                showHeader={i === 0}
                onHover={setPreview}
                cardWidth={cardWidth}
                cardHeight={cardHeight}
              />
            ))}
          </div>
        );
      })}

      {preview !== null && (
        <div className="reserved-preview pointer-events-none absolute bottom-0 right-full z-30 mr-2">
          <DevCard card={cardById(preview)} theme={theme} affordance="idle" registerAnchor={false} {...artProp(cardArtUrl(cardById(preview)))} />
        </div>
      )}
    </div>
  );
}

/**
 * Your own seat in the rail - the expanded density: a progress ring toward the target prestige,
 * your reserved slots, your gems in hand (all six colours, always), and your bonuses as five
 * fixed columns of the cards that earned them.
 *
 * Claims all three of this seat's flight anchors itself (`tokens`, `tableau`, `reserve`),
 * passing ref callbacks down to `BonusColumns`/`ReservedSlots` rather than letting them claim
 * their own - this is what fixes `tableau` previously being claimed twice (once by this
 * component's own bonus-pill row, once unconditionally by the owned-cards column), with the
 * winner depending on render order and changing over the course of a game.
 */
export function YourSeat({
  player,
  name,
  theme,
  isActive,
  targetPoints,
  maxTokens,
  maxReserved,
  buyableReservedIds,
  selectedReservedId,
  onSelectReserved,
}: {
  readonly player: RedactedPlayer;
  readonly name: string;
  readonly theme: ThemePack;
  readonly isActive: boolean;
  readonly targetPoints: number;
  readonly maxTokens: number;
  readonly maxReserved: number;
  readonly buyableReservedIds: ReadonlySet<string>;
  readonly selectedReservedId: string | null;
  readonly onSelectReserved: (cardId: string) => void;
}) {
  const tokensAnchor = useAnchor(anchors.tokens(player.seat));
  const tableauAnchor = useAnchor(anchors.tableau(player.seat));
  const reserveAnchor = useAnchor(anchors.reserve(player.seat));

  const heldTokens = TOKEN_COLORS.reduce((n, c) => n + player.tokens[c], 0);

  return (
    <div
      // `min-h-0 overflow-y-auto`: the wrapper in `PlayerRail.tsx` now lets this seat shrink
      // below its natural content height when the action panel below needs the room (see that
      // file's own comment) - without these, a squeeze would just overflow the leather panel's
      // own box instead of scrolling inside it.
      className={`player-seat leather-panel flex h-full min-h-0 flex-col gap-3 overflow-y-auto rounded-lg p-3 transition ${
        isActive ? "leather-panel--active" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex shrink-0 items-center gap-2">
          <ProgressRing value={player.points} target={targetPoints} />
          <div className="flex flex-col gap-0.5">
            <span className="ch-heading text-base text-[var(--cream)]">
              {name} <span className="ch-label text-[10px] text-[var(--gilt)]">you</span>
            </span>
            <span className="ch-body text-[11px] text-[var(--cream)]/70">
              {player.purchased.length} card{player.purchased.length === 1 ? "" : "s"}
              {player.nobles.length > 0 ? ` · ${player.nobles.length} noble${player.nobles.length === 1 ? "" : "s"}` : " · no nobles yet"}
            </span>
          </div>
        </div>

        {/* `flex-1` - without it this column only ever claimed as much width as its own
            content needed, leaving most of the row empty once the reserved cards below
            stopped being a small fixed size and started sizing from the room they're given. */}
        <div className="flex flex-1 flex-col items-end gap-0.5">
          <span className="ch-label text-[10px] text-[var(--cream)]/60">
            reserved {player.reserved.length} / {maxReserved}
          </span>
          <ReservedSlots
            player={player}
            theme={theme}
            maxReserved={maxReserved}
            reserveRef={reserveAnchor}
            buyableReservedIds={buyableReservedIds}
            selectedReservedId={selectedReservedId}
            onSelectReserved={onSelectReserved}
          />
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[var(--cream)]/20 pt-2">
        <span className="ch-label text-[10px] text-[var(--cream)]/60">gems in hand</span>
        {/* specs/09: plain below the limit, a gilt "at the limit" pill at exactly `maxTokens`,
            an oxblood "return N" pill over it - the limit is a discard trigger, not just a
            count, so the state it's in is worth a stronger signal than the bare number once
            it's no longer just informational. */}
        {heldTokens > maxTokens ? (
          <span className="ch-numeral flex items-center gap-1 rounded-full bg-[var(--oxblood)] px-2 py-0.5 text-[11px] text-[var(--cream)]">
            <span aria-hidden="true">⚠</span>
            {heldTokens} / {maxTokens} · return {heldTokens - maxTokens}
          </span>
        ) : heldTokens === maxTokens ? (
          <span className="ch-numeral rounded-full bg-[var(--gilt)] px-2 py-0.5 text-[11px] text-[var(--ink)]">
            {heldTokens} / {maxTokens} · at the limit
          </span>
        ) : (
          <span className="ch-numeral text-xs text-[var(--cream)]/80">
            {heldTokens} / {maxTokens}
          </span>
        )}
      </div>
      {/* A user found the old layout (a small gem image and an even smaller number both
          crammed inside the same circle) "weird" and asked for the gem to fill the circle, with
          the count sitting beside it - which in turn put the count outside the circle entirely
          and, with six columns (5 gems + gold) each a circle-plus-badge wide, pushed the last
          column off the edge of the rail. The count now overlaps the gem circle's own corner
          instead of sitting beside it: back on the circle per the user's reference image, and
          narrow enough again that all six columns fit. */}
      <div ref={tokensAnchor} className="flex items-center justify-between gap-1">
        {TOKEN_COLORS.map((c) => (
          <span key={c} className="relative flex h-14 w-14 shrink-0 items-center justify-center">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-[var(--cream-2)]/40 bg-black/15 shadow-inner">
              {player.tokens[c] > 0 ? <GemImage theme={theme} color={c} size={48} /> : <EmptyCell round size={40} />}
            </span>
            {player.tokens[c] > 0 && (
              // A badge - cream background, gilt ring - overlapping the gem circle's
              // bottom-right corner, per the reference image's own poker-chip count badge.
              <span className="ch-numeral absolute -bottom-1 -right-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-[var(--gilt)] bg-[var(--parchment)] text-xs text-[var(--ink)]">
                {player.tokens[c]}
              </span>
            )}
          </span>
        ))}
      </div>

      <div className="flex flex-1 flex-col justify-center border-t border-[var(--cream)]/20 pt-2">
        <span className="ch-label text-[10px] text-[var(--cream)]/60">bonuses · cards you own</span>
        <div className="mt-2 flex flex-1 items-center">
          <BonusColumns player={player} theme={theme} tableauRef={tableauAnchor} />
        </div>
      </div>
    </div>
  );
}
