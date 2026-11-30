import { cardById } from "./data/cards.js";
import { availableGems, cheapestPayment, hasAnyRealAction } from "./rules.js";
import type { CardId, CardSource, GameState, GemColor, NobleId, PlayerState, PurchaseSource, Seat, TokenCount } from "./types.js";
import { GEM_COLORS, totalTokens } from "./types.js";

export interface PurchaseOption {
  readonly source: PurchaseSource;
  readonly cardId: CardId;
  /** Spends as little gold as possible. The UI may offer alternatives that spend more. */
  readonly payment: TokenCount;
  readonly goldNeeded: number;
}

export interface LegalActions {
  readonly takeDifferent: readonly (readonly GemColor[])[];
  readonly takeTwo: readonly GemColor[];
  readonly reserve: readonly CardSource[];
  readonly purchase: readonly PurchaseOption[];
  /** How many tokens must be discarded right now; 0 unless the phase is "discarding". */
  readonly mustDiscard: number;
  readonly chooseNoble: readonly NobleId[];
  readonly canPass: boolean;
}

const EMPTY: LegalActions = {
  takeDifferent: [],
  takeTwo: [],
  reserve: [],
  purchase: [],
  mustDiscard: 0,
  chooseNoble: [],
  canPass: false,
};

/** All size-k subsets, in a stable order. */
function combinations<T>(items: readonly T[], k: number): T[][] {
  if (k <= 0 || k > items.length) return [];
  const out: T[][] = [];
  const pick: T[] = [];
  const walk = (start: number): void => {
    if (pick.length === k) {
      out.push([...pick]);
      return;
    }
    for (let i = start; i < items.length; i++) {
      pick.push(items[i] as T);
      walk(i + 1);
      pick.pop();
    }
  };
  walk(0);
  return out;
}

/**
 * Everything the active seat may legally do. The server computes this and ships it to the
 * client, so the UI can grey out illegal moves instead of letting a player attempt one and
 * be rejected. Non-active seats get an empty set.
 */
export function legalActions(state: GameState, seat: Seat): LegalActions {
  if (state.phase === "finished" || seat !== state.active) return EMPTY;
  const player = state.players[seat];
  if (player === undefined) return EMPTY;

  if (state.phase === "discarding") {
    return { ...EMPTY, mustDiscard: totalTokens(player.tokens) - state.config.maxTokens };
  }
  if (state.phase === "choosingNoble") {
    return { ...EMPTY, chooseNoble: [...state.pendingNobles] };
  }

  const gems = availableGems(state);
  const takeSize = Math.min(3, gems.length);
  const takeDifferent = state.config.requireMaximalTake
    ? combinations(gems, takeSize)
    : [1, 2, 3].flatMap((k) => combinations(gems, Math.min(k, gems.length)));

  const takeTwo = GEM_COLORS.filter((c) => state.bank[c] >= state.config.takeTwoMinPile);

  const reserve: CardSource[] = [];
  if (player.reserved.length < state.config.maxReserved) {
    for (const tier of [1, 2, 3] as const) {
      const row = state.rows[tier];
      row.visible.forEach((id, index) => {
        if (id !== null) reserve.push({ kind: "visible", tier, index });
      });
      if (row.deck.length > 0) reserve.push({ kind: "deck", tier });
    }
  }

  const purchase: PurchaseOption[] = [];
  const consider = (source: PurchaseSource, cardId: CardId, p: PlayerState): void => {
    const payment = cheapestPayment(cardById(cardId), p);
    if (payment === null) return;
    purchase.push({ source, cardId, payment, goldNeeded: payment.gold });
  };
  for (const tier of [1, 2, 3] as const) {
    state.rows[tier].visible.forEach((id, index) => {
      if (id !== null) consider({ kind: "visible", tier, index }, id, player);
    });
  }
  for (const id of player.reserved) {
    consider({ kind: "reserved", cardId: id }, id, player);
  }

  return {
    takeDifferent,
    takeTwo,
    reserve,
    purchase,
    mustDiscard: 0,
    chooseNoble: [],
    canPass: !hasAnyRealAction(state),
  };
}

/** True when the seat has at least one action available (pass counts). */
export function hasLegalAction(actions: LegalActions): boolean {
  return (
    actions.takeDifferent.length > 0 ||
    actions.takeTwo.length > 0 ||
    actions.reserve.length > 0 ||
    actions.purchase.length > 0 ||
    actions.chooseNoble.length > 0 ||
    actions.mustDiscard > 0 ||
    actions.canPass
  );
}
