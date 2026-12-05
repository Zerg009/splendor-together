import { GEM_COLORS, type Card, type GemColor, type Phase, effectiveCost } from "@splendor/engine";
import type { LegalActions } from "@splendor/engine";
import type { RedactedPlayer } from "@splendor/protocol";

/**
 * Pure helpers behind the action prompt and the card affordance states. Kept free of React and
 * of the full `PlayerView` so they can be unit-tested in plain node, the same way
 * `resolveServerUrl` (serverUrl.ts) and `withRoomParam` (clipboard.ts) are.
 */

export type GemShortfall = Partial<Record<GemColor, number>>;

export interface Shortfall {
  /** Gems still needed per colour, before gold is applied - what the UI badge shows. */
  readonly byColor: GemShortfall;
  /** How many tokens short the player still is once their gold is spent. Always >= 1. */
  readonly total: number;
}

/**
 * Whether `player` could buy `card` right now. Needed separately from `legalActions.purchase`
 * because the server only populates legal actions for the *active* seat, yet the board still
 * shows affordability while an opponent is playing so you can plan your next move.
 */
export function canAfford(card: Card, player: RedactedPlayer): boolean {
  return missingGems(card, player) === null;
}

/** The gems `player` still lacks for `card`, or null when they can already afford it. */
export function missingGems(card: Card, player: RedactedPlayer): Shortfall | null {
  const need = effectiveCost(card, player.bonuses);
  const byColor: GemShortfall = {};
  let shortfall = 0;

  for (const colour of GEM_COLORS) {
    const missing = Math.max(0, need[colour] - player.tokens[colour]);
    if (missing > 0) {
      byColor[colour] = missing;
      shortfall += missing;
    }
  }

  const afterGold = shortfall - player.tokens.gold;
  if (afterGold <= 0) return null;
  return { byColor, total: afterGold };
}

export type PromptTone = "idle" | "yours" | "urgent";

/** What kind of action a `TurnOption` describes - lets the UI pick an icon without parsing text. */
export type TurnOptionKind = "buy" | "takeDifferent" | "takeTwo" | "reserve" | "pass";

export interface TurnOption {
  readonly kind: TurnOptionKind;
  /** The bold lead phrase, e.g. "Buy a card". */
  readonly label: string;
  /** The lighter trailing clause after it, e.g. "6 are within reach" - absent when the option
   *  needs no further detail (`take 2 of one colour`, `pass`). */
  readonly detail?: string;
  /** Which gem colours this option actually involves, for `takeDifferent`/`takeTwo` only - the
   *  UI draws these as the bullet's own icon instead of a generic one, so "ruby is out" reads
   *  against the exact colours you could actually take. */
  readonly colors?: readonly GemColor[];
}

export interface TurnPrompt {
  readonly headline: string;
  /** The things this player may actually do. Empty when it isn't their turn. */
  readonly options: readonly TurnOption[];
  /** Explains a *missing* option, e.g. why nothing can be bought. */
  readonly hint?: string;
  /** Who the turn passes to next, shown only alongside "Your turn" - naming who's waiting is
   *  not useful in any of the other tones. */
  readonly passesTo?: string;
  readonly tone: PromptTone;
}

/** Exactly what `describeTurn` reads - narrower than `PlayerView`, so tests stay small. */
export interface TurnContext {
  readonly seat: number;
  readonly active: number;
  readonly phase: Phase;
  readonly legalActions: LegalActions;
  readonly reservedCount: number;
  readonly maxReserved: number;
  readonly playerCount: number;
}

/**
 * Builds the sentence shown above the board. Every option comes straight from `legalActions`,
 * so an action the rules don't currently allow is never offered - if the player can't afford
 * anything, buying simply isn't mentioned, and the hint says why.
 */
