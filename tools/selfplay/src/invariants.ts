import {
  CARDS,
  GEM_COLORS,
  type GameState,
  TIERS,
  TOKEN_COLORS,
  cardById,
  nobleById,
  totalTokens,
} from "@splendor/engine";

/**
 * Structural truths that must hold after every single action. Physical components cannot be
 * created or destroyed, and the cached fields must agree with what the player actually owns.
 * The fuzzer checks all of these after each step, so a violation points at the action that
 * caused it rather than at a mysteriously broken final state.
 */
export function checkInvariants(state: GameState, initial: GameState): string[] {
  const problems: string[] = [];
  const fail = (msg: string): void => {
    problems.push(msg);
  };

  // --- tokens are conserved -------------------------------------------------
  for (const colour of TOKEN_COLORS) {
    const held = state.players.reduce((n, p) => n + p.tokens[colour], 0);
    const expected = initial.bank[colour];
    if (state.bank[colour] + held !== expected) {
      fail(`${colour} tokens: bank ${state.bank[colour]} + held ${held} != ${expected}`);
    }
    if (state.bank[colour] < 0) fail(`bank went negative for ${colour}`);
  }

  // --- cards are conserved --------------------------------------------------
  const seen = new Map<string, number>();
  const count = (id: string): void => {
    seen.set(id, (seen.get(id) ?? 0) + 1);
  };
  for (const tier of TIERS) {
    for (const id of state.rows[tier].visible) if (id !== null) count(id);
    for (const id of state.rows[tier].deck) count(id);
  }
  for (const player of state.players) {
    for (const id of player.purchased) count(id);
    for (const id of player.reserved) count(id);
  }
  if (seen.size !== CARDS.length) fail(`expected ${CARDS.length} distinct cards, saw ${seen.size}`);
  for (const [id, n] of seen) if (n !== 1) fail(`card ${id} appears ${n} times`);

  // a row must only ever hold cards of its own tier
  for (const tier of TIERS) {
    const ids = [...state.rows[tier].visible.filter((id): id is string => id !== null), ...state.rows[tier].deck];
    for (const id of ids) {
      if (cardById(id).tier !== tier) fail(`card ${id} is in the tier ${tier} row`);
    }
  }

  // --- nobles are conserved -------------------------------------------------
  const claimed = state.players.reduce((n, p) => n + p.nobles.length, 0);
  if (state.nobles.length + claimed !== initial.nobles.length) {
    fail(`nobles: ${state.nobles.length} on table + ${claimed} claimed != ${initial.nobles.length}`);
  }
  const allNobles = [...state.nobles, ...state.players.flatMap((p) => p.nobles)];
  if (new Set(allNobles).size !== allNobles.length) fail("a noble exists twice");

  // --- cached fields agree with reality ------------------------------------
  for (const player of state.players) {
    for (const colour of GEM_COLORS) {
      const actual = player.purchased.filter((id) => cardById(id).bonus === colour).length;
      if (player.bonuses[colour] !== actual) {
        fail(`seat ${player.seat} ${colour} bonus cached ${player.bonuses[colour]}, actual ${actual}`);
      }
    }
    const points =
      player.purchased.reduce((n, id) => n + cardById(id).points, 0) +
      player.nobles.reduce((n, id) => n + nobleById(id).points, 0);
    if (player.points !== points) {
      fail(`seat ${player.seat} points cached ${player.points}, actual ${points}`);
    }
    for (const colour of TOKEN_COLORS) {
      if (player.tokens[colour] < 0) fail(`seat ${player.seat} has negative ${colour}`);
    }
    if (player.reserved.length > state.config.maxReserved) {
      fail(`seat ${player.seat} holds ${player.reserved.length} reserved cards`);
    }
  }

  // --- the token limit is enforced at turn boundaries ----------------------
  if (state.phase === "awaitingAction" || state.phase === "finished") {
    for (const player of state.players) {
      const held = totalTokens(player.tokens);
      if (held > state.config.maxTokens) {
        fail(`seat ${player.seat} ended a turn holding ${held} tokens`);
      }
    }
  }

  // --- rows keep a fixed width --------------------------------------------
  for (const tier of TIERS) {
    if (state.rows[tier].visible.length !== state.config.visiblePerTier) {
      fail(`tier ${tier} row has ${state.rows[tier].visible.length} slots`);
    }
    // a gap is only legitimate once that deck is exhausted
    if (state.rows[tier].visible.includes(null) && state.rows[tier].deck.length > 0) {
      fail(`tier ${tier} has a gap while its deck still has cards`);
    }
  }

  // --- phase/winner coherence ---------------------------------------------
  if (state.phase === "finished") {
    if (state.winners.length === 0) fail("the game finished with no winner");
  } else if (state.winners.length > 0) {
    fail("winners are set before the game finished");
  }
  if (state.phase !== "choosingNoble" && state.pendingNobles.length > 0) {
    fail("pending nobles outside the choosing phase");
  }

  return problems;
}

/** A stable fingerprint of a game, for asserting determinism across runs. */
export function fingerprint(state: GameState): string {
  return JSON.stringify({
    rng: state.rng,
    bank: state.bank,
    rows: state.rows,
    nobles: state.nobles,
    active: state.active,
    round: state.round,
    phase: state.phase,
    winners: state.winners,
    version: state.version,
    players: state.players.map((p) => ({
      tokens: p.tokens,
      bonuses: p.bonuses,
      purchased: p.purchased,
      reserved: p.reserved,
      nobles: p.nobles,
      points: p.points,
    })),
  });
}
