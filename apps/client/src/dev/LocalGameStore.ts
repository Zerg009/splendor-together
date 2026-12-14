import { type Action, type GameState, applyAction } from "@splendor/engine";
import { redactFor } from "@splendor/protocol";
import { GameStore } from "../lib/store.js";
import { chooseBotAction } from "./bot.js";

/**
 * Makes a `?seed=` test game actually playable, not just a frozen screenshot: `submitAction`
 * runs the real engine locally (`applyAction`) instead of sending anywhere, then drives every
 * other seat's turn with the same greedy bot `scripts/gen-seeds.ts` uses to build the seeds, so
 * play comes straight back to the viewing seat rather than stalling on an opponent forever - a
 * genuine local game from that starting point, just with no server or other humans involved.
 *
 * `GameStore`'s own `submitAction`/`sendChat`/etc. all end in `this.send(...)`, which only ever
 * acts on an *open* socket (`GameSocket.send`) - since this is constructed with a URL this class
 * never calls `connect()` on, every inherited method besides the ones overridden here is already
 * a safe no-op, not something that needs its own override to disable.
 */
export class LocalGameStore extends GameStore {
  private local: GameState;
  private readonly mySeat: number;
  private rng: number;

  constructor(initial: GameState, mySeat: number) {
    super("ws://localhost:0");
    this.local = initial;
    this.mySeat = mySeat;
    this.rng = (initial.rng ^ 0x9e3779b9) | 0;
    // A seed is captured at whatever moment made it worth freezing, which is almost never also
    // the viewing seat's own turn (`gen-seeds.ts`'s `viewSeat` is picked for "busiest hand", not
    // "whoever happens to be active") - without this, the very first render would softlock on
    // someone else's turn forever, since bots only otherwise advance in response to the human's
    // own `submitAction`.
    this.driveBotsForward();
    this.patch({ mySeat, playerView: redactFor(this.local, mySeat) });
  }

  /** Plays every seat except `mySeat` (bot `chooseBotAction`) until play comes back to `mySeat`
   *  or the game ends. `legalActions` (and so `chooseBotAction`) only ever returns real options
   *  for `state.active`, which stays pinned to whoever still owes an action even mid-discard or
   *  mid-noble-choice, so this can't skip a step a seat still owes. */
  private driveBotsForward(): void {
    let guard = 0;
    while (this.local.phase !== "finished" && this.local.active !== this.mySeat && guard < 500) {
      const [botAction, nextRng] = chooseBotAction(this.local, this.local.active, this.rng);
      this.rng = nextRng;
      const botResult = applyAction(this.local, this.local.active, botAction);
      if (!botResult.ok) break; // a bot bug shouldn't wedge the human's own turn
      this.local = botResult.value;
      guard++;
    }
  }

  override submitAction(action: Action): void {
    const result = applyAction(this.local, this.mySeat, action);
    if (!result.ok) {
      this.patch({ lastError: { code: result.error.code, message: result.error.message } });
      return;
    }
    this.local = result.value;
    this.driveBotsForward();
    this.patch({ playerView: redactFor(this.local, this.mySeat), pendingAction: false, lastError: null });
  }
}
