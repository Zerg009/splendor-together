import { useSyncExternalStore } from "react";
import type { GameStore } from "./store.js";

export function useGameState(store: GameStore) {
  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}
