import { VECTOR_THEME } from "@splendor/art";
import { useEffect, useMemo } from "react";
import { Board } from "./components/Board.js";
import { EmoteToast } from "./components/EmoteToast.js";
import { Landing } from "./components/Landing.js";
import { RoomLobby } from "./components/RoomLobby.js";
import { useGameState } from "./lib/hooks.js";
import { GameStore } from "./lib/store.js";

function ConnectionBanner({ status }: { readonly status: "connecting" | "open" | "closed" }) {
  if (status === "open") return null;
  return (
    <div className="fixed inset-x-0 top-0 z-50 bg-amber-600 py-1 text-center text-xs font-semibold text-white">
      {status === "connecting" ? "Connecting to the server..." : "Connection lost - retrying..."}
    </div>
  );
}

export default function App() {
  const store = useMemo(() => new GameStore(), []);
  const state = useGameState(store);

  useEffect(() => {
    store.connect();
  }, [store]);

  // Every time the socket (re)opens it is a brand-new connection with no server-side room
  // association yet, regardless of what this component still remembers - so a saved session
  // is resumed on every "open" transition, not just the first one. This is what makes a
  // dropped wifi connection resume the same seat instead of stranding the player.
  useEffect(() => {
    if (state.status === "open") store.tryResume();
  }, [state.status, store]);

  const theme = VECTOR_THEME;

  const names = useMemo(() => {
    const byRoom = state.roomState?.seats.map((s) => s.name) ?? [];
    return byRoom;
  }, [state.roomState]);

  // A friend alt-tabbed away while waiting won't see the board, so the tab title is the one
  // place that still reaches them: it's the only thing that changes outside the page itself.
  useEffect(() => {
    const view = state.playerView;
    if (view === null || view.phase === "finished") {
      document.title = "Splendor";
    } else if (view.active === view.seat) {
      document.title = "Your turn! - Splendor";
    } else {
      document.title = `${names[view.active] ?? "Opponent"}'s turn - Splendor`;
    }
  }, [state.playerView, names]);

  let screen: React.ReactNode;
  if (state.mySeat === null) {
    if (state.resuming) {
      screen = (
        <div className="flex min-h-screen items-center justify-center bg-[#0b1f14] text-white">Resuming your session...</div>
      );
    } else {
      screen = <Landing store={store} defaultName={store.lastKnownName} />;
    }
  } else if (state.roomState?.phase === "inGame" && state.playerView !== null) {
    screen = (
      <Board
        view={state.playerView}
        theme={theme}
        store={store}
        seats={state.roomState?.seats ?? []}
        chat={state.chat}
        roomCode={state.roomCode}
        pendingAction={state.pendingAction}
        errorMessage={state.lastError?.message ?? null}
        onDismissError={() => store.dismissError()}
        onNewGame={() => store.startOver()}
      />
    );
  } else if (state.roomState !== null) {
    screen = <RoomLobby room={state.roomState} mySeat={state.mySeat} chat={state.chat} store={store} />;
  } else {
    screen = <div className="flex min-h-screen items-center justify-center bg-[#0b1f14] text-white">Loading...</div>;
  }

  return (
    <>
      <ConnectionBanner status={state.status} />
      <EmoteToast emote={state.lastEmote} names={names} />
      {screen}
    </>
  );
}
