import { cardById, nobleById } from "./data/cards.js";
import type {
  Action,
  Card,
  CardSource,
  GameState,
  GemColor,
  GemCount,
  LogEntry,
  PlayerState,
  PurchaseSource,
  Result,
  Seat,
  Tier,
  TokenCount,
} from "./types.js";
import { GEM_COLORS, TOKEN_COLORS, compactTokens, err, ok, totalTokens } from "./types.js";

// ---------------------------------------------------------------------------
// cloning
// ---------------------------------------------------------------------------

/**
 * Explicit per-field clone. `config` is shared because it is deeply readonly.
 * Hand-written rather than structuredClone: the self-play harness applies millions of
 * actions and this is the hot path.
 */
function clonePlayer(p: PlayerState): PlayerState {
  return {
    seat: p.seat,
    tokens: { ...p.tokens },
    bonuses: { ...p.bonuses },
    purchased: [...p.purchased],
    reserved: [...p.reserved],
    nobles: [...p.nobles],
    points: p.points,
  };
}

function cloneState(s: GameState): GameState {
  return {
    config: s.config,
    rng: s.rng,
    players: s.players.map(clonePlayer),
    rows: {
      1: { visible: [...s.rows[1].visible], deck: [...s.rows[1].deck] },
      2: { visible: [...s.rows[2].visible], deck: [...s.rows[2].deck] },
      3: { visible: [...s.rows[3].visible], deck: [...s.rows[3].deck] },
    },
    bank: { ...s.bank },
    nobles: [...s.nobles],
    active: s.active,
    round: s.round,
    phase: s.phase,
    pendingNobles: [...s.pendingNobles],
    finalRound: s.finalRound,
    winners: [...s.winners],
    log: [...s.log],
    version: s.version,
  };
}

// ---------------------------------------------------------------------------
// shared helpers (also used by legal-action enumeration)
// ---------------------------------------------------------------------------

export function playerAt(state: GameState, seat: Seat): PlayerState | undefined {
  return state.players[seat];
}

/** Card cost after subtracting the player's permanent card bonuses. */
export function effectiveCost(card: Card, bonuses: GemCount): GemCount {
  const out = {} as GemCount;
  for (const colour of GEM_COLORS) {
    out[colour] = Math.max(0, card.cost[colour] - bonuses[colour]);
  }
  return out;
}

/**
 * The payment that spends as few gold as possible: real gems first, gold only for the
 * shortfall. Returns null when the player cannot afford the card at all.
 */
export function cheapestPayment(card: Card, player: PlayerState): TokenCount | null {
  const need = effectiveCost(card, player.bonuses);
  const payment: TokenCount = { diamond: 0, sapphire: 0, emerald: 0, ruby: 0, onyx: 0, gold: 0 };
  let shortfall = 0;
  for (const colour of GEM_COLORS) {
    const fromGems = Math.min(need[colour], player.tokens[colour]);
    payment[colour] = fromGems;
    shortfall += need[colour] - fromGems;
  }
  if (shortfall > player.tokens.gold) return null;
  payment.gold = shortfall;
  return payment;
}

export function canAfford(card: Card, player: PlayerState): boolean {
  return cheapestPayment(card, player) !== null;
}

export function meetsNoble(player: PlayerState, nobleId: string): boolean {
  const noble = nobleById(nobleId);
  for (const colour of GEM_COLORS) {
    if (player.bonuses[colour] < noble.requires[colour]) return false;
  }
  return true;
}

/** Gem colours still in the bank. */
export function availableGems(state: GameState): GemColor[] {
  return GEM_COLORS.filter((c) => state.bank[c] > 0);
}

interface ResolvedCard {
  card: Card;
  tier: Tier;
  /** null when the card came blind off the top of a deck. */
  index: number | null;
}

function resolveCardSource(state: GameState, source: CardSource): Result<ResolvedCard> {
  const row = state.rows[source.tier];
  if (source.kind === "deck") {
    const top = row.deck[row.deck.length - 1];
    if (top === undefined) return err("emptyDeck", "that deck is empty");
    return ok({ card: cardById(top), tier: source.tier, index: null });
  }
  const id = row.visible[source.index];
  if (id === undefined) return err("noSuchCard", "no such board slot");
  if (id === null) return err("noSuchCard", "that board slot is empty");
  return ok({ card: cardById(id), tier: source.tier, index: source.index });
}

