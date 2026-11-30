import { CARDS } from "../src/data/cards.js";
import { createGame } from "../src/setup.js";
import type { Card, GameState, GemColor, GemCount, PlayerState, Seat, Tier, TokenCount } from "../src/types.js";
import { zeroGems, zeroTokens } from "../src/types.js";

export const SEED = 12345;

export function freshGame(playerCount = 2, seed = SEED, config?: Partial<GameState["config"]>): GameState {
  return createGame(config === undefined ? { playerCount, seed } : { playerCount, seed, config });
}

/** Full TokenCount from a partial literal, so tests stay readable. */
export function tokens(partial: Partial<TokenCount> = {}): TokenCount {
  return { ...zeroTokens(), ...partial };
}

export function gems(partial: Partial<GemCount> = {}): GemCount {
  return { ...zeroGems(), ...partial };
}

export function seatOf(state: GameState, seat: Seat): PlayerState {
  const player = state.players[seat];
  if (player === undefined) throw new Error(`no seat ${seat}`);
  return player;
}

/** Fixture helpers mutate directly: they build a position, they do not play the game. */
export function setTokens(state: GameState, seat: Seat, partial: Partial<TokenCount>): void {
  seatOf(state, seat).tokens = tokens(partial);
}

export function setBonuses(state: GameState, seat: Seat, partial: Partial<GemCount>): void {
  seatOf(state, seat).bonuses = gems(partial);
}

export function setBank(state: GameState, partial: Partial<TokenCount>): void {
  state.bank = tokens(partial);
}

export function setVisible(state: GameState, tier: Tier, index: number, cardId: string | null): void {
  state.rows[tier].visible[index] = cardId;
}

export function setNobles(state: GameState, ids: readonly string[]): void {
  state.nobles = [...ids];
}

/** First card matching a predicate, for picking fixtures by shape rather than by id. */
export function findCard(predicate: (c: Card) => boolean): Card {
  const card = CARDS.find(predicate);
  if (card === undefined) throw new Error("no card matches the predicate");
  return card;
}

export function cardCosting(tier: Tier, cost: Partial<GemCount>): Card {
  const want = gems(cost);
  return findCard(
    (c) =>
      c.tier === tier &&
      (Object.keys(want) as GemColor[]).every((k) => c.cost[k] === want[k]),
  );
}

/** Unwraps a Result, failing loudly with the rule error if it was rejected. */
export function expectOk(result: { ok: true; value: GameState } | { ok: false; error: { code: string; message: string } }): GameState {
  if (!result.ok) throw new Error(`expected ok, got ${result.error.code}: ${result.error.message}`);
  return result.value;
}

export function expectErr(
  result: { ok: true; value: GameState } | { ok: false; error: { code: string; message: string } },
): { code: string; message: string } {
  if (result.ok) throw new Error("expected a rule error, got ok");
  return result.error;
}
