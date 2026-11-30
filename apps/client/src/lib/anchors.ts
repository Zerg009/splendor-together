import { createContext, useCallback, useContext } from "react";

/**
 * A name-to-position index for the board, so an animation can start from where something *was*
 * after it has already left the DOM.
 *
 * The registry keeps two things: the live element for every mounted anchor, and a snapshot of
 * where every anchor sat as of the last board update. A flight reads its origin from the
 * snapshot (taken before the update it is animating) and its destination from the live
 * element - which is why a bought card can fly out of a slot it no longer occupies.
 *
 * Positions are viewport-relative centres, and the flight layer is `position: fixed`, so they
 * are usable as coordinates without further conversion.
 */

export interface Spot {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

function spotOf(node: HTMLElement): Spot {
  const r = node.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
}

export class AnchorRegistry {
  private readonly nodes = new Map<string, HTMLElement>();
  private remembered = new Map<string, Spot>();

  register(key: string, node: HTMLElement | null): void {
    if (node === null) this.nodes.delete(key);
    else this.nodes.set(key, node);
  }

  /** Where the anchor is now, or null when it is not on screen. */
  live(key: string): Spot | null {
    const node = this.nodes.get(key);
    return node === undefined ? null : spotOf(node);
  }

  /** Where the anchor was at the last snapshot, i.e. before the update being animated. */
  past(key: string): Spot | null {
    return this.remembered.get(key) ?? null;
  }

  /**
   * Re-measure every mounted anchor. Called once per board update (and on resize), not per
   * render, both to keep the forced layout off the hot path and because the snapshot has to
   * stay one update behind to be useful.
   */
  snapshot(): void {
    const next = new Map<string, Spot>();
    for (const [key, node] of this.nodes) {
      if (node.isConnected) next.set(key, spotOf(node));
    }
    this.remembered = next;
  }
}

const AnchorContext = createContext<AnchorRegistry | null>(null);
export const AnchorProvider = AnchorContext.Provider;

/**
 * A ref callback keeping `key`'s element registered. A `undefined` key opts out, so a
 * component that also appears outside the board (`NobleTile` in the noble-choice modal) needs
 * no special casing - and, more importantly, cannot claim an anchor name the board is using.
 */
export function useAnchor(key: string | undefined): (node: HTMLElement | null) => void {
  const registry = useContext(AnchorContext);
  return useCallback(
    (node: HTMLElement | null) => {
      if (registry === null || key === undefined) return;
      registry.register(key, node);
    },
    [registry, key],
  );
}
