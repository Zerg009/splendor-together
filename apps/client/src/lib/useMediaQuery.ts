import { useCallback, useSyncExternalStore } from "react";

/**
 * Subscribe to a CSS media query from React.
 *
 * Used for layout decisions that genuinely cannot be made in CSS. The board would rather move
 * the nobles between the top strip and the left column with a media query and two copies in
 * the markup, but a hidden copy still mounts, and both copies would register the same flight
 * anchor name (`anchors.noble(id)`) in a `Map` keyed by that string - the second mount wins
 * silently and nobles then fly from wherever the hidden copy happens to be. One copy, placed
 * by JavaScript, is the only version of this that is actually correct.
 *
 * `useSyncExternalStore` rather than `useState` + an effect: it is the same pattern the game
 * store already uses, and it gets the first render right instead of flashing the wrong layout.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (typeof window === "undefined") return () => undefined;
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query],
  );

  const getSnapshot = useCallback(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia(query).matches;
  }, [query]);

  // Server snapshot: assume the compact layout, which is the safe one to render first.
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
