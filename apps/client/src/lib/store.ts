import type { Action } from "@splendor/engine";
import type { ClientMessage, PlayerView, RoomState, ServerMessage } from "@splendor/protocol";
import { serverUrl } from "./serverUrl.js";
import { type ConnectionStatus, GameSocket } from "./socket.js";
import { clearSession, loadLastName, loadSession, saveSession } from "./session.js";

export interface ChatLine {
  readonly seat: number | null;
  readonly name: string;
  readonly text: string;
  readonly at: number;
  /** A quick-chat phrase rather than typed chat. Client-local: the server only broadcasts
   *  emotes live and never persists them, so a reconnect does not replay them. */
  readonly emote?: true;
}

export interface EmoteEvent {
  readonly seat: number;
  readonly emote: string;
  readonly at: number;
}

export interface ClientState {
  readonly status: ConnectionStatus;
  readonly mySeat: number | null;
  readonly roomCode: string | null;
  readonly roomState: RoomState | null;
  readonly playerView: PlayerView | null;
  readonly chat: readonly ChatLine[];
  readonly lastEmote: EmoteEvent | null;
  readonly lastError: { readonly code: string; readonly message: string } | null;
  /** True from the moment an action is sent until the server's response is known. The UI
   *  should disable further action submission while this is true, both so the player isn't
   *  double-charged for a slow network and so the actionSeq bookkeeping below stays sound. */
  readonly pendingAction: boolean;
  readonly resuming: boolean;
}

const BLANK_ROOM_STATE: Pick<ClientState, "mySeat" | "roomCode" | "roomState" | "playerView" | "pendingAction"> = {
  mySeat: null,
  roomCode: null,
  roomState: null,
  playerView: null,
  pendingAction: false,
};

const MAX_CHAT_LINES = 200;

/**
 * The single source of truth for the client. Exposed via `getSnapshot`/`subscribe` so React
 * components read it with `useSyncExternalStore` - the store itself has no React dependency.
 *
 * actionSeq bookkeeping: the server's per-seat sequence counter lives in the Room, not in
 * `PlayerView`, so this class keeps its own `nextActionSeq`, re-synced from the server's
 * `joined` message on every connect/rejoin (which is authoritative), and otherwise advanced
 * optimistically on send and rolled back by exactly one on a matching `actionRejected` - the
 * server only ever declines to advance its own counter on a rule rejection, so "rejected ->
 * roll back by one" is always correct without needing to ask the server what it expects.
 */
export class GameStore {
  private state: ClientState = {
    status: "closed",
    ...BLANK_ROOM_STATE,
    chat: [],
    lastEmote: null,
    lastError: null,
    resuming: false,
  };
  private readonly listeners = new Set<() => void>();
  private readonly socket: GameSocket;
  private pendingName: string | null = null;
  private nextActionSeq = 0;

  constructor(url: string = serverUrl()) {
    this.socket = new GameSocket(url);
    this.socket.onStatus((status) => this.patch({ status }));
    this.socket.onMessage((msg) => this.handleMessage(msg));
  }

  getSnapshot = (): ClientState => this.state;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  protected patch(partial: Partial<ClientState>): void {
    this.state = { ...this.state, ...partial };
    for (const listener of this.listeners) listener();
  }

  // -------------------------------------------------------------------
  // lifecycle
  // -------------------------------------------------------------------

  connect(): void {
    this.socket.connect();
  }

  /** If a session was saved from a previous visit, try to resume it. Returns whether it tried. */
  tryResume(): boolean {
    const saved = loadSession();
    if (saved === null) return false;
    this.patch({ resuming: true });
    this.send({ type: "rejoin", roomCode: saved.roomCode, sessionToken: saved.sessionToken });
    return true;
  }

  get lastKnownName(): string {
    return loadLastName();
  }

  // -------------------------------------------------------------------
  // outbound actions
  // -------------------------------------------------------------------

