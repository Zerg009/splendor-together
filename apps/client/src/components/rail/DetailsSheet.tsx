import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, TOKEN_COLORS, cardById, nobleById } from "@splendor/engine";
import type { RedactedLogEntry, RedactedPlayer } from "@splendor/protocol";
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useMediaQuery } from "../../lib/hooks.js";
import { gemsForAction, lastActionFor } from "../../lib/lastTurn.js";
import { describeAction } from "../../lib/logPhrases.js";
import { seatColour } from "../../lib/seatColour.js";
import { GemIcon } from "../GemIcon.js";
import { HiddenReservedCard } from "../DevCard.js";
import { CardTile } from "./CardTile.js";
import { GemCoin } from "./GemCoin.js";
import { WaxSeal } from "./SeatPieces.js";

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
// Matches `Board.tsx`'s `isPhone` (<768px), so the bottom-sheet variant is used exactly where the
// phone board is - the old 600px cutoff left 601-767px phones with the desktop floating card.
const PHONE_QUERY = "(max-width: 767px)";

function CardGlyph({ height }: { readonly height: number }) {
  return (
    <span
      aria-hidden="true"
      title="cards"
      className="box-border inline-block rounded-[2px]"
      style={{
        width: height * 0.62,
        height,
        background: "linear-gradient(180deg,#fffaf0,#e7d8b3)",
        borderBottom: "2px solid var(--gilt-dk)",
        boxShadow: "0 0 0 1px rgba(42,27,16,.55)",
      }}
    />
  );
}

function CoinGlyph({ diameter }: { readonly diameter: number }) {
  return (
    <span
      aria-hidden="true"
      title="gems"
      className="box-border inline-block rounded-full"
      style={{ width: diameter, height: diameter, background: "radial-gradient(circle at 35% 30%, #f6dc92, var(--gilt-dk))", boxShadow: "0 0 0 1px rgba(245,236,214,.7)" }}
    />
  );
}

/**
 * The opponent row's details sheet - docs/OPPONENT_ROW_V2.md. One table row per colour: the
 * cards owned (kept as a permanent discount) beside the gems in hand (spendable), and what the
 * two add up to - "can pay" - which is the number that actually answers "could they afford X."
 *
 * Floating (desktop/tablet): a notched parchment card positioned by the caller next to the row
 * that opened it. Phone (`PHONE_QUERY`): a bottom sheet with a dimmed backdrop and a drag-handle
 * bar instead, same content. Both share this component - only the outer shell differs - so the
 * content never drifts out of sync between the two.
 */
