import { randomInt } from "node:crypto";
import { type Action, type GameState, type RuleError, applyAction, createGame } from "@splendor/engine";
import { type PlayerView, type RoomState, redactFor } from "@splendor/protocol";
import { createSessionToken } from "./session.js";

export type PlayerCount = 2 | 3 | 4;

export interface SeatRecord {
  readonly seat: number;
  name: string;
  ready: boolean;
  connected: boolean;
  sessionToken: string;
  /** The next actionSeq this seat is expected to send; see applyGameAction. */
  nextExpectedSeq: number;
}

export interface ChatEntry {
  readonly seat: number | null;
  readonly name: string;
  readonly text: string;
  readonly at: number;
}

const MAX_CHAT_HISTORY = 100;
const MAX_PLAYERS_HARD_CAP = 4;

export type RoomError =
  | { readonly code: "roomFull" }
  | { readonly code: "notHost" }
  | { readonly code: "notEnoughPlayers" }
  | { readonly code: "notAllReady" }
  | { readonly code: "alreadyStarted" }
  | { readonly code: "notInGame" }
  | { readonly code: "noSuchSeat" }
  | { readonly code: "sequenceGap"; readonly expected: number; readonly got: number };

type Outcome<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: RoomError };
const ok = <T>(value: T): Outcome<T> => ({ ok: true, value });
const fail = <T = never>(error: RoomError): Outcome<T> => ({ ok: false, error });

/** The result of applying one client-submitted game action to a room. */
export type ApplyResult =
  | { readonly kind: "applied"; readonly state: GameState }
  /** The actionSeq had already been applied (a retried send after a dropped ack); the
   *  caller should just resend the current view rather than treat this as new progress. */
  | { readonly kind: "replay"; readonly state: GameState }
  | { readonly kind: "rejected"; readonly error: RuleError }
  | { readonly kind: "roomError"; readonly error: RoomError };

export interface RoomSnapshot {
  readonly code: string;
  readonly maxPlayers: PlayerCount;
  readonly createdAt: number;
  readonly lastActivity: number;
  readonly phase: "lobby" | "inGame";
  readonly seats: readonly SeatRecord[];
  readonly chat: readonly ChatEntry[];
  readonly state: GameState | null;
}

/**
 * All the state for one game room. Deliberately holds no socket objects: a seat's
 * `connected` flag is the only thing this class knows about the network, so it can be
 * driven by tests directly and persisted to disk without touching anything live.
 */
export class Room {
  readonly code: string;
  readonly maxPlayers: PlayerCount;
  readonly createdAt: number;
  lastActivity: number;
  phase: "lobby" | "inGame" = "lobby";
  state: GameState | null = null;
  seats: SeatRecord[] = [];
  chat: ChatEntry[] = [];

  private readonly secret: string;

  constructor(code: string, maxPlayers: PlayerCount, secret: string, createdAt = Date.now()) {
    this.code = code;
    this.maxPlayers = maxPlayers;
    this.secret = secret;
    this.createdAt = createdAt;
    this.lastActivity = createdAt;
  }

  get isFull(): boolean {
    return this.seats.length >= this.maxPlayers;
  }

  /** No seat currently has a live connection; a candidate for sweeping after a timeout. */
  get hasNoConnections(): boolean {
    return this.seats.every((s) => !s.connected);
  }

  touch(): void {
    this.lastActivity = Date.now();
  }

  addSeat(name: string): Outcome<SeatRecord> {
    if (this.phase !== "lobby") return fail({ code: "alreadyStarted" });
    if (this.isFull) return fail({ code: "roomFull" });

    const seat = this.seats.length;
    const record: SeatRecord = {
      seat,
      name,
      ready: false,
      connected: true,
      sessionToken: createSessionToken(this.secret, this.code, seat),
      nextExpectedSeq: 0,
    };
    this.seats.push(record);
    this.touch();
    return ok(record);
  }

  seatFor(seatIndex: number): SeatRecord | undefined {
    return this.seats[seatIndex];
  }

  setReady(seat: number, ready: boolean): Outcome<void> {
    const record = this.seatFor(seat);
    if (record === undefined) return fail({ code: "noSuchSeat" });
    if (this.phase !== "lobby") return fail({ code: "alreadyStarted" });
    record.ready = ready;
    this.touch();
    return ok(undefined);
  }

  markConnected(seat: number, connected: boolean): void {
    const record = this.seatFor(seat);
    if (record === undefined) return;
    record.connected = connected;
    this.touch();
  }

