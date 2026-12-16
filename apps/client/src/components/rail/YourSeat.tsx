import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, TOKEN_COLORS, cardById } from "@splendor/engine";
import type { RedactedPlayer } from "@splendor/protocol";
import { useState } from "react";
import { useAnchor } from "../../lib/anchors.js";
import { cardArtUrl } from "../../lib/artPack.js";
import { anchors } from "../../lib/flight.js";
import { DevCard } from "../DevCard.js";
import { GemImage } from "../GemIcon.js";
import { CardTile } from "./CardTile.js";
import { EmptyCell, ProgressRing } from "./SeatPieces.js";

/**
 * `exactOptionalPropertyTypes` forbids handing an optional prop an explicit `undefined`, so a
 * card with no illustration has to omit it rather than pass nothing.
 */
function artProp(url: string | undefined): { readonly artUrl?: string } {
  return url === undefined ? {} : { artUrl: url };
}

/** Ceiling on a reserved slot's own width: unlike the bonus chips below (which only ever show a
 *  colour and a count, nothing that needs room to grow), a reserved slot's whole job of showing
 *  the actual card is already covered by its own hover/focus preview below, so there's nothing
 *  lost by keeping the row itself compact. */
const MAX_RESERVED_CARD_W = 40;

/**
 * Your reserved cards as `maxReserved` slots side by side, each stretched to share the row's
 * full width evenly (`flex-1` plus the card's own 7:10 ratio deriving height from that) rather
 * than a small fixed size - a user found a small fixed size left most of the row's own width
 * empty, when reserved cards - capped at `maxReserved`, so there's no density problem to solve
 * here - can simply be as large as the row lets them be. Filled ones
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
              style={{ aspectRatio: "7 / 10", maxWidth: MAX_RESERVED_CARD_W }}
            />
          );
        }
        return (
          <div
            key={cardId}
            className="flex-1"
            style={{ aspectRatio: "7 / 10", maxWidth: MAX_RESERVED_CARD_W }}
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
 * Your own seat in the rail - the expanded density: a progress ring toward the target prestige,
 * your reserved slots, your gems in hand (all six colours, always), and your bonuses as one
 * `CardTile` chip per colour - the same component, and the same plain colour-and-count treatment,
 * `Ledger.tsx` already draws for every opponent. This replaced an earlier version that stacked
 * the actual owned cards into columns (one per colour, overflowing into siblings past 7 deep):
 * a genuinely unbounded shape - up to ~90 owned cards possible - that kept growing the seat's own
 * height with no ceiling, which is what tripped the internal scrollbar a user kept hitting even
 * after the surrounding rows were made `shrink-0` (see this file's own history before this
 * comment, in git blame, for the sizing-math attempts that still couldn't avoid it). A fixed-size
 * chip sidesteps the problem rather than chasing ever-smaller stacking math: `player.bonuses[c]`
 * is already the exact count that mattered, and the count is all a `CardTile` ever needed.
 *
 * Claims all three of this seat's flight anchors itself (`tokens`, `tableau`, `reserve`),
 * passing ref callbacks down to `ReservedSlots` rather than letting it claim its own.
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
      // The wrapper in `PlayerRail.tsx` lets this seat shrink below its natural content height
      // when the action panel below needs the room (see that file's own comment). Every row here
      // is `shrink-0` and none of them grow with how much you own (bonuses are a fixed-size chip
      // per colour, not a stack of the actual cards - see this component's own docblock), so the
      // whole seat now has a fixed, bounded natural height instead of needing to scroll internally.
      className={`player-seat leather-panel flex h-full min-h-0 flex-col gap-3 rounded-lg p-3 transition ${
        isActive ? "leather-panel--active" : ""
      }`}
    >
      <div className="flex shrink-0 items-start justify-between gap-3">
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

      <div className="flex shrink-0 items-center justify-between border-t border-[var(--cream)]/20 pt-2">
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
      <div ref={tokensAnchor} className="flex shrink-0 items-center justify-between gap-1">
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

      <div className="flex shrink-0 flex-col gap-1 border-t border-[var(--cream)]/20 pt-2">
        <span className="ch-label text-[10px] text-[var(--cream)]/60">bonuses · cards you own</span>
        <div ref={tableauAnchor} className="flex items-center justify-between gap-1">
          {GEM_COLORS.map((c) => (
            <CardTile key={c} theme={theme} color={c} count={player.bonuses[c]} width={44} height={52} />
          ))}
        </div>
      </div>
    </div>
  );
}
