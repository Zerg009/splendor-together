import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import type { GameStore } from "./store.js";

export function useGameState(store: GameStore) {
  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}

/**
 * Whether `query` currently matches, kept live across resizes via `useSyncExternalStore` rather
 * than a `resize` listener + `useState` - the same subscribe/snapshot shape `useGameState` above
 * already uses, and it sidesteps the "subscribe after the first paint" tearing issue a manual
 * effect-based version would have.
 *
 * Specs/01-03 (Design_Details): the board has exactly one structural breakpoint, 1600px wide,
 * where the action panel moves between the rail and a dock in the baize (see Board.tsx's
 * `docked`) - this is what evaluates it.
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
  );
}

/**
 * An element's own live content-box width, for the rare layout that needs an actual measured
 * pixel number rather than a CSS length - `BonusColumns` (YourSeat.tsx) stacks owned-card
 * thumbnails with an absolute `top: i * strip` offset per card, which has to be computed in JS
 * ahead of render; a CSS container query (the `cqw`/`cqh` approach `.dev-card`/`.noble-tile` use)
 * can't feed that math; a `ResizeObserver` can.
 *
 * Returns a ref callback to attach to the element plus its current width (0 before the first
 * measurement). A callback ref rather than `useRef`+`useEffect` so it keeps working if the
 * element mounts/unmounts/remounts, and so it can be composed with another ref the same node
 * also needs (a flight anchor, say) by just calling both callbacks on the same node.
 */
export function useElementWidth(): readonly [(node: HTMLElement | null) => void, number] {
  const [width, setWidth] = useState(0);
  const observer = useRef<ResizeObserver | null>(null);
  const ref = useCallback((node: HTMLElement | null) => {
    observer.current?.disconnect();
    observer.current = null;
    if (node === null) return;
    setWidth(node.getBoundingClientRect().width);
    const ro = new ResizeObserver(([entry]) => {
      if (entry !== undefined) setWidth(entry.contentRect.width);
    });
    ro.observe(node);
    observer.current = ro;
  }, []);
  return [ref, width] as const;
}
