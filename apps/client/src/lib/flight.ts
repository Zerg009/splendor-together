import { TOKEN_COLORS, type Tier, type TokenColor, type TokenCount, cardById } from "@splendor/engine";
import type { RedactedLogEntry } from "@splendor/protocol";

/**
 * Turning "what just happened" into "what should move".
 *
 * The engine already logs every action, and the client already receives that log, so the
 * animation layer needs no new protocol: it diffs the log it last saw against the one it just
 * received and plans a flight per thing that moved. Everything here is pure data over plain
 * values - no DOM, no React - so it is unit-testable in node like the rest of `lib/`. Finding
 * the two endpoints on screen and actually animating between them is `FlightLayer.tsx`'s job.
 */

/**
 * Per-move timing, specs/11. Six moves there, each with its own duration/arc/stagger rather
 * than one flat figure for everything - a card "travels almost flat" and a taken gem "arcs
 * noticeably" even though both are a Flight, so the distinction already existed in spirit
 * (`arc` was always per-flight); this makes duration per-flight too, and gives payment-returning
 * tokens their own lower arc instead of reusing the taken-gem one in both directions.
 */
export const CARD_DURATION = 0.38; // "bought card flies to owner"
export const PAYMENT_DURATION = 0.32; // "payment arcs back to the pool"
export const TAKE_DURATION = 0.34; // "taken gems lobbed to player"
export const NOBLE_DURATION = 0.6; // "noble crosses to its owner"
/** Fallback for a flight type that predates this split (none currently); keeps `FlightItem`
 *  simple (`flight.duration`, never a possibly-missing value) without a second optional field. */
export const FLIGHT_SECONDS = TAKE_DURATION;

/** Gap between consecutive tokens of the same take/return - specs/11 gives each its own figure. */
const TAKE_STAGGER = 0.07;
const PAYMENT_STAGGER = 0.06;
/** Tokens being taken arc noticeably higher than ones returning to the pool - the design calls
 *  the former "higher arc," the latter "low arcs (~15% of distance)." Cards travel almost flat. */
const TAKE_ARC = 0.28;
const PAYMENT_ARC = 0.15;
const CARD_ARC = 0.08;
/** Payment leaves slightly after the card it bought, so cause reads before effect. */
const PAYMENT_DELAY = 0.14;
/** A noble crosses only after the turn's card motion has settled (specs/11's own worked
 *  timeline: card flies 0-380, replacement flips 200-620, noble crosses from 640) - not right
 *  after the card that earned it lands, which is what the old, much shorter delay implied. */
const NOBLE_DELAY = 0.64;
/** specs/11: every flight becomes "a ~150ms crossfade at the destination" under reduced motion -
 *  no travel, just the body appearing where it ends up. */
export const REDUCED_MOTION_DURATION = 0.15;

/**
 * A resync can hand us a log far ahead of what we had. Replaying a whole game's worth of
 * flights would be a mess, so past this much we adopt the new log silently.
 */
const MAX_BURST = 8;

/**
 * Both ends of a flight are named, not referenced: the source element is usually gone from the
 * DOM by the time we animate (that is what we are animating), so endpoints are resolved
 * against a registry of remembered positions instead of against live nodes.
 */
export const anchors = {
  card: (cardId: string): string => `card:${cardId}`,
  deck: (tier: Tier): string => `deck:${tier}`,
  bank: (colour: TokenColor): string => `bank:${colour}`,
  /** Where a seat's purchased cards and nobles pile up. */
  tableau: (seat: number): string => `tableau:${seat}`,
  reserve: (seat: number): string => `reserve:${seat}`,
  tokens: (seat: number): string => `tokens:${seat}`,
  noble: (nobleId: string): string => `noble:${nobleId}`,
};

/** What is drawn in flight. A card back is used when the mover's identity is secret. */
export type FlightBody =
  | { readonly shape: "card"; readonly cardId: string }
  | { readonly shape: "cardBack"; readonly tier: Tier }
  | { readonly shape: "token"; readonly colour: TokenColor }
  | { readonly shape: "noble"; readonly nobleId: string };

export interface Flight {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  readonly body: FlightBody;
  /** Seconds to wait before launching. */
  readonly delay: number;
  /** Mid-point lift as a fraction of the travel distance. 0 is a straight line. */
  readonly arc: number;
  /** Seconds the flight itself takes, once launched - specs/11 gives each move its own. */
  readonly duration: number;
}

/** Just enough of two consecutive views to tell which card left a row. */
export interface FlightScene {
  readonly before: Record<Tier, { readonly visible: readonly (string | null)[] }>;
  readonly after: Record<Tier, { readonly visible: readonly (string | null)[] }>;
}

/**
 * The card that left `tier`'s face-up row between the two snapshots. Null unless exactly one
 * did, because anything else means we are looking at a resync rather than a single action.
 */
export function vanishedFrom(scene: FlightScene, tier: Tier): string | null {
  const after = new Set(scene.after[tier].visible.filter((id): id is string => id !== null));
  const gone = scene.before[tier].visible.filter((id): id is string => id !== null && !after.has(id));
  return gone.length === 1 ? gone[0] ?? null : null;
}

