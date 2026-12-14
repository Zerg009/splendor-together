/**
 * Regenerates `src/dev/seeds/*.json` - committed, loadable test games for `?seed=<name>` (see
 * `src/dev/SeedBoard.tsx`). Run with `npx tsx scripts/gen-seeds.ts` from `apps/client`. These are
 * static snapshots, not live games: re-run this script to refresh them if the engine's own data
 * (card/noble lists, default config) changes in a way that would make a seed look stale.
 */
import {
  type GameState,
  type PlayerState,
  type Seat,
  CARDS,
  TOKEN_COLORS,
  applyAction,
  cardById,
  createGame,
  defaultConfig,
  nobleById,
  totalTokens,
  zeroGems,
  zeroTokens,
} from "@splendor/engine";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chooseBotAction } from "../src/dev/bot.js";

const SEEDS_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "dev", "seeds");
const NAMES = ["Alice", "Bob", "Carol", "Dave"] as const;

function write(name: string, data: unknown): void {
  mkdirSync(SEEDS_DIR, { recursive: true });
  writeFileSync(join(SEEDS_DIR, `${name}.json`), JSON.stringify(data, null, 2));
  console.log(`wrote ${name}.json`);
}

const choose = chooseBotAction;

function drive(seed: number, maxActions: number, stopWhen?: (state: GameState) => boolean): GameState {
  let state = createGame({ playerCount: 4, seed });
  let rng = (seed ^ 0x5bf03635) | 0;
  let actions = 0;
  while (state.phase !== "finished" && actions < maxActions) {
    if (stopWhen?.(state) === true) break;
    const [action, nextRng] = choose(state, state.active, rng);
    rng = nextRng;
    const result = applyAction(state, state.active, action);
    if (!result.ok) {
      console.log("rejected", action.type, result.error);
      break;
    }
    state = result.value;
    actions++;
  }
  console.log(`  ${actions} actions, phase=${state.phase}, round=${state.round}, finalRound=${state.finalRound}`);
  for (const p of state.players) {
    console.log(`  seat ${p.seat}: points=${p.points} purchased=${p.purchased.length} reserved=${p.reserved.length} nobles=${p.nobles.length}`);
  }
  return state;
}

function bestViewSeat(state: GameState): Seat {
  return state.players.reduce((best, p) => (p.purchased.length + p.reserved.length > best.purchased.length + best.reserved.length ? p : best)).seat;
}

// --------------------------------------------------------------------------
// 1. "midgame" - a generic busy mid-game: a few purchased cards each, a reserve or two, one
//    noble claimed, mixed gem piles. General-purpose layout/rendering check.
console.log("midgame:");
const midgame = drive(777, 105);
write("midgame", { state: midgame, viewSeat: bestViewSeat(midgame), names: NAMES });

// --------------------------------------------------------------------------
// 2. "endgame" - stop a couple of actions after someone first crosses the target, so the
//    final-round banner/tension is live but the game isn't actually over yet.
console.log("endgame:");
const endgame = drive(4, 400, (state) => state.finalRound);
write("endgame", { state: endgame, viewSeat: bestViewSeat(endgame), names: NAMES });

// --------------------------------------------------------------------------
// 3. "edge" - hand-built, not played out: deliberately stresses the UI rather than reaching a
//    state real play would plausibly produce. Seat 0 ("me") owns every sapphire-bonus card in
//    the game (the bonus-column overflow case, specs/09), a full reserve, and more tokens than
//    `maxTokens` allows (the "return N" pill); the board sits mid-choice between two nobles
//    whose requirements seat 0's bonuses already both satisfy at once (a real tie, not a single
//    obvious pick). Other seats get enough of a spread (one with its own full hidden reserve, one
//    token-heavy) to stress the opponent-row ledger too.
console.log("edge:");
const config = defaultConfig(4);
const allSapphire = CARDS.filter((c) => c.bonus === "sapphire").map((c) => c.id);
const diamondExtra = CARDS.filter((c) => c.bonus === "diamond").slice(0, 3).map((c) => c.id);
const emeraldExtra = CARDS.filter((c) => c.bonus === "emerald").slice(0, 3).map((c) => c.id);
const onyxExtra = CARDS.filter((c) => c.bonus === "onyx").slice(0, 3).map((c) => c.id);
const meReserved = CARDS.filter((c) => c.bonus === "ruby").slice(0, 3).map((c) => c.id);

const opp1Purchased = CARDS.filter((c) => c.bonus === "ruby").slice(3, 9).map((c) => c.id);
const opp1Reserved = CARDS.filter((c) => c.bonus === "ruby").slice(9, 12).map((c) => c.id);
const opp2Purchased = CARDS.filter((c) => c.bonus === "onyx").slice(3, 7).map((c) => c.id);
const opp3Purchased = CARDS.filter((c) => c.bonus === "diamond").slice(3, 5).map((c) => c.id);

