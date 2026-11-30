/** The five gem colours. Order is canonical and used by the generated data tables. */
export const GEM_COLORS = ["diamond", "sapphire", "emerald", "ruby", "onyx"] as const;
export type GemColor = (typeof GEM_COLORS)[number];

/** Gold (the joker) is a token colour but never a card bonus. */
export const GOLD = "gold" as const;
export type Gold = typeof GOLD;

export const TOKEN_COLORS = [...GEM_COLORS, GOLD] as const;
export type TokenColor = (typeof TOKEN_COLORS)[number];

export type GemCount = Record<GemColor, number>;
export type TokenCount = Record<TokenColor, number>;

export type Tier = 1 | 2 | 3;
export const TIERS: readonly Tier[] = [1, 2, 3];

export type CardId = string;
export type NobleId = string;
/** Index into `GameState.players`, also the turn order. */
export type Seat = number;

export interface Card {
  readonly id: CardId;
  readonly tier: Tier;
  readonly bonus: GemColor;
  readonly points: number;
  readonly cost: GemCount;
}

export interface Noble {
  readonly id: NobleId;
  readonly name: string;
  readonly points: number;
  readonly requires: GemCount;
}

/**
 * Rule variants. The defaults are the official 2014 base game; every flag exists because
 * the rulebook is ambiguous or because digital implementations commonly differ.
 */
export interface GameConfig {
  readonly playerCount: number;
  /** Prestige needed to trigger the final round. */
  readonly targetPoints: number;
  /** Tokens of each gem colour in the bank at setup. */
  readonly tokensPerGem: number;
  readonly goldTokens: number;
  readonly nobleCount: number;
  readonly visiblePerTier: number;
  readonly maxReserved: number;
  readonly maxTokens: number;
  /** "Take two of the same colour" needs at least this many in the pile. */
  readonly takeTwoMinPile: number;
  /**
   * When fewer than three colours are available, a "take different" must still take as many
   * as exist. Prevents using a deliberately short take to dodge the 10-token limit.
   */
  readonly requireMaximalTake: boolean;
  /** Official: reserving with an empty gold pile is allowed, you just get no gold. */
  readonly allowReserveWithoutGold: boolean;
}

export type Phase = "awaitingAction" | "discarding" | "choosingNoble" | "finished";

export interface PlayerState {
  readonly seat: Seat;
  tokens: TokenCount;
  /** Card bonuses owned, i.e. the permanent discount. Derived from `purchased`, cached. */
  bonuses: GemCount;
  purchased: CardId[];
  /** Secret: only this seat may see these. See `redactFor` in @splendor/protocol. */
  reserved: CardId[];
  nobles: NobleId[];
  /** Cached: cards + nobles. */
  points: number;
}

export interface BoardRow {
  /** Fixed-length row; `null` is a gap left when the deck is exhausted. */
  visible: (CardId | null)[];
  /** Face-down, order is secret. */
  deck: CardId[];
}

export type LogEntry =
  | { readonly type: "setup"; readonly seed: number; readonly players: number }
  | { readonly type: "takeTokens"; readonly seat: Seat; readonly tokens: Partial<TokenCount> }
  | { readonly type: "discard"; readonly seat: Seat; readonly tokens: Partial<TokenCount> }
  | { readonly type: "reserve"; readonly seat: Seat; readonly cardId: CardId; readonly blind: boolean; readonly gold: boolean }
  | { readonly type: "purchase"; readonly seat: Seat; readonly cardId: CardId; readonly payment: Partial<TokenCount> }
  | { readonly type: "noble"; readonly seat: Seat; readonly nobleId: NobleId }
  | { readonly type: "finalRound"; readonly triggeredBy: Seat }
  | { readonly type: "gameOver"; readonly winners: readonly Seat[] };

export interface GameState {
  readonly config: GameConfig;
  /** mulberry32 state. Kept in-state so the whole game is a pure function of (seed, actions). */
  rng: number;
  players: PlayerState[];
  rows: Record<Tier, BoardRow>;
  bank: TokenCount;
  nobles: NobleId[];
  active: Seat;
  /** Completed full rounds. */
  round: number;
  phase: Phase;
  /** Populated only while `phase === "choosingNoble"`. */
  pendingNobles: NobleId[];
  finalRound: boolean;
  winners: Seat[];
  log: LogEntry[];
  /** Increments on every applied action; used for client reconciliation. */
  version: number;
}

export type CardSource =
  | { readonly kind: "visible"; readonly tier: Tier; readonly index: number }
  | { readonly kind: "deck"; readonly tier: Tier };

export type PurchaseSource =
  | { readonly kind: "visible"; readonly tier: Tier; readonly index: number }
  | { readonly kind: "reserved"; readonly cardId: CardId };

export type Action =
  /** Take up to three tokens of distinct colours. */
  | { readonly type: "takeDifferent"; readonly colors: readonly GemColor[] }
  | { readonly type: "takeTwo"; readonly color: GemColor }
  | { readonly type: "reserve"; readonly source: CardSource }
  | { readonly type: "purchase"; readonly source: PurchaseSource; readonly payment: TokenCount }
  | { readonly type: "discardTokens"; readonly tokens: TokenCount }
  | { readonly type: "chooseNoble"; readonly nobleId: NobleId }
  /** Legal only when the seat has no other legal action; prevents a stalled game. */
  | { readonly type: "pass" };

export type ActionType = Action["type"];

export type RuleErrorCode =
  | "gameOver"
  | "notYourTurn"
  | "wrongPhase"
  | "mustDiscard"
  | "mustChooseNoble"
  | "duplicateColor"
  | "tooManyColors"
  | "noColors"
  | "tokenUnavailable"
  | "takeNotMaximal"
  | "pileTooSmall"
  | "reserveLimit"
  | "noSuchCard"
  | "emptyDeck"
  | "noGold"
  | "cannotAfford"
  | "overpaid"
  | "paymentMismatch"
  | "insufficientTokens"
  | "wrongDiscardCount"
  | "nobleNotPending"
  | "cannotPass";

export interface RuleError {
  readonly code: RuleErrorCode;
  readonly message: string;
}

export type Result<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: RuleError };

export const ok = <T>(value: T): Result<T> => ({ ok: true, value });
export const err = <T = never>(code: RuleErrorCode, message: string): Result<T> => ({
  ok: false,
  error: { code, message },
});

export function zeroGems(): GemCount {
  return { diamond: 0, sapphire: 0, emerald: 0, ruby: 0, onyx: 0 };
}

export function zeroTokens(): TokenCount {
  return { diamond: 0, sapphire: 0, emerald: 0, ruby: 0, onyx: 0, gold: 0 };
}

export function totalTokens(tokens: TokenCount): number {
  let sum = 0;
  for (const colour of TOKEN_COLORS) sum += tokens[colour];
  return sum;
}

/** Drops zero entries, for compact log/wire representation. */
export function compactTokens(tokens: TokenCount): Partial<TokenCount> {
  const out: Partial<TokenCount> = {};
  for (const colour of TOKEN_COLORS) {
    if (tokens[colour] !== 0) out[colour] = tokens[colour];
  }
  return out;
}