  canStart(): boolean {
    return this.phase === "lobby" && this.seats.length === this.maxPlayers && this.seats.every((s) => s.ready);
  }

  /**
   * The host is not a fixed identity - it's whoever currently holds the lowest-numbered
   * *connected* seat, recomputed fresh every time this is called. That makes a disconnected
   * host's seat automatically hand control to someone still present, with no separate
   * reassignment step to get wrong and no stale "host" flag that could drift from reality:
   * the room simply can never get stuck with a host who isn't there to start it.
   */
  hostSeat(): number | undefined {
    const connected = this.seats.filter((s) => s.connected);
    if (connected.length > 0) {
      return connected.reduce((lowest, s) => (s.seat < lowest.seat ? s : lowest)).seat;
    }
    return this.seats[0]?.seat;
  }

  /** Only the current host may start the game, and only once every seat is full and ready. */
  startGame(requesterSeat: number, seedOverride?: number): Outcome<GameState> {
    if (this.phase !== "lobby") return fail({ code: "alreadyStarted" });
    if (requesterSeat !== this.hostSeat()) return fail({ code: "notHost" });
    if (this.seats.length < this.maxPlayers) return fail({ code: "notEnoughPlayers" });
    if (!this.seats.every((s) => s.ready)) return fail({ code: "notAllReady" });

    const seed = seedOverride ?? randomInt(2 ** 31 - 1);
    this.state = createGame({ playerCount: this.maxPlayers, seed });
    this.phase = "inGame";
    this.touch();
    return ok(this.state);
  }

  /**
   * Applies one game action submitted by `seat`, enforcing the actionSeq protocol: a seq
   * below what's expected is a harmless retry (the client resent after a dropped ack and
   * should just be shown the current state again); a seq above is a gap the client should
   * never produce and is rejected outright; only an exact match reaches the engine.
   */
  applyGameAction(seat: number, actionSeq: number, action: Action): ApplyResult {
    if (this.phase !== "inGame" || this.state === null) {
      return { kind: "roomError", error: { code: "notInGame" } };
    }
    const record = this.seatFor(seat);
    if (record === undefined) return { kind: "roomError", error: { code: "noSuchSeat" } };

    if (actionSeq < record.nextExpectedSeq) {
      return { kind: "replay", state: this.state };
    }
    if (actionSeq > record.nextExpectedSeq) {
      return { kind: "roomError", error: { code: "sequenceGap", expected: record.nextExpectedSeq, got: actionSeq } };
    }

    const result = applyAction(this.state, seat, action);
    if (!result.ok) return { kind: "rejected", error: result.error };

    this.state = result.value;
    record.nextExpectedSeq += 1;
    this.touch();
    return { kind: "applied", state: this.state };
  }

  addChat(seat: number | null, name: string, text: string): ChatEntry {
    const entry: ChatEntry = { seat, name, text, at: Date.now() };
    this.chat.push(entry);
    if (this.chat.length > MAX_CHAT_HISTORY) this.chat.shift();
    this.touch();
    return entry;
  }

  roomStateView(): RoomState {
    const hostSeat = this.hostSeat();
    return {
      roomCode: this.code,
      maxPlayers: this.maxPlayers,
      phase: this.phase,
      seats: this.seats.map((s) => ({
        seat: s.seat,
        name: s.name,
        ready: s.ready,
        connected: s.connected,
        isHost: s.seat === hostSeat,
      })),
    };
  }

  playerView(seat: number): PlayerView | null {
    if (this.state === null) return null;
    return redactFor(this.state, seat);
  }

  toSnapshot(): RoomSnapshot {
    return {
      code: this.code,
      maxPlayers: this.maxPlayers,
      createdAt: this.createdAt,
      lastActivity: this.lastActivity,
      phase: this.phase,
      seats: this.seats.map((s) => ({ ...s })),
      chat: this.chat.map((c) => ({ ...c })),
      state: this.state,
    };
  }

  static fromSnapshot(snapshot: RoomSnapshot, secret: string): Room {
    const room = new Room(snapshot.code, snapshot.maxPlayers, secret, snapshot.createdAt);
    room.lastActivity = snapshot.lastActivity;
    room.phase = snapshot.phase;
    room.state = snapshot.state;
    room.chat = [...snapshot.chat];
    // Nobody holds a live socket right after loading from disk; clients rejoin to reconnect.
    room.seats = snapshot.seats.map((s) => ({ ...s, connected: false }));
    return room;
  }
}

export function isValidPlayerCount(n: number): n is PlayerCount {
  return n >= 2 && n <= MAX_PLAYERS_HARD_CAP;
}