const usedIds = new Set([
  ...allSapphire,
  ...diamondExtra,
  ...emeraldExtra,
  ...onyxExtra,
  ...meReserved,
  ...opp1Purchased,
  ...opp1Reserved,
  ...opp2Purchased,
  ...opp3Purchased,
]);
const remaining = CARDS.filter((c) => !usedIds.has(c.id));

function bonusesFor(ids: readonly string[]): ReturnType<typeof zeroGems> {
  const bonuses = zeroGems();
  for (const id of ids) bonuses[cardById(id).bonus] += 1;
  return bonuses;
}

function pointsFor(ids: readonly string[]): number {
  return ids.reduce((sum, id) => sum + cardById(id).points, 0);
}

const mePurchased = [...allSapphire, ...diamondExtra, ...emeraldExtra, ...onyxExtra];
const me: PlayerState = {
  seat: 0,
  tokens: { diamond: 3, sapphire: 3, emerald: 3, ruby: 2, onyx: 2, gold: 0 },
  bonuses: bonusesFor(mePurchased),
  purchased: mePurchased,
  reserved: meReserved,
  nobles: [],
  points: pointsFor(mePurchased),
};
const opp1: PlayerState = {
  seat: 1,
  tokens: { diamond: 1, sapphire: 0, emerald: 2, ruby: 1, onyx: 1, gold: 1 },
  bonuses: bonusesFor(opp1Purchased),
  purchased: opp1Purchased,
  reserved: opp1Reserved,
  nobles: [],
  points: pointsFor(opp1Purchased),
};
const opp2: PlayerState = {
  seat: 2,
  tokens: { diamond: 2, sapphire: 2, emerald: 2, ruby: 2, onyx: 1, gold: 1 },
  bonuses: bonusesFor(opp2Purchased),
  purchased: opp2Purchased,
  reserved: [],
  nobles: [],
  points: pointsFor(opp2Purchased),
};
const opp3: PlayerState = {
  seat: 3,
  tokens: zeroTokens(),
  bonuses: bonusesFor(opp3Purchased),
  purchased: opp3Purchased,
  reserved: [],
  nobles: [],
  points: pointsFor(opp3Purchased),
};

const rows = {
  1: { visible: remaining.filter((c) => c.tier === 1).slice(0, 4).map((c) => c.id), deck: remaining.filter((c) => c.tier === 1).slice(4).map((c) => c.id) },
  2: { visible: remaining.filter((c) => c.tier === 2).slice(0, 4).map((c) => c.id), deck: remaining.filter((c) => c.tier === 2).slice(4).map((c) => c.id) },
  3: { visible: remaining.filter((c) => c.tier === 3).slice(0, 4).map((c) => c.id), deck: remaining.filter((c) => c.tier === 3).slice(4).map((c) => c.id) },
};

const players = [me, opp1, opp2, opp3];
const heldTotals = zeroTokens();
for (const p of players) for (const c of TOKEN_COLORS) heldTotals[c] += p.tokens[c];
const perGemBank = config.tokensPerGem;
const bank = {
  diamond: perGemBank - heldTotals.diamond,
  sapphire: perGemBank - heldTotals.sapphire,
  emerald: perGemBank - heldTotals.emerald,
  ruby: perGemBank - heldTotals.ruby,
  onyx: perGemBank - heldTotals.onyx,
  gold: config.goldTokens - heldTotals.gold,
};

// anne (diamond3,sapphire3,emerald3) and elisabeth (diamond3,sapphire3,onyx3) both already
// satisfied by seat 0's bonuses (diamond3, sapphire18, emerald3, onyx3) - a genuine simultaneous
// qualification, not one noble edging out another.
const pendingNobles = ["anne", "elisabeth"];
const onBoardNobles = [...pendingNobles, "suleiman", "henry-viii", "isabella"];
for (const id of onBoardNobles) nobleById(id); // throws if any id above is wrong

const edgeState: GameState = {
  config,
  rng: 1,
  players,
  rows,
  bank,
  nobles: onBoardNobles.filter((id) => !pendingNobles.includes(id)),
  active: 0,
  round: 18,
  phase: "choosingNoble",
  pendingNobles,
  finalRound: false,
  winners: [],
  version: 1,
  log: [
    { type: "setup", seed: 1, players: 4 },
    { type: "purchase", seat: 0, cardId: mePurchased[mePurchased.length - 1] as string, payment: { sapphire: 3 } },
    { type: "purchase", seat: 1, cardId: opp1Purchased[opp1Purchased.length - 1] as string, payment: { ruby: 2 } },
    { type: "reserve", seat: 2, cardId: rows[2].deck[0] as string, blind: true, gold: false },
    { type: "purchase", seat: 3, cardId: opp3Purchased[opp3Purchased.length - 1] as string, payment: { diamond: 2 } },
  ],
};
console.log(`  seat 0: ${mePurchased.length} purchased (${allSapphire.length} sapphire), ${heldTotals.diamond + heldTotals.sapphire + heldTotals.emerald + heldTotals.ruby + heldTotals.onyx + heldTotals.gold} tokens held by seat 0 = ${totalTokens(me.tokens)}`);
write("edge", { state: edgeState, viewSeat: 0, names: NAMES });
