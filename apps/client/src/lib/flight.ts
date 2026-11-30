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

/** How long one flight takes, in seconds. Shared with the layer's cleanup timers. */
export const FLIGHT_SECONDS = 0.55;

/** Gap between consecutive tokens of the same take, so three gems leave as three gems. */
const TOKEN_STAGGER = 0.06;
/** Tokens arc noticeably; cards travel almost flat, because they are large and read as heavy. */
const TOKEN_ARC = 0.26;
const CARD_ARC = 0.08;
/** Payment leaves slightly after the card it bought, so cause reads before effect. */
const PAYMENT_DELAY = 0.14;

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
): Flight[] {
  const out: Flight[] = [];
  for (const colour of TOKEN_COLORS) {
    for (let i = 0; i < (tokens[colour] ?? 0); i += 1) {
      out.push({
        id: `${idPrefix}-${colour}-${i}`,
        ...ends(colour),
        body: { shape: "token", colour },
        delay: startDelay + out.length * TOKEN_STAGGER,
        arc: TOKEN_ARC,
      });
    }
  }
  return out;
}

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
      }), 0);

    case "discard":
      return tokenFlights(entry.tokens, `drop${seq}`, (c) => ({
        from: anchors.tokens(entry.seat),
        to: anchors.bank(c),
      }), 0);

    case "purchase":
      return [
        {
          id: `buy${seq}`,
          from: anchors.card(entry.cardId),
          to: anchors.tableau(entry.seat),
          body: { shape: "card", cardId: entry.cardId },
          delay: 0,
          arc: CARD_ARC,
        },
        ...tokenFlights(entry.payment, `pay${seq}`, (c) => ({
          from: anchors.tokens(entry.seat),
          to: anchors.bank(c),
        }), PAYMENT_DELAY),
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
              arc: TOKEN_ARC,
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
          // After the card that earned it has landed.
          delay: 0.2,
          arc: CARD_ARC,
        },
      ];

    // setup / finalRound / gameOver move nothing on the table.
    default:
      return [];
  }
}
