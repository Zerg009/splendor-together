/**
 * A small greedy bot - just enough to drive a local `?seed=` game forward, not to play well.
 * Shared between `scripts/gen-seeds.ts` (building the snapshots) and `LocalGameStore.ts`
 * (driving opponents' turns live in the browser once a seed is loaded) so the two don't drift.
 */
import {
  type Action,
  type GameState,
  type LegalActions,
  type Seat,
  type TokenColor,
  TOKEN_COLORS,
  cardById,
  legalActions,
  nextInt,
  totalTokens,
  zeroTokens,
} from "@splendor/engine";

function randomDiscard(state: GameState, seat: Seat, count: number, rng: number): readonly [Action, number] {
  const player = state.players[seat];
  const held = { ...(player?.tokens ?? zeroTokens()) };
  const discard = zeroTokens();
  let r = rng;
  for (let i = 0; i < count; i++) {
    const options = TOKEN_COLORS.filter((c) => held[c] > 0);
    const [pick, next] = nextInt(r, options.length);
    r = next;
    const colour = options[pick] as TokenColor;
    held[colour] -= 1;
    discard[colour] += 1;
  }
  return [{ type: "discardTokens", tokens: discard }, r];
}

function enumerate(legal: LegalActions): Action[] {
  const out: Action[] = [];
  for (const colors of legal.takeDifferent) out.push({ type: "takeDifferent", colors });
  for (const color of legal.takeTwo) out.push({ type: "takeTwo", color });
  for (const source of legal.reserve) out.push({ type: "reserve", source });
  for (const option of legal.purchase) out.push({ type: "purchase", source: option.source, payment: option.payment });
  if (legal.canPass) out.push({ type: "pass" });
  return out;
}

export function chooseBotAction(state: GameState, seat: Seat, rng: number): readonly [Action, number] {
  const legal = legalActions(state, seat);
  if (legal.mustDiscard > 0) return randomDiscard(state, seat, legal.mustDiscard, rng);
  if (legal.chooseNoble.length > 0) return [{ type: "chooseNoble", nobleId: legal.chooseNoble[0] as string }, rng];

  const best = [...legal.purchase].sort((a, b) => {
    const pa = cardById(a.cardId);
    const pb = cardById(b.cardId);
    if (pb.points !== pa.points) return pb.points - pa.points;
    return a.goldNeeded - b.goldNeeded;
  })[0];
  if (best !== undefined) return [{ type: "purchase", source: best.source, payment: best.payment }, rng];

  const player = state.players[seat];
  const room = state.config.maxTokens - totalTokens(player?.tokens ?? zeroTokens());
  const take = legal.takeDifferent.find((colors) => colors.length <= room);
  if (take !== undefined) return [{ type: "takeDifferent", colors: take }, rng];

  const firstReserve = legal.reserve[0];
  if (seat % 3 === 0 && firstReserve !== undefined) return [{ type: "reserve", source: firstReserve }, rng];

  const two = room >= 2 ? legal.takeTwo[0] : undefined;
  if (two !== undefined) return [{ type: "takeTwo", color: two }, rng];

  const reserve = legal.reserve[0];
  if (reserve !== undefined) return [{ type: "reserve", source: reserve }, rng];

  const options = enumerate(legal);
  if (options.length === 0) throw new Error("no legal action and no pass available");
  const [pick, next] = nextInt(rng, options.length);
  return [options[pick] as Action, next];
}
