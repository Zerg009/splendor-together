import { VECTOR_THEME } from "@splendor/art";
import type { GameState } from "@splendor/engine";
import { useMemo } from "react";
import { Board } from "../components/Board.js";
import { useGameState } from "../lib/hooks.js";
import edge from "./seeds/edge.json";
import endgame from "./seeds/endgame.json";
import midgame from "./seeds/midgame.json";
import { LocalGameStore } from "./LocalGameStore.js";

interface Seed {
  readonly state: GameState;
  readonly viewSeat: number;
  readonly names: readonly string[];
}

/**
 * `?seed=<name>` test games - committed starting positions (`scripts/gen-seeds.ts` built these;
 * re-run it to refresh them) that actually play: `LocalGameStore` runs the real engine locally
 * and bots the other seats, so this is a genuine local game from that starting point rather than
 * a frozen screenshot - no server, no other humans, just the one seat you're viewing as.
 */
const SEEDS: Record<string, Seed> = {
  midgame: midgame as Seed,
  endgame: endgame as Seed,
  edge: edge as Seed,
};

export const SEED_NAMES = Object.keys(SEEDS);

function LoadedSeedBoard({ seed, name }: { readonly seed: Seed; readonly name: string }) {
  const store = useMemo(() => new LocalGameStore(seed.state, seed.viewSeat), [seed]);
  const state = useGameState(store);
  if (state.playerView === null) return null;

  return (
    <Board
      view={state.playerView}
      theme={VECTOR_THEME}
      store={store}
      seats={seed.names.map((seatName, i) => ({ seat: i, name: seatName, ready: true, connected: true, isHost: i === 0 }))}
      chat={[]}
      roomCode={`SEED-${name.toUpperCase()}`}
      pendingAction={state.pendingAction}
      errorMessage={state.lastError?.message ?? null}
      onDismissError={() => store.dismissError()}
      onNewGame={() => {
        window.location.search = "";
      }}
    />
  );
}

export function SeedBoard({ name }: { readonly name: string }) {
  const seed = SEEDS[name];

  if (seed === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0b1f14] p-8 text-center text-white">
        <div>
          <p className="mb-2 text-lg font-semibold">No such seed: "{name}"</p>
          <p className="text-sm text-white/70">Try one of: {SEED_NAMES.join(", ")}</p>
        </div>
      </div>
    );
  }

  return <LoadedSeedBoard seed={seed} name={name} />;
}
