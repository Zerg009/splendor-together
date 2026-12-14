import type { PlayerView } from "@splendor/protocol";
import { useCallback, useEffect, useRef, useState } from "react";
import { useMediaQuery } from "../../lib/hooks.js";

const HOVER_OPEN_MS = 350;
const HOVER_CLOSE_MS = 150;

type OpenSheet = { readonly seat: number; readonly pinned: boolean; readonly focusClose: boolean };

/**
 * The opponent-row details-sheet state machine shared by `PlayerRail` (desktop/narrow rail) and
 * `TabletBoard` (the 2-column opponents grid) - both place `OpponentRow`s and want the same
 * click/hover-peek/keyboard/auto-close behaviour from docs/OPPONENT_ROW_V2.md, just inside a
 * different layout. Pulled out once both needed it rather than duplicated.
 *
 * Returns everything a caller needs to wire up its own rows and render one `DetailsSheet`:
 * `registerRow(seat)` is a ref callback to attach to each row's own DOM node (for the sheet's
 * position and its "a click on the row isn't an outside click" exclusion); `hoverHandlers(seat)`
 * for the row's `onMouseEnter`/`onMouseLeave`; `onRowClick(seat)` for its `onClick`.
 */
export function useOpponentSheet(view: PlayerView, localSelectionActive: boolean) {
  const hoverCapable = useMediaQuery("(hover: hover) and (pointer: fine)");
  const rowNodes = useRef(new Map<number, HTMLElement>());
  const [open, setOpen] = useState<OpenSheet | null>(null);
  const openRef = useRef(open);
  openRef.current = open;

  const hoverCount = useRef(0);
  const openTimer = useRef<number | null>(null);
  const closeTimer = useRef<number | null>(null);
  const clearOpenTimer = useCallback(() => {
    if (openTimer.current !== null) {
      window.clearTimeout(openTimer.current);
      openTimer.current = null;
    }
  }, []);
  const clearCloseTimer = useCallback(() => {
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }, []);
  useEffect(() => clearOpenTimer, [clearOpenTimer]);
  useEffect(() => clearCloseTimer, [clearCloseTimer]);

  const close = useCallback(() => setOpen(null), []);

  const onRowClick = useCallback(
    (seat: number) => (event: { readonly detail: number }) => {
      clearOpenTimer();
      clearCloseTimer();
      setOpen((cur) => (cur !== null && cur.seat === seat ? null : { seat, pinned: true, focusClose: event.detail === 0 }));
    },
    [clearOpenTimer, clearCloseTimer],
  );

  // Hover-peek, hover-capable pointers only (`hoverCapable` - a touch tap still fires
  // mouseenter/mouseleave in some browsers, which would otherwise peek-open on every tap): a
  // 350ms-delayed open while hovering a row, a combined "pointer is over the row or its sheet"
  // count rather than a single-element check, so moving from the row onto the sheet it just
  // opened doesn't read as "left" - only when that count drops to zero does a 150ms close timer
  // start, per docs/OPPONENT_ROW_V2.md.
  //
  // The 350ms delay is only for the *first* peek, when nothing is showing yet. Once a peek is
  // already open and the pointer moves straight onto a different row - the common "browsing the
  // opponents" motion - it switches immediately: a user found the delayed-open guard was also
  // blocking that switch (it only ever opened a *second* row once the first had fully closed,
  // which needed the pointer to leave every row first). A *pinned* (click-opened) sheet is the
  // one exception - hovering other rows never steals it; only its own close button, Esc, or an
  // outside click does.
  const enterHover = useCallback(
    (seat: number) => {
      if (!hoverCapable) return;
      hoverCount.current += 1;
      clearCloseTimer();
      const cur = openRef.current;
      if (cur !== null && cur.pinned) return;
      if (cur !== null && cur.seat === seat) return;
      if (cur !== null) {
        clearOpenTimer();
        setOpen({ seat, pinned: false, focusClose: false });
        return;
      }
      if (openTimer.current !== null) return;
      openTimer.current = window.setTimeout(() => {
        openTimer.current = null;
        setOpen({ seat, pinned: false, focusClose: false });
      }, HOVER_OPEN_MS);
    },
    [hoverCapable, clearCloseTimer, clearOpenTimer],
  );
  const leaveHover = useCallback(() => {
    if (!hoverCapable) return;
    hoverCount.current = Math.max(0, hoverCount.current - 1);
    if (hoverCount.current > 0) return;
    clearOpenTimer();
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = null;
      setOpen((cur) => (cur !== null && !cur.pinned ? null : cur));
    }, HOVER_CLOSE_MS);
  }, [hoverCapable, clearOpenTimer]);

  const hoverHandlers = useCallback(
    (seat: number) => ({ onMouseEnter: () => enterHover(seat), onMouseLeave: leaveHover }),
    [enterHover, leaveHover],
  );

  const registerRow = useCallback(
    (seat: number) => (node: HTMLElement | null) => {
      if (node === null) rowNodes.current.delete(seat);
      else rowNodes.current.set(seat, node);
    },
    [],
  );

  // Auto-close: the open seat's turn ends, or the local player starts picking a card/deck.
  //
  // "The open seat's turn ends" is a transition, not a standing condition - it must NOT read as
  // "close whenever the open seat isn't the active one," which would make it impossible to ever
  // open a non-active opponent's sheet at all (closing it again the very next render). Tracking
  // the previously-active seat and only closing when *that* seat is the one whose sheet is open
  // is what actually means "their turn just ended."
  const prevActive = useRef(view.active);
  useEffect(() => {
    if (prevActive.current !== view.active) {
      setOpen((cur) => (cur !== null && cur.seat === prevActive.current ? null : cur));
      prevActive.current = view.active;
    }
  }, [view.active]);
  useEffect(() => {
    if (localSelectionActive) setOpen(null);
  }, [localSelectionActive]);

  // The anchor rect is read fresh each render (a plain DOM read, not a mutation) so it tracks
  // the row's real position; a resize can move it without any other render happening, so this
  // tick forces one.
  const [, forceTick] = useState(0);
  useEffect(() => {
    function onResize(): void {
      forceTick((n) => n + 1);
    }
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const openPlayer = open === null ? undefined : view.players.find((p) => p.seat === open.seat);
  const openNode = open === null ? null : (rowNodes.current.get(open.seat) ?? null);
  const anchorRect = openNode?.getBoundingClientRect() ?? null;

  return {
    open,
    openPlayer,
    openNode,
    anchorRect,
    close,
    onRowClick,
    hoverHandlers,
    registerRow,
    sheetHoverHandlers: { onMouseEnter: () => open !== null && enterHover(open.seat), onMouseLeave: leaveHover },
  } as const;
}
