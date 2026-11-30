import { CARDS, NOBLES } from "./data/cards.js";
import { shuffle } from "./rng.js";
import type { BoardRow, GameConfig, GameState, PlayerState, Tier } from "./types.js";
import { TIERS, zeroGems, zeroTokens } from "./types.js";

/** Official component scaling. 2-4 players is the only balanced range in the base game. */
const TOKENS_PER_GEM: Record<number, number> = { 2: 4, 3: 5, 4: 7 };

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;

export function defaultConfig(playerCount: number): GameConfig {
  const tokensPerGem = TOKENS_PER_GEM[playerCount];
  if (tokensPerGem === undefined) {
    throw new Error(`unsupported player count: ${playerCount} (expected ${MIN_PLAYERS}-${MAX_PLAYERS})`);
  }
  return {
    playerCount,
    targetPoints: 15,
    tokensPerGem,
    goldTokens: 5,
    nobleCount: playerCount + 1,
    visiblePerTier: 4,
    maxReserved: 3,
    maxTokens: 10,
    takeTwoMinPile: 4,
    requireMaximalTake: true,
    allowReserveWithoutGold: true,
  };
}

function newPlayer(seat: number): PlayerState {
  return {
    seat,
    tokens: zeroTokens(),
    bonuses: zeroGems(),
    purchased: [],
    reserved: [],
    nobles: [],
    points: 0,
  };
}

export interface CreateGameOptions {
  readonly playerCount: number;
  readonly seed: number;
  readonly config?: Partial<GameConfig>;
}

export function createGame({ playerCount, seed, config: overrides }: CreateGameOptions): GameState {
  const config: GameConfig = { ...defaultConfig(playerCount), ...overrides };

  let rng = seed | 0;

  const rows = {} as Record<Tier, BoardRow>;
  for (const tier of TIERS) {
    const [deck, next] = shuffle(
      CARDS.filter((c) => c.tier === tier).map((c) => c.id),
      rng,
    );
    rng = next;
    const visible: (string | null)[] = [];
    for (let i = 0; i < config.visiblePerTier; i++) {
      visible.push(deck.pop() ?? null);
    }
    rows[tier] = { visible, deck };
  }

  const [shuffledNobles, nobleRng] = shuffle(
    NOBLES.map((n) => n.id),
    rng,
  );
  rng = nobleRng;

  const bank = zeroTokens();
  for (const colour of ["diamond", "sapphire", "emerald", "ruby", "onyx"] as const) {
    bank[colour] = config.tokensPerGem;
  }
  bank.gold = config.goldTokens;

  return {
    config,
    rng,
    players: Array.from({ length: playerCount }, (_, seat) => newPlayer(seat)),
    rows,
    bank,
    nobles: shuffledNobles.slice(0, config.nobleCount),
    active: 0,
    round: 0,
    phase: "awaitingAction",
    pendingNobles: [],
    finalRound: false,
    winners: [],
    log: [{ type: "setup", seed, players: playerCount }],
    version: 0,
  };
}
