import { describe, expect, it } from "vitest";
import { RoomManager } from "../src/roomManager.js";

const SECRET = "test-secret";

describe("RoomManager", () => {
  it("creates a room with a short, unambiguous code and seats the creator as host", () => {
    const manager = new RoomManager({ secret: SECRET });
    const { room, seat } = manager.createRoom("Stas", 3);
    expect(room.code).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{5}$/);
    expect(room.hostSeat()).toBe(seat.seat);
    expect(manager.get(room.code)).toBe(room);
  });

  it("looks a room up case-insensitively and trims whitespace", () => {
    const manager = new RoomManager({ secret: SECRET });
    const { room } = manager.createRoom("Stas", 2);
    expect(manager.get(room.code.toLowerCase())).toBe(room);
    expect(manager.get(` ${room.code} `)).toBe(room);
  });

  it("joins a second seat into an existing room", () => {
    const manager = new RoomManager({ secret: SECRET });
    const { room } = manager.createRoom("Stas", 2);
    const result = manager.joinRoom(room.code, "Alex");
    expect("error" in result).toBe(false);
    if (!("error" in result)) {
      expect(result.seat.seat).toBe(1);
      expect(result.room).toBe(room);
    }
  });

  it("reports notFound for an unknown room code", () => {
    const manager = new RoomManager({ secret: SECRET });
    const result = manager.joinRoom("ZZZZZ", "Alex");
    expect(result).toEqual({ error: "notFound" });
  });

  it("reports roomFull once every seat is taken", () => {
    const manager = new RoomManager({ secret: SECRET });
    const { room } = manager.createRoom("Stas", 2);
    manager.joinRoom(room.code, "Alex");
    const third = manager.joinRoom(room.code, "Jo");
    expect(third).toEqual({ error: "roomFull" });
  });

  it("never reuses a room code while the first room is still live", () => {
    const manager = new RoomManager({ secret: SECRET });
    const codes = new Set<string>();
    for (let i = 0; i < 50; i++) {
      codes.add(manager.createRoom(`p${i}`, 2).room.code);
    }
    expect(codes.size).toBe(50);
  });

  describe("rejoin", () => {
    it("resolves a valid token back to its room and seat", () => {
      const manager = new RoomManager({ secret: SECRET });
      const { room, seat } = manager.createRoom("Stas", 2);
      const result = manager.rejoin(room.code, seat.sessionToken);
      expect("error" in result).toBe(false);
      if (!("error" in result)) {
        expect(result.room).toBe(room);
        expect(result.seat.seat).toBe(0);
      }
    });

    it("rejects a token signed by a different server secret", () => {
      const manager = new RoomManager({ secret: SECRET });
      const other = new RoomManager({ secret: "a-different-secret" });
      const { room, seat } = other.createRoom("Stas", 2);
      const result = manager.rejoin(room.code, seat.sessionToken);
      expect(result).toEqual({ error: "invalidToken" });
    });

    it("rejects a token whose embedded room code does not match the one supplied", () => {
      const manager = new RoomManager({ secret: SECRET });
      const { seat } = manager.createRoom("Stas", 2);
      const result = manager.rejoin("ZZZZZ", seat.sessionToken);
      expect(result).toEqual({ error: "invalidToken" });
    });

    it("rejects a token for a room that no longer exists", () => {
      const manager = new RoomManager({ secret: SECRET });
      const { room, seat } = manager.createRoom("Stas", 2);
      room.markConnected(0, false); // sweeping only removes rooms nobody is connected to
      manager.sweepStaleRooms(Date.now() + 1000 * 60 * 60 * 24); // force-expire it
      const result = manager.rejoin(room.code, seat.sessionToken);
      expect(result).toEqual({ error: "roomNotFound" });
    });

    it("rejects a stale token once the seat has a newer one (e.g. after a server restart re-created it)", () => {
      const manager = new RoomManager({ secret: SECRET });
      const { room, seat } = manager.createRoom("Stas", 2);
      const staleToken = seat.sessionToken;
      // simulate the seat's token having been rotated underneath this old one
      const current = room.seatFor(0);
      if (current) current.sessionToken = "a-newer-token-not-matching-the-old-one";
      const result = manager.rejoin(room.code, staleToken);
      expect(result).toEqual({ error: "seatMismatch" });
    });
  });

  describe("sweeping", () => {
    it("removes rooms with no connections once the TTL has elapsed", () => {
      const manager = new RoomManager({ secret: SECRET, emptyRoomTtlMs: 1000 });
      const { room } = manager.createRoom("Stas", 2);
      room.markConnected(0, false);

      expect(manager.sweepStaleRooms(Date.now())).toEqual([]);
      expect(manager.get(room.code)).toBe(room);

      const removed = manager.sweepStaleRooms(Date.now() + 2000);
      expect(removed).toEqual([room.code]);
      expect(manager.get(room.code)).toBeUndefined();
    });

    it("never removes a room that still has a connected seat", () => {
      const manager = new RoomManager({ secret: SECRET, emptyRoomTtlMs: 1 });
      const { room } = manager.createRoom("Stas", 2); // seat 0 starts connected
      const removed = manager.sweepStaleRooms(Date.now() + 1_000_000);
      expect(removed).toEqual([]);
      expect(manager.get(room.code)).toBe(room);
    });
  });
});