/** Remove a card from the board and immediately replace it from that tier deck. */
function takeFromBoard(state: GameState, tier: Tier, index: number | null): void {
  const row = state.rows[tier];
  if (index === null) {
    row.deck.pop();
    return;
  }
  row.visible[index] = row.deck.pop() ?? null;
}

// ---------------------------------------------------------------------------
// turn flow
// ---------------------------------------------------------------------------

function log(state: GameState, entry: LogEntry): void {
  state.log.push(entry);
}

/**
 * Called after an action completes. The order matters and is the part naive implementations
 * get wrong: discarding down to ten happens first and keeps the turn with the same player,
 * then nobles (which may require a choice), and only then does the turn advance.
 */
function afterAction(state: GameState): GameState {
  const player = state.players[state.active] as PlayerState;

  if (totalTokens(player.tokens) > state.config.maxTokens) {
    state.phase = "discarding";
    return state;
  }
  return resolveNobles(state);
}

function resolveNobles(state: GameState): GameState {
  const player = state.players[state.active] as PlayerState;
  const eligible = state.nobles.filter((id) => meetsNoble(player, id));

  if (eligible.length === 0) {
    state.pendingNobles = [];
    return endTurn(state);
  }
  if (eligible.length === 1) {
    claimNoble(state, eligible[0] as string);
    return endTurn(state);
  }
  // A visit cannot be refused, but the player chooses which noble visits.
  state.pendingNobles = eligible;
  state.phase = "choosingNoble";
  return state;
}

function claimNoble(state: GameState, nobleId: string): void {
  const player = state.players[state.active] as PlayerState;
  player.nobles.push(nobleId);
  player.points += nobleById(nobleId).points;
  state.nobles = state.nobles.filter((id) => id !== nobleId);
  state.pendingNobles = [];
  log(state, { type: "noble", seat: player.seat, nobleId });
}

function endTurn(state: GameState): GameState {
  const { config } = state;
  const lastSeat = config.playerCount - 1;

  if (!state.finalRound && state.players.some((p) => p.points >= config.targetPoints)) {
    state.finalRound = true;
    log(state, { type: "finalRound", triggeredBy: state.active });
  }

  // The round completes when the last seat has acted, so everyone gets equal turns.
  if (state.finalRound && state.active === lastSeat) {
    state.phase = "finished";
    state.winners = decideWinners(state);
    log(state, { type: "gameOver", winners: state.winners });
    return state;
  }

  if (state.active === lastSeat) state.round += 1;
  state.active = (state.active + 1) % config.playerCount;
  state.phase = "awaitingAction";
  return state;
}

/** Most prestige wins; ties break to fewest development cards; still tied is a shared win. */
export function decideWinners(state: GameState): Seat[] {
  const best = state.players.reduce<PlayerState[]>((acc, p) => {
    const head = acc[0];
    if (head === undefined) return [p];
    if (p.points > head.points) return [p];
    if (p.points < head.points) return acc;
    if (p.purchased.length < head.purchased.length) return [p];
    if (p.purchased.length > head.purchased.length) return acc;
    return [...acc, p];
  }, []);
  return best.map((p) => p.seat);
}

// ---------------------------------------------------------------------------
// the reducer
// ---------------------------------------------------------------------------

