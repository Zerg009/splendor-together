import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, TOKEN_COLORS, type Card, cardById } from "@splendor/engine";
import type { RedactedPlayer } from "@splendor/protocol";
import { useState } from "react";
import { useAnchor } from "../../lib/anchors.js";
import { cardArtUrl } from "../../lib/artPack.js";
import { BAR_H, BAR_W, columnHeight, groupByBonus, stripForColumn } from "../../lib/bonusColumns.js";
import { anchors } from "../../lib/flight.js";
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
 * Your reserved cards as `maxReserved` fixed slots side by side - filled ones a real face,
 * empty ones a dashed placeholder - rather than the old overlapping stack. A card is still small
 * enough here that the slice visible doesn't say much, so hovering or focusing a filled slot
 * still shows the whole card at full size, the same affordance the old stack had.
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
    <div ref={reserveRef} className="relative flex gap-1.5">
      {Array.from({ length: maxReserved }, (_, i) => {
        const cardId = mine[i];
        if (cardId === undefined) {
          return (
            <span
              key={`empty-${i}`}
              aria-hidden="true"
              className="block shrink-0 rounded border border-dashed border-[var(--cream)]/30"
              style={{ width: BAR_W, height: BAR_H }}
            />
          );
        }
        return (
          <div
            key={cardId}
            className="shrink-0"
            style={{ width: BAR_W, height: BAR_H }}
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

/** One bonus colour's column: an icon-and-count header, then a fan of owned cards (or a dashed
 *  placeholder when you own none of that colour), hovering or focusing one for the full card. */
function BonusColumn({
  theme,
  colour,
  cards,
  onHover,
}: {
  readonly theme: ThemePack;
  readonly colour: (typeof GEM_COLORS)[number];
  readonly cards: readonly Card[];
  readonly onHover: (cardId: string | null) => void;
}) {
  const strip = stripForColumn(cards.length);
  return (
    <div className="flex flex-col items-center gap-0.5">
      <div className="flex items-center gap-0.5">
        <GemIcon theme={theme} color={colour} size={11} />
        <span className="ch-numeral text-[10px] text-[var(--cream)]">{cards.length}</span>
      </div>
      {cards.length === 0 ? (
        <span
          aria-hidden="true"
          className="block rounded border border-dashed border-[var(--cream)]/25"
          style={{ width: BAR_W, height: BAR_H }}
        />
      ) : (
        <div className="relative shrink-0" style={{ width: BAR_W, height: columnHeight(cards.length) }}>
          {cards.map((card, i) => (
            <div
              key={card.id}
              tabIndex={0}
              onMouseEnter={() => onHover(card.id)}
              onMouseLeave={() => onHover(null)}
              onFocus={() => onHover(card.id)}
              onBlur={() => onHover(null)}
              className="absolute left-0 overflow-hidden rounded border border-[var(--ink)]/50 shadow-sm transition hover:-translate-y-1 focus:-translate-y-1 focus:outline-none focus:ring-2 focus:ring-[var(--gilt)]"
              style={{ top: i * strip, width: BAR_W, height: BAR_H, background: theme.cardFace, zIndex: i }}
            >
              <MiniCard theme={theme} cardId={card.id} width={BAR_W} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Your bonuses, as five fixed columns (one per gem colour) of the cards that earned them, rather
 * than the old fan that spilled a colour into a second column once it passed seven cards - the
 * design's columns are a fixed part of the layout, so a colour that reaches eighteen cards has
 * nowhere to spill into and has to fit in the one column it's given instead.
 *
 * `tableauRef` is claimed by the parent `YourSeat`, on this always-mounted row - the same anchor
 * used to be claimed a second time, unconditionally, right here, which is what let it race
 * against the bonus-pill row's own claim for the same name.
 */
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
  const owned = player.purchased.map(cardById);
  const byColour = groupByBonus(owned);

  return (
    <div ref={tableauRef} className="relative flex items-start justify-between gap-1.5">
      {GEM_COLORS.map((colour) => (
        <BonusColumn key={colour} theme={theme} colour={colour} cards={byColour.get(colour) ?? []} onHover={setPreview} />
      ))}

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
      className={`player-seat flex flex-col gap-1.5 rounded-lg border-2 p-2 transition ${
        isActive
          ? "border-[var(--candle)] bg-[var(--candle)]/15 shadow-md shadow-[var(--candle)]/20"
          : "border-[var(--cream-2)]/50 bg-[var(--leather)]"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <ProgressRing value={player.points} target={targetPoints} />
          <div className="flex flex-col gap-0.5">
            <span className="ch-body text-xs font-semibold text-[var(--cream)]">
              {name} <span className="ch-label text-[9px] text-[var(--gilt)]">you</span>
            </span>
            <span className="ch-body text-[10px] text-[var(--cream)]/70">
              {player.purchased.length} card{player.purchased.length === 1 ? "" : "s"}
              {player.nobles.length > 0 ? ` · ${player.nobles.length} noble${player.nobles.length === 1 ? "" : "s"}` : " · no nobles yet"}
            </span>
          </div>
        </div>

        <div className="flex flex-col items-end gap-0.5">
          <span className="ch-label text-[9px] text-[var(--cream)]/60">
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

      <div className="flex items-center justify-between border-t border-[var(--cream)]/20 pt-1">
        <span className="ch-label text-[9px] text-[var(--cream)]/60">gems in hand</span>
        <span className="ch-numeral text-[10px] text-[var(--cream)]/80">
          {heldTokens} / {maxTokens}
        </span>
      </div>
      <div ref={tokensAnchor} className="flex items-center justify-between gap-1">
        {TOKEN_COLORS.map((c) => (
          <span
            key={c}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--cream-2)]/40 bg-black/10"
          >
            {player.tokens[c] > 0 ? (
              <span className="flex flex-col items-center leading-none">
                <GemImage theme={theme} color={c} size={14} />
                <span className="ch-numeral text-[9px] text-[var(--cream)]">{player.tokens[c]}</span>
              </span>
            ) : (
              <EmptyCell round size={20} />
            )}
          </span>
        ))}
      </div>

      <div className="border-t border-[var(--cream)]/20 pt-1">
        <span className="ch-label text-[9px] text-[var(--cream)]/60">bonuses · cards you own</span>
        <div className="mt-1">
          <BonusColumns player={player} theme={theme} tableauRef={tableauAnchor} />
        </div>
      </div>
    </div>
  );
}