export function DetailsSheet({
  self = false,
  player,
  name,
  theme,
  k,
  log,
  anchor,
  excludeNode,
  focusCloseOnMount,
  onClose,
  onMouseEnter,
  onMouseLeave,
}: {
  /** Your own seat (docs/YOUR_SEAT_V2.md): same sheet, but the reserved footer reads "in your seat". */
  readonly self?: boolean;
  readonly player: RedactedPlayer;
  readonly name: string;
  readonly theme: ThemePack;
  readonly k: number;
  readonly log: readonly RedactedLogEntry[];
  /** The opening row's own rect, in viewport coordinates - ignored on phone. */
  readonly anchor: DOMRect;
  /**
   * The opening row's own button element - a click on it is not an "outside" click, it's the
   * row's own toggle-closed. Without this exclusion, a click that reopens the very row whose
   * sheet is already open would be seen as "outside" first (mousedown fires before the row's own
   * click handler) and close it, which the row's click handler would then immediately reopen -
   * a fresh re-open instead of the toggle-closed the user actually clicked for.
   */
  readonly excludeNode: HTMLElement | null;
  readonly focusCloseOnMount: boolean;
  readonly onClose: () => void;
  readonly onMouseEnter: () => void;
  readonly onMouseLeave: () => void;
}) {
  const phone = useMediaQuery(PHONE_QUERY);
  const rootRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const floatingRef = useRef<HTMLDivElement>(null);
  // Starts at the row's own top; the layout effect below nudges it up if the sheet's real
  // (content-dependent) height would run it past the bottom of the viewport. Two passes rather
  // than one because the height isn't known until this renders once - "shift it up to fit"
  // (docs/OPPONENT_ROW_V2.md) can't be computed from the anchor rect alone.
  const [top, setTop] = useState(() => Math.max(8, anchor.top));

  useLayoutEffect(() => {
    const node = floatingRef.current;
    if (node === null) return;
    const h = node.getBoundingClientRect().height;
    const maxTop = window.innerHeight - 8 - h;
    setTop(Math.max(8, Math.min(anchor.top, maxTop)));
    // `anchor` is a fresh DOMRect each render (the caller re-measures it), so depend on its
    // primitive fields rather than the object identity.
  }, [anchor.top, anchor.left]);

  useEffect(() => {
    if (focusCloseOnMount) closeRef.current?.focus();
  }, [focusCloseOnMount]);

  // Escape is document-level, not scoped to the sheet's own node: a mouse-opened sheet doesn't
  // move focus anywhere (only a keyboard open does, via `focusCloseOnMount`), so focus is very
  // often still on the row button (or nowhere in particular) while the sheet is open - a
  // keydown listener attached to the sheet's own subtree would never see that Escape at all,
  // since the event only bubbles through whatever element actually has focus.
  useEffect(() => {
    function onDocKeyDown(e: KeyboardEvent): void {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        // docs/OPPONENT_ROW_V2.md: "Esc closes and returns focus to the row" - unlike a plain
        // outside-click close, which leaves focus wherever it already was. `excludeNode` is the
        // row's wrapper div (see `PlayerRail`/`TabletBoard`), not focusable itself - the actual
        // `<button>` inside it is.
        (excludeNode instanceof HTMLButtonElement ? excludeNode : excludeNode?.querySelector<HTMLElement>("button"))?.focus();
      }
    }
    document.addEventListener("keydown", onDocKeyDown);
    return () => document.removeEventListener("keydown", onDocKeyDown);
  }, [onClose, excludeNode]);

  useEffect(() => {
    const node = rootRef.current;
    if (node === null) return;

    function onKeyDown(e: KeyboardEvent): void {
      if (e.key !== "Tab" || node === null) return;
      const focusable = Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (focusable.length === 0) return;
      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    node.addEventListener("keydown", onKeyDown);
    return () => node.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  useEffect(() => {
    function onMouseDown(e: MouseEvent): void {
      const target = e.target as Node;
      const node = rootRef.current;
      if (node !== null && node.contains(target)) return;
      if (excludeNode !== null && excludeNode.contains(target)) return;
      onClose();
    }
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [excludeNode, onClose]);

  const purchased = player.purchased.map(cardById);
  const cardsByColour = new Map<string, { n: number; pts: number }>();
  for (const c of GEM_COLORS) cardsByColour.set(c, { n: player.bonuses[c], pts: 0 });
  for (const card of purchased) {
    const row = cardsByColour.get(card.bonus);
    if (row !== undefined) row.pts += card.points;
  }
  const cardPrestige = [...cardsByColour.values()].reduce((n, r) => n + r.pts, 0);
  const nobles = player.nobles.map(nobleById);
  const noblePrestige = nobles.reduce((n, nb) => n + nb.points, 0);

  const last = lastActionFor(log, player.seat);
  const lastText = last === null ? null : describeAction(last);
  const lastGems = last === null ? [] : gemsForAction(last);

  const tw = Math.round(26 * k);
  const th = Math.round(32 * k);
  const cd = Math.round(24 * k);
  const fs = (px: number): number => Math.max(10, Math.round(px * k));

  const content = (
    <div role="dialog" aria-label={`${name} details`} ref={rootRef} className="flex flex-col" style={{ gap: Math.round(12 * k) }}>
      <div className="flex items-center" style={{ gap: Math.round(10 * k) }}>
        <WaxSeal name={name} colour={seatColour(player.seat)} size={Math.round(30 * k)} />
        <div className="flex flex-1 flex-col" style={{ gap: 3 }}>
          <span className="ch-heading text-[var(--ink)]" style={{ fontSize: fs(20), fontWeight: 800 }}>
            {name}
          </span>
          <span className="ch-body text-[var(--ink-2)]" style={{ fontSize: fs(13) }}>
            {player.points} prestige = {cardPrestige} from cards + {noblePrestige} from nobles
          </span>
        </div>
        <button
          ref={closeRef}
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="ch-heading grid shrink-0 cursor-pointer place-items-center rounded-[8px] transition hover:bg-[var(--ink)]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--gilt-dk)]"
          style={{ width: Math.max(36, Math.round(36 * k)), height: Math.max(36, Math.round(36 * k)), boxShadow: "inset 0 0 0 1px rgba(122,90,34,.45)", color: "var(--ink)" }}
        >
          ×
        </button>
      </div>

      <div
        className="grid items-center"
        style={{ gridTemplateColumns: `${Math.round(24 * k)}px 1fr auto ${Math.round(62 * k)}px`, columnGap: Math.round(14 * k), rowGap: Math.round(6 * k) }}
      >
        <span />
        <span className="ch-label flex items-center gap-[5px] text-[var(--ink-2)]" style={{ fontSize: fs(11) }}>
          <CardGlyph height={Math.round(12 * k)} />
          cards · keep
        </span>
        <span className="ch-label flex items-center gap-[5px] text-[var(--ink-2)]" style={{ fontSize: fs(11) }}>
          <CoinGlyph diameter={Math.round(10 * k)} />
          gems · spend
        </span>
        <span className="ch-label text-[var(--ink-2)]" style={{ fontSize: fs(11) }}>
          can pay
        </span>

        {TOKEN_COLORS.map((g) => {
          const t = player.tokens[g];
          if (g === "gold") {
            return (
              <Fragment key={g}>
                <span className="grid place-items-center">
                  <GemIcon theme={theme} color={g} size={Math.round(20 * k)} />
                </span>
                <span className="ch-body italic text-[var(--ink-2)]" style={{ fontSize: fs(13) }}>
                  no gold cards
                </span>
                <span className="flex items-center">
                  <span
                    style={{
                      padding: Math.round(3 * k),
                      borderRadius: Math.round(16 * k),
                      background: "linear-gradient(180deg,#1f0f08,#341c10)",
                      boxShadow: "inset 0 2px 5px rgba(0,0,0,.8), inset 0 0 0 1px rgba(0,0,0,.6), 0 0 0 1px rgba(122,90,34,.7), 0 1px 0 rgba(255,240,200,.4)",
                    }}
                  >
                    <GemCoin color={g} count={t} diameter={cd} />
                  </span>
                </span>
                <span className="ch-body font-bold text-[var(--ink-2)]" style={{ fontSize: fs(14) }}>
                  +{t} wild
                </span>
              </Fragment>
            );
          }
          const row = cardsByColour.get(g)!;
          return (
            <Fragment key={g}>
              <span className="grid place-items-center">
                <GemIcon theme={theme} color={g} size={Math.round(20 * k)} />
              </span>
              <span className="flex items-center" style={{ gap: Math.round(8 * k) }}>
                <CardTile theme={theme} color={g} count={row.n} width={tw} height={th} />
                {row.pts > 0 && (
                  <span className="ch-body text-[var(--ink-2)]" style={{ fontSize: fs(13) }}>
                    {row.pts} prestige
                  </span>
                )}
              </span>
              <span className="flex items-center">
                <span
                  style={{
                    padding: Math.round(3 * k),
                    borderRadius: Math.round(16 * k),
                    background: "linear-gradient(180deg,#1f0f08,#341c10)",
                    boxShadow: "inset 0 2px 5px rgba(0,0,0,.8), inset 0 0 0 1px rgba(0,0,0,.6), 0 0 0 1px rgba(122,90,34,.7), 0 1px 0 rgba(255,240,200,.4)",
                  }}
                >
                  <GemCoin color={g} count={t} diameter={cd} />
                </span>
              </span>
              <span className="ch-numeral text-[var(--ink)]" style={{ fontSize: fs(22) }}>
                {row.n + t}
              </span>
            </Fragment>
          );
        })}
      </div>

      <div className="flex items-end" style={{ gap: Math.round(16 * k), paddingTop: Math.round(10 * k), borderTop: "1px solid rgba(122,90,34,.3)" }}>
        <div className="flex flex-col gap-1.5">
          <span className="ch-label text-[var(--ink-2)]" style={{ fontSize: fs(11) }}>
            {self ? "reserved · in your seat" : "reserved · hidden"}
          </span>
          <div className="flex" style={{ gap: Math.round(8 * k) }}>
            {player.reserved.length > 0 ? (
              player.reserved.map((r, i) => (
                <HiddenReservedCard key={i} theme={theme} tier={r.hidden ? r.tier : cardById(r.cardId).tier} width={Math.round(22 * k)} caption />
              ))
            ) : (
              <span className="ch-body text-[var(--ink-2)]" style={{ fontSize: fs(13) }}>
                none
              </span>
            )}
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="ch-label text-[var(--ink-2)]" style={{ fontSize: fs(11) }}>
            nobles
          </span>
          <span className="ch-body text-[var(--ink)]" style={{ fontSize: fs(13) }}>
            {nobles.length > 0 ? `${nobles.length} noble${nobles.length === 1 ? "" : "s"} · ${noblePrestige}` : "no nobles"}
          </span>
        </div>
        {lastText !== null && (
          <div className="ch-body flex-1 italic text-[var(--ink-2)]" style={{ fontSize: fs(13) }}>
            Last turn: {lastText}
            {lastGems.map((c, i) => (
              <GemIcon key={`${c}-${i}`} theme={theme} color={c} size={fs(14)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );

  if (phone) {
    return (
      <div
        className="fixed inset-0"
        style={{ zIndex: 60, background: "rgba(12,6,3,.55)" }}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          className="parchment-surface flex flex-col"
          style={{
            // Inline, not Tailwind's `absolute`: `.parchment-surface` sets `position: relative`
            // at the same specificity and wins, which pinned this sheet to the top of the screen.
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
            padding: "10px 16px 16px",
            boxShadow: "0 0 0 1px rgba(122,90,34,.6), inset 0 0 0 3px rgba(255,250,236,.45), 0 -18px 40px rgba(0,0,0,.5)",
            maxHeight: "85vh",
            overflowY: "auto",
            animation: "sheet-slide-up 0.16s ease-out",
          }}
        >
          <span aria-hidden="true" className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--ink)]/25" />
          {content}
        </div>
      </div>
    );
  }

  const width = Math.round(400 * k);
  let left = anchor.left - 14 - width;
  if (left < 8) left = 8;

  return (
    <div
      ref={floatingRef}
      className="fixed"
      style={{ zIndex: 60, top, left, width, animation: "sheet-slide-in 0.16s ease-out" }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <div
        className="parchment-surface relative"
        style={{
          borderRadius: 12,
          padding: `${Math.round(14 * k)}px ${Math.round(16 * k)}px`,
          boxShadow: "0 0 0 1px rgba(122,90,34,.6), inset 0 0 0 3px rgba(255,250,236,.45), 0 18px 40px rgba(0,0,0,.65), 0 0 0 2px var(--gilt-hi)",
        }}
      >
        <span
          aria-hidden="true"
          className="absolute"
          style={{ right: -9, top: 28, width: 16, height: 16, transform: "rotate(45deg)", background: "#f1e5c9", boxShadow: "1px -1px 0 0 rgba(122,90,34,.6)" }}
        />
        {content}
      </div>
    </div>
  );
}