export function applyAction(state: GameState, seat: Seat, action: Action): Result<GameState> {
  if (state.phase === "finished") return err("gameOver", "the game is over");
  if (seat !== state.active) return err("notYourTurn", "it is not your turn");
  if (playerAt(state, seat) === undefined) return err("notYourTurn", "no such seat");

  const expected =
    state.phase === "discarding" ? "discardTokens" : state.phase === "choosingNoble" ? "chooseNoble" : null;

  if (expected !== null && action.type !== expected) {
    return expected === "discardTokens"
      ? err("mustDiscard", "you must discard down to the token limit first")
      : err("mustChooseNoble", "you must choose which noble visits first");
  }
  if (expected === null && (action.type === "discardTokens" || action.type === "chooseNoble")) {
    return err("wrongPhase", "that action is not available right now");
  }

  switch (action.type) {
    case "takeDifferent":
      return takeDifferent(state, action.colors);
    case "takeTwo":
      return takeTwo(state, action.color);
    case "reserve":
      return reserve(state, action.source);
    case "purchase":
      return purchase(state, action.source, action.payment);
    case "discardTokens":
      return discardTokens(state, action.tokens);
    case "chooseNoble":
      return chooseNoble(state, action.nobleId);
    case "pass":
      return pass(state);
  }
}

function takeDifferent(state: GameState, colors: readonly GemColor[]): Result<GameState> {
  if (colors.length === 0) return err("noColors", "take at least one token");
  if (colors.length > 3) return err("tooManyColors", "take at most three different colours");
  if (new Set(colors).size !== colors.length) return err("duplicateColor", "colours must be distinct");

  for (const colour of colors) {
    if (state.bank[colour] <= 0) return err("tokenUnavailable", "that pile is empty");
  }

  if (state.config.requireMaximalTake) {
    const required = Math.min(3, availableGems(state).length);
    if (colors.length !== required) {
      return err("takeNotMaximal", `you must take ${required} different colours`);
    }
  }

  const next = cloneState(state);
  const player = next.players[next.active] as PlayerState;
  const taken: Partial<TokenCount> = {};
  for (const colour of colors) {
    next.bank[colour] -= 1;
    player.tokens[colour] += 1;
    taken[colour] = 1;
  }
  next.version += 1;
  log(next, { type: "takeTokens", seat: player.seat, tokens: taken });
  return ok(afterAction(next));
}

function takeTwo(state: GameState, colour: GemColor): Result<GameState> {
  if (state.bank[colour] < state.config.takeTwoMinPile) {
    return err("pileTooSmall", `that pile needs at least ${state.config.takeTwoMinPile} tokens`);
  }
  const next = cloneState(state);
  const player = next.players[next.active] as PlayerState;
  next.bank[colour] -= 2;
  player.tokens[colour] += 2;
  next.version += 1;
  log(next, { type: "takeTokens", seat: player.seat, tokens: { [colour]: 2 } });
  return ok(afterAction(next));
}

function reserve(state: GameState, source: CardSource): Result<GameState> {
  const player = state.players[state.active] as PlayerState;
  if (player.reserved.length >= state.config.maxReserved) {
    return err("reserveLimit", `you may reserve at most ${state.config.maxReserved} cards`);
  }
  const resolved = resolveCardSource(state, source);
  if (!resolved.ok) return resolved;

  const goldAvailable = state.bank.gold > 0;
  if (!goldAvailable && !state.config.allowReserveWithoutGold) {
    return err("noGold", "no gold tokens left");
  }

  const next = cloneState(state);
  const me = next.players[next.active] as PlayerState;
  const { card, tier, index } = resolved.value;

  takeFromBoard(next, tier, index);
  me.reserved.push(card.id);
  if (goldAvailable) {
    next.bank.gold -= 1;
    me.tokens.gold += 1;
  }
  next.version += 1;
  log(next, { type: "reserve", seat: me.seat, cardId: card.id, blind: index === null, gold: goldAvailable });
  return ok(afterAction(next));
}