export function describeTurn(ctx: TurnContext, names: readonly string[]): TurnPrompt {
  const nameOf = (seat: number): string => names[seat] ?? `Seat ${seat}`;

  if (ctx.phase === "finished") {
    return { headline: "Game over", options: [], tone: "idle" };
  }

  if (ctx.seat !== ctx.active) {
    return { headline: `Waiting for ${nameOf(ctx.active)}…`, options: [], tone: "idle" };
  }

  const legal = ctx.legalActions;

  if (ctx.phase === "discarding") {
    const n = legal.mustDiscard;
    return {
      headline: `Too many tokens — discard ${n}`,
      options: [],
      hint: "You may hold at most 10 tokens at the end of your turn.",
      tone: "urgent",
    };
  }

  if (ctx.phase === "choosingNoble") {
    return {
      headline: "Choose which noble visits you",
      options: [],
      hint: "Two nobles qualify, but only one may visit per turn.",
      tone: "urgent",
    };
  }

  const options: TurnOption[] = [];

  if (legal.purchase.length > 0) {
    options.push(
      legal.purchase.length === 1
        ? { kind: "buy", label: "buy a card" }
        : { kind: "buy", label: "buy a card", detail: `${legal.purchase.length} affordable` },
    );
  }

  const takeCombo = legal.takeDifferent[0];
  const takeSize = takeCombo?.length ?? 0;
  if (takeCombo !== undefined && takeSize > 0) {
    const label = takeSize === 1 ? "take 1 gem" : `take ${takeSize} different gems`;
    // Only worth naming which colours are out when the full three-different take is still on
    // the table - a short take (one or two colours) already says "the bank is thin" on its own,
    // so spelling out every other missing colour on top of that would just be noise.
    const missing = takeSize === 3 ? GEM_COLORS.filter((c) => !legal.takeDifferent.some((combo) => combo.includes(c))) : [];
    const detail = missing.length > 0 ? `${missing.join(", ")} ${missing.length === 1 ? "is" : "are"} out` : undefined;
    options.push({ kind: "takeDifferent", label, ...(detail !== undefined ? { detail } : {}), colors: takeCombo });
  }
  if (legal.takeTwo.length > 0) {
    options.push({ kind: "takeTwo", label: "take 2 of one colour", colors: legal.takeTwo });
  }
  if (legal.reserve.length > 0) {
    const free = ctx.maxReserved - ctx.reservedCount;
    options.push({ kind: "reserve", label: "reserve any card or deck", detail: `${free} slot${free === 1 ? "" : "s"} free` });
  }
  if (legal.canPass) options.push({ kind: "pass", label: "pass" });

  return {
    headline: "Your turn",
    options,
    ...hintFor(ctx),
    ...passesToFor(ctx, names),
    tone: "yours",
  };
}

/** Who the turn passes to once this one ends - "one action, then it passes to Carlo." Only
 *  worth naming with more than one other seat in the game to pass to. */
function passesToFor(ctx: TurnContext, names: readonly string[]): { passesTo?: string } {
  if (ctx.playerCount <= 1) return {};
  const next = (ctx.active + 1) % ctx.playerCount;
  return { passesTo: names[next] ?? `Seat ${next}` };
}

/** A single explanation for the most useful missing option, or nothing to say. */
function hintFor(ctx: TurnContext): { hint?: string } {
  const legal = ctx.legalActions;

  if (legal.purchase.length === 0) {
    const alternatives = legal.reserve.length > 0 ? "take gems or reserve a card" : "take gems";
    return { hint: `You can't afford any card yet — ${alternatives}.` };
  }
  if (legal.reserve.length === 0 && ctx.reservedCount >= ctx.maxReserved) {
    return { hint: `Reserve full — you already hold ${ctx.maxReserved} reserved cards.` };
  }
  return {};
}

/**
 * How a card reads at a glance, Hearthstone-style. The states are mutually exclusive and
 * ordered by precedence in `affordanceOf`.
 */
export type CardAffordance =
  /** In `legalActions.purchase` - buyable this instant. Glows. */
  | "buyable"
  /** You could pay for it, but the rules do not allow buying right now. Faintly ringed. */
  | "affordable"
  /** Out of reach, and that is worth saying right now. Shaded, with a shortfall badge. */
  | "unaffordable"
  /** Out of reach, but saying so would add nothing. Drawn plainly. */
  | "idle";

/**
 * `judging` is the whole point of this function. Shading a card you cannot afford only tells
 * you something when there is a brighter card to compare it with and a decision to make - that
 * is, on your own turn, with at least one card actually buyable. During an opponent's turn, or
 * on your turn when nothing at all is affordable, shading all twelve cards says nothing the
 * prompt has not already said in words, and drains the whole board to grey.
 */
export function affordanceOf(opts: {
  readonly buyableNow: boolean;
  readonly affordable: boolean;
  readonly judging: boolean;
}): CardAffordance {
  if (opts.buyableNow) return "buyable";
  if (opts.affordable) return "affordable";
  return opts.judging ? "unaffordable" : "idle";
}