  createRoom(name: string, playerCount: 2 | 3 | 4): void {
    this.pendingName = name;
    this.send({ type: "createRoom", name, playerCount });
  }

  joinRoom(roomCode: string, name: string): void {
    this.pendingName = name;
    this.send({ type: "joinRoom", roomCode, name });
  }

  setReady(ready: boolean): void {
    this.send({ type: "setReady", ready });
  }

  startGame(): void {
    this.send({ type: "startGame" });
  }

  submitAction(action: Action): void {
    const actionSeq = this.nextActionSeq;
    this.nextActionSeq += 1;
    this.patch({ pendingAction: true, lastError: null });
    // Only `takeDifferent.colors` is a readonly array in the engine's Action type (every
    // other field is a scalar or plain object, which TS allows across a readonly boundary);
    // the wire schema infers a mutable array, so that one field needs an explicit copy.
    const wireAction = action.type === "takeDifferent" ? { type: "takeDifferent" as const, colors: [...action.colors] } : action;
    this.send({ type: "gameAction", actionSeq, action: wireAction });
  }

  sendChat(text: string): void {
    const trimmed = text.trim();
    if (trimmed.length === 0) return;
    this.send({ type: "chat", text: trimmed });
  }

  sendEmote(emote: string): void {
    this.send({ type: "emote", emote });
  }

  /** Leaves the current room's association and clears the saved session, for a fresh start. */
  startOver(): void {
    clearSession();
    this.nextActionSeq = 0;
    this.patch({ ...BLANK_ROOM_STATE, lastError: null, resuming: false });
    // The server allows only one room per connection; reconnecting gets a clean slate.
    this.socket.close();
    this.socket.connect();
  }

  dismissError(): void {
    this.patch({ lastError: null });
  }

  private send(message: ClientMessage): void {
    this.socket.send(message);
  }

  // -------------------------------------------------------------------
  // inbound messages
  // -------------------------------------------------------------------

  private handleMessage(msg: ServerMessage): void {
    switch (msg.type) {
      case "joined": {
        this.nextActionSeq = msg.nextActionSeq;
        const name = this.pendingName ?? loadSession()?.name ?? loadLastName();
        this.pendingName = null;
        saveSession({ name, roomCode: msg.roomCode, sessionToken: msg.sessionToken });
        this.patch({ mySeat: msg.seat, roomCode: msg.roomCode, lastError: null, resuming: false });
        return;
      }
      case "roomState":
        this.patch({ roomState: msg.room });
        return;
      case "playerView":
        this.patch({ playerView: msg.view, pendingAction: false });
        return;
      case "actionRejected":
        if (msg.actionSeq === this.nextActionSeq - 1) this.nextActionSeq -= 1;
        this.patch({ pendingAction: false, lastError: { code: msg.code, message: msg.message } });
        return;
      case "chatMessage":
        this.patch({
          chat: [
            ...this.state.chat,
            { seat: msg.seat, name: msg.name, text: msg.text, at: msg.at },
          ].slice(-MAX_CHAT_LINES),
        });
        return;
      case "emoteMessage":
        this.patch({
          lastEmote: { seat: msg.seat, emote: msg.emote, at: msg.at },
          chat: [
            ...this.state.chat,
            {
              seat: msg.seat,
              name: this.state.roomState?.seats[msg.seat]?.name ?? `Seat ${msg.seat + 1}`,
              text: msg.emote,
              at: msg.at,
              emote: true as const,
            },
          ].slice(-MAX_CHAT_LINES),
        });
        return;
      case "error":
        // An error while we have no seat means the resume attempt itself failed (e.g. the
        // room was swept, or the server's secret rotated) - keep retrying a dead session on
        // every reconnect would just loop the same error forever, so drop it here instead.
        if (this.state.mySeat === null) clearSession();
        this.patch({ pendingAction: false, resuming: false, lastError: { code: msg.code, message: msg.message } });
        return;
    }
  }
}
