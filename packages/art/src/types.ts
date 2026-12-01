import type { GemColor, Tier, TokenColor } from "@splendor/engine";

/**
 * A theme pack is pure data — no React, no rendering code — so any client (this one, a
 * future native app, even a terminal renderer) can consume it, and so a new art pass is a
 * new pack rather than a code change. `theme-vector` (this file's sibling) ships first and
 * is good enough to play with; an illustrated pack can replace it later with the same shape.
 */
export interface GemVisual {
  /** Fill colour, as a hex string. */
  readonly fill: string;
  /** Border/highlight colour. */
  readonly accent: string;
  /** A human name for the shape, shown in a legend; the real signal is `path`. */
  readonly shapeName: string;
  /**
   * SVG path data on a 24x24 viewBox, one unique silhouette per colour. This exists so the
   * board reads correctly for colourblind players: every gem is identifiable by shape alone,
   * not only by colour, matching a convention several other digital Splendor implementations
   * already use for the same reason.
   */
  readonly path: string;
}

export interface TierVisual {
  readonly background: string;
  readonly border: string;
  /** Roman numeral shown on the card back / deck stack. */
  readonly label: string;
}

export interface ThemePack {
  readonly id: string;
  readonly name: string;
  readonly gems: Readonly<Record<TokenColor, GemVisual>>;
  readonly tiers: Readonly<Record<Tier, TierVisual>>;
  readonly nobleFrame: { readonly background: string; readonly border: string };
  /** The table the board sits on. */
  readonly boardSurface: string;
  readonly cardFace: string;
}

export type { GemColor, Tier, TokenColor };
