import { useState } from "react";
import type { GameStore } from "../lib/store.js";

/** A `?room=` link (see CopyButton's "Copy invite link" in RoomLobby) skips typing the code. */
function roomCodeFromLink(): string {
  try {
    return new URLSearchParams(window.location.search).get("room") ?? "";
  } catch {
    return "";
  }
}

export function Landing({ store, defaultName }: { readonly store: GameStore; readonly defaultName: string }) {
  const [name, setName] = useState(defaultName);
  const [roomCode, setRoomCode] = useState(roomCodeFromLink);
  const [mode, setMode] = useState<"create" | "join">(roomCode.length > 0 ? "join" : "create");
  const [playerCount, setPlayerCount] = useState<2 | 3 | 4>(2);

  const nameValid = name.trim().length > 0 && name.trim().length <= 24;

  function submit(): void {
    if (!nameValid) return;
    if (mode === "create") {
      store.createRoom(name.trim(), playerCount);
    } else {
      if (roomCode.trim().length === 0) return;
      store.joinRoom(roomCode.trim().toUpperCase(), name.trim());
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0b1f14] p-4">
      <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-2xl">
        <h1 className="mb-1 text-center text-2xl font-bold text-stone-800">Splendor</h1>
        <p className="mb-5 text-center text-xs text-stone-500">
          Unofficial fan project &middot; not affiliated with Space Cowboys / Asmodee
        </p>

        <label className="mb-1 block text-sm font-medium text-stone-700">Your name</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={24}
          placeholder="e.g. Stas"
          className="mb-4 w-full rounded border border-stone-300 px-3 py-2 text-sm"
        />

        <div className="mb-4 flex gap-1 rounded-lg bg-stone-100 p-1">
          <button
            onClick={() => setMode("create")}
            className={`flex-1 rounded py-1.5 text-sm font-semibold transition-colors ${
              mode === "create" ? "bg-white shadow" : "text-stone-500 hover:bg-white/60 hover:text-stone-700"
            }`}
          >
            New game
          </button>
          <button
            onClick={() => setMode("join")}
            className={`flex-1 rounded py-1.5 text-sm font-semibold transition-colors ${
              mode === "join" ? "bg-white shadow" : "text-stone-500 hover:bg-white/60 hover:text-stone-700"
            }`}
          >
            Join a game
          </button>
        </div>

        {mode === "create" ? (
          <div className="mb-5">
            <label className="mb-1 block text-sm font-medium text-stone-700">Players</label>
            <div className="flex gap-2">
              {[2, 3, 4].map((n) => (
                <button
                  key={n}
                  onClick={() => setPlayerCount(n as 2 | 3 | 4)}
                  className={`flex-1 rounded border py-2 text-sm font-semibold transition-colors ${
                    playerCount === n
                      ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                      : "border-stone-300 text-stone-600 hover:border-stone-400 hover:bg-stone-50"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mb-5">
            <label className="mb-1 block text-sm font-medium text-stone-700">Room code</label>
            <input
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value)}
              maxLength={8}
              placeholder="e.g. 7K2QX"
              className="w-full rounded border border-stone-300 px-3 py-2 text-center text-lg font-bold uppercase tracking-widest"
            />
          </div>
        )}

        <button
          onClick={submit}
          disabled={!nameValid || (mode === "join" && roomCode.trim().length === 0)}
          className="w-full rounded bg-emerald-700 py-2.5 font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-40 disabled:hover:bg-emerald-700"
        >
          {mode === "create" ? "Create room" : "Join room"}
        </button>
      </div>
    </div>
  );
}
