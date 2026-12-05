import { useSyncExternalStore } from "react";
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
