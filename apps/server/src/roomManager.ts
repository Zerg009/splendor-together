import { SnapshotStore } from "./persistence.js";
import { type PlayerCount, Room, type RoomError, type SeatRecord } from "./room.js";
import { generateRoomCode, normalizeRoomCode } from "./roomCode.js";
import { verifySessionToken } from "./session.js";

export interface RoomManagerOptions {
  readonly secret: string;
  /** Omit to disable disk persistence entirely (used by tests). */
  readonly snapshotDir?: string;
  /** Rooms with no connected seat are swept after this long. Default: 6 hours. */
  readonly emptyRoomTtlMs?: number;
}

type JoinFailure = { readonly error: "notFound" | RoomError["code"] };
type RejoinFailure = { readonly error: "invalidToken" | "roomNotFound" | "seatMismatch" };

/** Owns every room on this server and the one secret used to sign all their session tokens. */
export class RoomManager {
  private readonly rooms = new Map<string, Room>();
  private readonly secret: string;
  private readonly store: SnapshotStore | null;
  private readonly emptyRoomTtlMs: number;

  constructor(options: RoomManagerOptions) {
    this.secret = options.secret;
    this.store = options.snapshotDir !== undefined ? new SnapshotStore(options.snapshotDir) : null;
    this.emptyRoomTtlMs = options.emptyRoomTtlMs ?? 1000 * 60 * 60 * 6;
  }

  /** Loads any rooms persisted from a previous run. Safe to call even with no store. */
  async init(): Promise<void> {
    if (this.store === null) return;
    await this.store.init();
    for (const snapshot of await this.store.loadAll()) {
      this.rooms.set(snapshot.code, Room.fromSnapshot(snapshot, this.secret));
    }
  }

  get(code: string): Room | undefined {
    return this.rooms.get(normalizeRoomCode(code));
  }

  get size(): number {
    return this.rooms.size;
  }

  createRoom(name: string, playerCount: PlayerCount): { room: Room; seat: SeatRecord } {
    let code = generateRoomCode();
    while (this.rooms.has(code)) code = generateRoomCode();

    const room = new Room(code, playerCount, this.secret);
    const added = room.addSeat(name);
    if (!added.ok) throw new Error("unreachable: a freshly created room cannot already be full");

    this.rooms.set(code, room);
    this.persist(room);
    return { room, seat: added.value };
  }

  joinRoom(code: string, name: string): { room: Room; seat: SeatRecord } | JoinFailure {
    const room = this.rooms.get(normalizeRoomCode(code));
    if (room === undefined) return { error: "notFound" };

    const added = room.addSeat(name);
    if (!added.ok) return { error: added.error.code };

    this.persist(room);
    return { room, seat: added.value };
  }

  /**
   * Resolves a `rejoin` message. The session token embeds its own room code and seat, so a
   * client-supplied room code is cross-checked against the token rather than trusted alone;
   * the final check — comparing against the seat's *currently stored* token — means a token
   * from a room that no longer exists in that shape (recreated, or the server restarted with
   * stale data) cannot resurrect a stale session.
   */
  rejoin(roomCode: string, sessionToken: string): { room: Room; seat: SeatRecord } | RejoinFailure {
    const payload = verifySessionToken(this.secret, sessionToken);
    if (payload === null || normalizeRoomCode(roomCode) !== payload.roomCode) {
      return { error: "invalidToken" };
    }
    const room = this.rooms.get(payload.roomCode);
    if (room === undefined) return { error: "roomNotFound" };

    const seat = room.seatFor(payload.seat);
    if (seat === undefined || seat.sessionToken !== sessionToken) return { error: "seatMismatch" };

    return { room, seat };
  }

  /** Fire-and-forget: a failed snapshot write is logged, never allowed to break gameplay. */
  persist(room: Room): void {
    if (this.store === null) return;
    void this.store.save(room.toSnapshot()).catch((error: unknown) => {
      console.error(`[roomManager] failed to persist room ${room.code}:`, error);
    });
  }

  /** Removes rooms nobody is connected to and that have been quiet past the TTL. */
  sweepStaleRooms(now = Date.now()): string[] {
    const removed: string[] = [];
    for (const [code, room] of this.rooms) {
      if (room.hasNoConnections && now - room.lastActivity > this.emptyRoomTtlMs) {
        this.rooms.delete(code);
        removed.push(code);
        if (this.store !== null) {
          void this.store.remove(code).catch((error: unknown) => {
            console.error(`[roomManager] failed to remove snapshot for ${code}:`, error);
          });
        }
      }
    }
    return removed;
  }
}