/**
 * Which slice of the log is new enough to animate, or null for "adopt it silently".
 * The log is append-only within a game, so anything other than a small forward step means we
 * are looking at a different game or a reconnect catch-up, neither of which should fly.
 */
export function pendingRange(
  seen: number | null,
  length: number,
): { readonly start: number; readonly end: number } | null {
  if (seen === null) return null;
  if (length <= seen) return null;
  if (length - seen > MAX_BURST) return null;
  return { start: seen, end: length };
}

function tokenFlights(
  tokens: Partial<TokenCount>,
  idPrefix: string,
  ends: (colour: TokenColor) => { readonly from: string; readonly to: string },
  startDelay: number,
  profile: { readonly arc: number; readonly duration: number; readonly stagger: number },
): Flight[] {
  const out: Flight[] = [];
  for (const colour of TOKEN_COLORS) {
    for (let i = 0; i < (tokens[colour] ?? 0); i += 1) {
      out.push({
        id: `${idPrefix}-${colour}-${i}`,
        ...ends(colour),
        body: { shape: "token", colour },
        delay: startDelay + out.length * profile.stagger,
        arc: profile.arc,
        duration: profile.duration,
      });
    }
  }
  return out;
}

/** A take (bank -> player): arcs higher, specs/11's "taken gems lobbed to player." */
const TAKEN: { readonly arc: number; readonly duration: number; readonly stagger: number } = {
  arc: TAKE_ARC,
  duration: TAKE_DURATION,
  stagger: TAKE_STAGGER,
};
/** A return (player -> bank, either a discard or a payment): "payment arcs back to the pool." */
const RETURNED: { readonly arc: number; readonly duration: number; readonly stagger: number } = {
  arc: PAYMENT_ARC,
  duration: PAYMENT_DURATION,
  stagger: PAYMENT_STAGGER,
};

/**
 * The flights one log entry implies. `seq` is the entry's index in the log, which makes every
 * id unique for the whole game without a counter to keep.
 */
export function planFlights(entry: RedactedLogEntry, seq: number, scene: FlightScene): readonly Flight[] {
  switch (entry.type) {
    case "takeTokens":
      return tokenFlights(entry.tokens, `take${seq}`, (c) => ({
        from: anchors.bank(c),
        to: anchors.tokens(entry.seat),
      }), 0, TAKEN);

    case "discard":
      return tokenFlights(entry.tokens, `drop${seq}`, (c) => ({
        from: anchors.tokens(entry.seat),
        to: anchors.bank(c),
      }), 0, RETURNED);

    case "purchase":
      return [
        {
          id: `buy${seq}`,
          from: anchors.card(entry.cardId),
          to: anchors.tableau(entry.seat),
          body: { shape: "card", cardId: entry.cardId },
          delay: 0,
          arc: CARD_ARC,
          duration: CARD_DURATION,
        },
        ...tokenFlights(entry.payment, `pay${seq}`, (c) => ({
          from: anchors.tokens(entry.seat),
          to: anchors.bank(c),
        }), PAYMENT_DELAY, RETURNED),
      ];

    case "reserve": {
      // `redactFor` strips the card id from other seats' reserves and leaves the tier, so the
      // shape of the entry tells us whose view this is. In our own view we may show the face
      // even for a blind reserve - we drew it and looked at it.
      //
      // For someone else's reserve *from the row*, the card is recovered by diffing the row:
      // that is public information either way (the card was lying face up on the table and
      // everyone watched it leave), and this client already had both row states, so nothing
      // the server withheld is being recovered. A blind reserve off the deck has no such
      // inference available, and flies face down - which is exactly right.
      const tier = "cardId" in entry ? cardById(entry.cardId).tier : entry.tier;
      const known = "cardId" in entry ? entry.cardId : entry.blind ? null : vanishedFrom(scene, tier);
      const gold: readonly Flight[] = entry.gold
        ? [
            {
              id: `rgold${seq}`,
              from: anchors.bank("gold"),
              to: anchors.tokens(entry.seat),
              body: { shape: "token", colour: "gold" },
              delay: PAYMENT_DELAY,
              arc: TAKEN.arc,
              duration: TAKEN.duration,
            },
          ]
        : [];
      return [
        {
          id: `res${seq}`,
          // A blind reserve comes off the top of the deck, wherever its face came from.
          from: entry.blind || known === null ? anchors.deck(tier) : anchors.card(known),
          to: anchors.reserve(entry.seat),
          body: known === null ? { shape: "cardBack", tier } : { shape: "card", cardId: known },
          delay: 0,
          arc: CARD_ARC,
          duration: CARD_DURATION,
        },
        ...gold,
      ];
    }

    case "noble":
      return [
        {
          id: `nob${seq}`,
          from: anchors.noble(entry.nobleId),
          to: anchors.tableau(entry.seat),
          body: { shape: "noble", nobleId: entry.nobleId },
          delay: NOBLE_DELAY,
          arc: CARD_ARC,
          duration: NOBLE_DURATION,
        },
      ];

    // setup / finalRound / gameOver move nothing on the table.
    default:
      return [];
  }
}
