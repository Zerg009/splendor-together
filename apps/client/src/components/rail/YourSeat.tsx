import type { ThemePack } from "@splendor/art";
import { cardById } from "@splendor/engine";
import type { RedactedLogEntry, RedactedPlayer } from "@splendor/protocol";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useAnchor } from "../../lib/anchors.js";
import { cardArtUrl } from "../../lib/artPack.js";
import { anchors } from "../../lib/flight.js";
import { DevCard } from "../DevCard.js";
import { DetailsSheet } from "./DetailsSheet.js";
import { ProgressRing } from "./SeatPieces.js";
import { SeatLedger, type SeatPay } from "./SeatLedger.js";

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
  k,
  buyableReservedIds,
  selectedReservedId,
  onSelectReserved,
}: {
  readonly player: RedactedPlayer;
  readonly theme: ThemePack;
  readonly maxReserved: number;
  readonly reserveRef: (node: HTMLElement | null) => void;
  readonly k: number;
  readonly buyableReservedIds: ReadonlySet<string>;
  readonly selectedReservedId: string | null;
  readonly onSelectReserved: (cardId: string) => void;
}) {
  const [preview, setPreview] = useState<string | null>(null);
  const mine = player.reserved.flatMap((r) => (r.hidden ? [] : [r.cardId]));

  return (
    <div ref={reserveRef} className="relative flex justify-end" style={{ gap: Math.round(5 * k) }}>
      {Array.from({ length: maxReserved }, (_, i) => {
        const cardId = mine[i];
        if (cardId === undefined) {
          return (
            <span
              key={`empty-${i}`}
              aria-hidden="true"
              className="block shrink-0 rounded border border-dashed border-[var(--cream)]/30"
              style={{ aspectRatio: "7 / 10", width: Math.round(MAX_RESERVED_CARD_W * k) }}
            />
          );
        }
        return (
          <div
            key={cardId}
            className="shrink-0"
            style={{ aspectRatio: "7 / 10", width: Math.round(MAX_RESERVED_CARD_W * k) }}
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
 * Your own seat (docs/YOUR_SEAT_V2.md): a header (prestige ring, name, reserved slots) over a
 * `SeatLedger` - one paper tile per colour for cards owned, one coin per colour for gems in hand,
 * and a "=" row of what you can pay. A fixed height at any card count: the old version stacked
 * owned cards per colour and grew until the rail scrolled. Per-colour detail lives in the same
 * floating `DetailsSheet` the opponent rows use, opened from the "details" button.
 *
 * Claims all three of this seat's flight anchors itself (`tokens`, `tableau`, `reserve`).
 * `pay` is the payment preview for a card selected to buy (null otherwise).
 */
export function YourSeat({
  player,
  name,
  theme,
  k = 1,
  log,
  pay,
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
  /** The rail's own scale (1 at a 420px rail); tablet and phone use 1. */
  readonly k?: number;
  readonly log: readonly RedactedLogEntry[];
  readonly pay: SeatPay | null;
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

  const [detailsOpen, setDetailsOpen] = useState(false);
  const seatRef = useRef<HTMLDivElement>(null);
  const detailsBtn = useRef<HTMLButtonElement | null>(null);

  return (
    <div
      ref={seatRef}
      className={`player-seat leather-panel flex min-h-0 flex-col rounded-lg transition ${isActive ? "leather-panel--active" : ""}`}
      style={{ gap: Math.round(12 * k), padding: `${Math.round(16 * k)}px ${Math.round(16 * k)}px ${Math.round(14 * k)}px` }}
    >
      <div className="flex shrink-0 items-center" style={{ gap: Math.round(12 * k) }}>
        <ProgressRing value={player.points} target={targetPoints} size={Math.round(64 * k)} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="ch-heading text-[var(--cream)]" style={{ fontSize: Math.round(22 * k), fontWeight: 800, lineHeight: 1 }}>
            {name} <span className="ch-label text-[var(--gilt-hi)]" style={{ fontSize: Math.max(10, Math.round(12 * k)) }}>you</span>
          </span>
          <span className="ch-body text-[var(--cream-2)]" style={{ fontSize: Math.max(11, Math.round(13.5 * k)) }}>
            {player.purchased.length} card{player.purchased.length === 1 ? "" : "s"} · {player.nobles.length} noble
            {player.nobles.length === 1 ? "" : "s"}
          </span>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span className="ch-label text-[var(--cream)]/70" style={{ fontSize: Math.max(10, Math.round(11 * k)) }}>
            reserved {player.reserved.length} / {maxReserved}
          </span>
          <ReservedSlots
            player={player}
            theme={theme}
            maxReserved={maxReserved}
            reserveRef={reserveAnchor}
            k={k}
            buyableReservedIds={buyableReservedIds}
            selectedReservedId={selectedReservedId}
            onSelectReserved={onSelectReserved}
          />
        </div>
      </div>

      <div className="h-px shrink-0 bg-[var(--cream)]/15" />

      <SeatLedger
        player={player}
        theme={theme}
        k={k}
        maxTokens={maxTokens}
        pay={pay}
        tokensRef={tokensAnchor}
        tableauRef={tableauAnchor}
        detailsRef={(node) => {
          detailsBtn.current = node;
        }}
        onDetails={() => setDetailsOpen((o) => !o)}
        detailsOpen={detailsOpen}
      />

      {/* Portalled to the body: the seat's own panel/pulse styling creates a containing block,
          which would turn the sheet's `position: fixed` into "fixed to the seat" and clip it. */}
      {detailsOpen && seatRef.current !== null && createPortal(
        <DetailsSheet
          self
          player={player}
          name={name}
          theme={theme}
          k={k}
          log={log}
          anchor={seatRef.current.getBoundingClientRect()}
          excludeNode={detailsBtn.current}
          focusCloseOnMount={false}
          onClose={() => setDetailsOpen(false)}
          onMouseEnter={() => undefined}
          onMouseLeave={() => undefined}
        />,
        document.body,
      )}
    </div>
  );
}
