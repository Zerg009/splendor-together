import type { RoomState } from "@splendor/protocol";
import { buildInviteLink } from "../lib/clipboard.js";
import type { ChatLine } from "../lib/store.js";
import type { GameStore } from "../lib/store.js";
import { ChatBox } from "./ChatBox.js";
import { CopyButton } from "./CopyButton.js";

export function RoomLobby({
  room,
  mySeat,
  chat,
  store,
}: {
  readonly room: RoomState;
  readonly mySeat: number;
  readonly chat: readonly ChatLine[];
  readonly store: GameStore;
}) {
  const me = room.seats.find((s) => s.seat === mySeat);
  const isHost = me?.isHost ?? false;
  const isFull = room.seats.length === room.maxPlayers;
  const allReady = room.seats.every((s) => s.ready);
  const canStart = isHost && isFull && allReady;

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0b1f14] p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
        <div className="mb-1 flex items-start justify-between gap-2">
          <h1 className="text-xl font-bold text-stone-800">Room {room.roomCode}</h1>
          <button onClick={() => store.startOver()} className="shrink-0 text-xs font-semibold text-stone-400 hover:text-stone-600">
            &larr; Leave
          </button>
        </div>
        <p className="mb-3 text-center text-sm text-stone-500">
          {room.seats.length}/{room.maxPlayers} joined
        </p>

        <div className="mb-4 flex justify-center gap-2">
          <CopyButton text={room.roomCode} label={`Copy code: ${room.roomCode}`} />
          <CopyButton text={buildInviteLink(room.roomCode)} label="Copy invite link" />
        </div>

        <div className="mb-4 flex flex-col gap-2">
          {Array.from({ length: room.maxPlayers }, (_, seat) => {
            const s = room.seats.find((x) => x.seat === seat);
            return (
              <div
                key={seat}
                className={`flex items-center justify-between rounded-lg border px-3 py-2 ${
                  s === undefined ? "border-dashed border-stone-300 text-stone-400" : "border-stone-300"
                }`}
              >
                <span className="text-sm font-medium">
                  {s === undefined
                    ? "Waiting for a player..."
                    : `${s.name}${s.isHost ? " (host)" : ""}${s.seat === mySeat ? " (you)" : ""}${s.connected ? "" : " - disconnected"}`}
                </span>
                {s !== undefined && (
                  <span className={`text-xs font-bold ${s.ready ? "text-emerald-600" : "text-stone-400"}`}>
                    {s.ready ? "Ready" : "Not ready"}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <div className="mb-4 flex gap-2">
          <button
            onClick={() => store.setReady(!(me?.ready ?? false))}
            className="flex-1 rounded border border-stone-300 py-2 text-sm font-semibold text-stone-700 transition-colors hover:border-stone-400 hover:bg-stone-50"
          >
            {me?.ready ? "Unready" : "I'm ready"}
          </button>
          {isHost && (
            <button
              onClick={() => store.startGame()}
              disabled={!canStart}
              className="flex-1 rounded bg-emerald-700 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-40 disabled:hover:bg-emerald-700"
            >
              Start game
            </button>
          )}
        </div>

        <ChatBox chat={chat} mySeat={mySeat} onSend={(t) => store.sendChat(t)} onEmote={(e) => store.sendEmote(e)} />
      </div>
    </div>
  );
}