function purchase(state: GameState, source: PurchaseSource, payment: TokenCount): Result<GameState> {
  const player = state.players[state.active] as PlayerState;

  let card: Card;
  let tier: Tier | null = null;
  let index: number | null = null;

  if (source.kind === "reserved") {
    if (!player.reserved.includes(source.cardId)) {
      return err("noSuchCard", "that card is not in your reserve");
    }
    card = cardById(source.cardId);
  } else {
    const resolved = resolveCardSource(state, source);
    if (!resolved.ok) return resolved;
    card = resolved.value.card;
    tier = resolved.value.tier;
    index = resolved.value.index;
  }

  for (const colour of TOKEN_COLORS) {
    const amount = payment[colour];
    if (!Number.isInteger(amount) || amount < 0) {
      return err("paymentMismatch", "invalid payment");
    }
    if (amount > player.tokens[colour]) {
      return err("insufficientTokens", "you do not have those tokens");
    }
  }

  const need = effectiveCost(card, player.bonuses);
  let shortfall = 0;
  for (const colour of GEM_COLORS) {
    if (payment[colour] > need[colour]) {
      return err("overpaid", "paying more than the card costs");
    }
    shortfall += need[colour] - payment[colour];
  }
  if (payment.gold !== shortfall) {
    return err(
      shortfall > payment.gold ? "cannotAfford" : "paymentMismatch",
      `payment must cover the cost exactly: ${shortfall} gold needed, ${payment.gold} offered`,
    );
  }

  const next = cloneState(state);
  const me = next.players[next.active] as PlayerState;

  for (const colour of TOKEN_COLORS) {
    me.tokens[colour] -= payment[colour];
    next.bank[colour] += payment[colour];
  }

  if (source.kind === "reserved") {
    me.reserved = me.reserved.filter((id) => id !== card.id);
  } else if (tier !== null) {
    takeFromBoard(next, tier, index);
  }

  me.purchased.push(card.id);
  me.bonuses[card.bonus] += 1;
  me.points += card.points;
  next.version += 1;
  log(next, { type: "purchase", seat: me.seat, cardId: card.id, payment: compactTokens(payment) });
  return ok(afterAction(next));
}

function discardTokens(state: GameState, tokens: TokenCount): Result<GameState> {
  const player = state.players[state.active] as PlayerState;
  const mustShed = totalTokens(player.tokens) - state.config.maxTokens;

  for (const colour of TOKEN_COLORS) {
    const amount = tokens[colour];
    if (!Number.isInteger(amount) || amount < 0) {
      return err("paymentMismatch", "invalid discard");
    }
    if (amount > player.tokens[colour]) {
      return err("insufficientTokens", "you do not have those tokens");
    }
  }
  if (totalTokens(tokens) !== mustShed) {
    return err("wrongDiscardCount", `discard exactly ${mustShed} token(s)`);
  }

  const next = cloneState(state);
  const me = next.players[next.active] as PlayerState;
  for (const colour of TOKEN_COLORS) {
    me.tokens[colour] -= tokens[colour];
    next.bank[colour] += tokens[colour];
  }
  next.version += 1;
  log(next, { type: "discard", seat: me.seat, tokens: compactTokens(tokens) });
  return ok(resolveNobles(next));
}

function chooseNoble(state: GameState, nobleId: string): Result<GameState> {
  if (!state.pendingNobles.includes(nobleId)) {
    return err("nobleNotPending", "that noble is not among your choices");
  }
  const next = cloneState(state);
  claimNoble(next, nobleId);
  next.version += 1;
  return ok(endTurn(next));
}

function pass(state: GameState): Result<GameState> {
  if (hasAnyRealAction(state)) {
    return err("cannotPass", "you have a legal action and may not pass");
  }
  const next = cloneState(state);
  next.version += 1;
  return ok(afterAction(next));
}

/**
 * Whether the active seat has any action other than passing. A genuinely stuck seat is
 * possible (empty bank, reserve full, nothing affordable) though vanishingly rare, and the
 * self-play fuzzer asserts that games always terminate rather than stalling here.
 */
export function hasAnyRealAction(state: GameState): boolean {
  const player = state.players[state.active];
  if (player === undefined) return false;

  if (availableGems(state).length > 0) return true;

  if (player.reserved.length < state.config.maxReserved) {
    for (const tier of [1, 2, 3] as const) {
      const row = state.rows[tier];
      if (row.deck.length > 0) return true;
      if (row.visible.some((id) => id !== null)) return true;
    }
  }

  for (const id of player.reserved) {
    if (canAfford(cardById(id), player)) return true;
  }
  for (const tier of [1, 2, 3] as const) {
    for (const id of state.rows[tier].visible) {
      if (id !== null && canAfford(cardById(id), player)) return true;
    }
  }
  return false;
}
