import {
  type CardId,
  type GameConfig,
  type GameState,
  type GemCount,
  type LegalActions,
  type LogEntry,
  type NobleId,
  type Phase,
  type Seat,
  type Tier,
  type TokenCount,
  cardById,
  legalActions,
} from "@splendor/engine";

/**
 * Everything a client needs to render the board as seen by one seat, and nothing more. This
 * is the one function in the whole project a hidden-information leak can hide in, so it has
 * its own exhaustive test file (redact.test.ts): no other seat's reserved card ids, and no
 * deck order, may ever reach the wire.
 *
 * Card *identity* is secret for a reserved card; the tier it was reserved from is not — in
 * the physical game everyone can see which deck or row slot you reserved from, even though
 * they cannot see the card's face. Once a card is purchased (from the board or from reserve)
 * it becomes public: it sits face-up in the owner's tableau for the rest of the game, so
 * purchase log entries are never redacted.
 */
export type ReservedCardView = { readonly hidden: false; readonly cardId: CardId } | { readonly hidden: true; readonly tier: Tier };

export interface RedactedPlayer {
  readonly seat: Seat;
  readonly tokens: TokenCount;
  readonly bonuses: GemCount;
  readonly purchased: readonly CardId[];
  readonly reserved: readonly ReservedCardView[];
  readonly nobles: readonly NobleId[];
  readonly points: number;
}

export interface RedactedRow {
  readonly visible: readonly (CardId | null)[];
  /** Deck order is secret; only the remaining count is public (visible as stack height). */
  readonly deckCount: number;
}

/** Mirrors `LogEntry`, except a `reserve` entry's `cardId` is stripped for other seats. */
export type RedactedLogEntry =
  | LogEntry
  | { readonly type: "reserve"; readonly seat: Seat; readonly tier: Tier; readonly blind: boolean; readonly gold: boolean };

export interface PlayerView {
  /** Whose view this is. Lets a client sanity-check a message landed on the right seat. */
  readonly seat: Seat;
  readonly config: GameConfig;
  readonly players: readonly RedactedPlayer[];
  readonly rows: Record<Tier, RedactedRow>;
  readonly bank: TokenCount;
  readonly nobles: readonly NobleId[];
  readonly active: Seat;
  readonly round: number;
  readonly phase: Phase;
  readonly pendingNobles: readonly NobleId[];
  readonly finalRound: boolean;
  readonly winners: readonly Seat[];
  readonly version: number;
  readonly log: readonly RedactedLogEntry[];
  /** Only ever non-empty when `seat === active`; computed server-side so the client never
   *  has to re-derive legality (and can grey out illegal moves instead of attempting them). */
  readonly legalActions: LegalActions;
}

function redactReserved(ownerSeat: Seat, viewerSeat: Seat, reserved: readonly CardId[]): ReservedCardView[] {
  if (ownerSeat === viewerSeat) {
    return reserved.map((cardId): ReservedCardView => ({ hidden: false, cardId }));
  }
  return reserved.map((cardId): ReservedCardView => ({ hidden: true, tier: cardById(cardId).tier }));
}

function redactLogEntry(entry: LogEntry, viewerSeat: Seat): RedactedLogEntry {
  if (entry.type === "reserve" && entry.seat !== viewerSeat) {
    return { type: "reserve", seat: entry.seat, tier: cardById(entry.cardId).tier, blind: entry.blind, gold: entry.gold };
  }
  return entry;
}

/** Builds the view of `state` that seat `seat` is allowed to see. */
export function redactFor(state: GameState, seat: Seat): PlayerView {
  const rows = {} as Record<Tier, RedactedRow>;
  for (const tier of [1, 2, 3] as const) {
    rows[tier] = { visible: [...state.rows[tier].visible], deckCount: state.rows[tier].deck.length };
  }

  const players: RedactedPlayer[] = state.players.map((p) => ({
    seat: p.seat,
    tokens: { ...p.tokens },
    bonuses: { ...p.bonuses },
    purchased: [...p.purchased],
    reserved: redactReserved(p.seat, seat, p.reserved),
    nobles: [...p.nobles],
    points: p.points,
  }));

  return {
    seat,
    config: state.config,
    players,
    rows,
    bank: { ...state.bank },
    nobles: [...state.nobles],
    active: state.active,
    round: state.round,
    phase: state.phase,
    pendingNobles: [...state.pendingNobles],
    finalRound: state.finalRound,
    winners: [...state.winners],
    version: state.version,
    log: state.log.map((entry) => redactLogEntry(entry, seat)),
    legalActions: legalActions(state, seat),
  };
}
