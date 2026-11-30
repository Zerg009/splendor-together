import { describe, expect, it } from "vitest";
import { Room } from "../src/room.js";

const SECRET = "test-secret";

function lobbyOf(playerCount: 2 | 3 | 4, names: readonly string[]): Room {
  const room = new Room("ABCDE", playerCount, SECRET);
  for (const name of names) {
    const added = room.addSeat(name);
    if (!added.ok) throw new Error(added.error.code);
  }
  return room;
}

describe("lobby", () => {
  it("seats players in order, seat 0 is host while everyone is connected", () => {
    const room = lobbyOf(3, ["Stas", "Alex", "Jo"]);
    expect(room.hostSeat()).toBe(0);
    expect(room.seats.map((s) => [s.seat, s.name])).toEqual([
      [0, "Stas"],
      [1, "Alex"],
      [2, "Jo"],
    ]);
  });

  it("refuses a seat once the room is full", () => {
    const room = lobbyOf(2, ["Stas", "Alex"]);
    const result = room.addSeat("Jo");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("roomFull");
  });

  it("issues a distinct, verifiable session token per seat", () => {
    const room = lobbyOf(2, ["Stas", "Alex"]);
    const tokens = room.seats.map((s) => s.sessionToken);
    expect(new Set(tokens).size).toBe(2);
  });

  it("cannot start until every seat is filled and ready", () => {
    const room = lobbyOf(3, ["Stas", "Alex"]);
    expect(room.canStart()).toBe(false);

    const third = room.addSeat("Jo");
    if (!third.ok) throw new Error("setup failed");
    expect(room.canStart()).toBe(false); // full, but nobody is ready yet

    room.setReady(0, true);
    room.setReady(1, true);
    expect(room.canStart()).toBe(false); // seat 2 still not ready

    room.setReady(2, true);
    expect(room.canStart()).toBe(true);
  });

  it("only the host may start the game", () => {
    const room = lobbyOf(2, ["Stas", "Alex"]);
    room.setReady(0, true);
    room.setReady(1, true);

    const byGuest = room.startGame(1);
    expect(byGuest.ok).toBe(false);
    if (!byGuest.ok) expect(byGuest.error.code).toBe("notHost");
    expect(room.phase).toBe("lobby");

    const byHost = room.startGame(0, 42);
    expect(byHost.ok).toBe(true);
    expect(room.phase).toBe("inGame");
  });

  it("hands host to the next connected seat when the host disconnects, so the room never softlocks", () => {
    const room = lobbyOf(3, ["Stas", "Alex", "Jo"]);
    expect(room.hostSeat()).toBe(0);

    // everyone readies up while still connected (ready survives a later disconnect)
    room.setReady(0, true);
    room.setReady(1, true);
    room.setReady(2, true);

    room.markConnected(0, false); // the host (seat 0) disconnects before actually starting
    expect(room.hostSeat()).toBe(1);

    // the old host can no longer start the game...
    const byOldHost = room.startGame(0);
    expect(byOldHost.ok).toBe(false);
    if (!byOldHost.ok) expect(byOldHost.error.code).toBe("notHost");

    // ...but the new host can
    const byNewHost = room.startGame(1, 7);
    expect(byNewHost.ok).toBe(true);
    expect(room.phase).toBe("inGame");
  });

  it("hands host back once the original host reconnects, since it's always the lowest connected seat", () => {
    const room = lobbyOf(2, ["Stas", "Alex"]);
    room.markConnected(0, false);
    expect(room.hostSeat()).toBe(1);

    room.markConnected(0, true);
    expect(room.hostSeat()).toBe(0);
  });

  it("cascades host to the next seat again if the newly-promoted host also disconnects", () => {
    const room = lobbyOf(3, ["Stas", "Alex", "Jo"]);
    room.markConnected(0, false);
    room.markConnected(1, false);
    expect(room.hostSeat()).toBe(2);
  });

  it("falls back to seat 0 as a placeholder when nobody at all is connected", () => {
    const room = lobbyOf(2, ["Stas", "Alex"]);
    room.markConnected(0, false);
    room.markConnected(1, false);
    expect(room.hostSeat()).toBe(0);
  });

  it("reflects the current host in the public room view, not whoever created the room", () => {
    const room = lobbyOf(2, ["Stas", "Alex"]);
    room.markConnected(0, false);
    const view = room.roomStateView();
    expect(view.seats.find((s) => s.seat === 0)?.isHost).toBe(false);
    expect(view.seats.find((s) => s.seat === 1)?.isHost).toBe(true);
  });

  it("refuses to start with missing seats or an unready player", () => {
    const empty = lobbyOf(3, ["Stas"]);
    expect(empty.startGame(0).ok).toBe(false);

    const unready = lobbyOf(2, ["Stas", "Alex"]);
    unready.setReady(0, true);
    const result = unready.startGame(0);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("notAllReady");
  });

  it("refuses to add a seat or change readiness once the game has started", () => {
    const room = lobbyOf(2, ["Stas", "Alex"]);
    room.setReady(0, true);
    room.setReady(1, true);
    room.startGame(0, 1);

    const lateJoin = room.addSeat("Jo");
    expect(lateJoin.ok).toBe(false);
    if (!lateJoin.ok) expect(lateJoin.error.code).toBe("alreadyStarted");

    const lateReady = room.setReady(0, false);
    expect(lateReady.ok).toBe(false);
  });

  it("builds a public RoomState view with no secret fields", () => {
    const room = lobbyOf(2, ["Stas", "Alex"]);
    const view = room.roomStateView();
    expect(view).toEqual({
      roomCode: "ABCDE",
      maxPlayers: 2,
      phase: "lobby",
      seats: [
        { seat: 0, name: "Stas", ready: false, connected: true, isHost: true },
        { seat: 1, name: "Alex", ready: false, connected: true, isHost: false },
      ],
    });
    expect(JSON.stringify(view)).not.toContain(room.seats[0]?.sessionToken);
  });
});

describe("gameplay via the room", () => {
  function startedGame(): Room {
    const room = lobbyOf(2, ["Stas", "Alex"]);
    room.setReady(0, true);
    room.setReady(1, true);
    room.startGame(0, 7);
    return room;
  }

  it("applies a legal action and advances the engine state", () => {
    const room = startedGame();
    const outcome = room.applyGameAction(0, 0, { type: "takeTwo", color: "ruby" });
    expect(outcome.kind).toBe("applied");
    if (outcome.kind === "applied") {
      expect(outcome.state.players[0]?.tokens.ruby).toBe(2);
      expect(outcome.state.active).toBe(1);
    }
  });

  it("rejects an illegal action without advancing the sequence", () => {
    const room = startedGame();
    const outcome = room.applyGameAction(0, 0, { type: "chooseNoble", nobleId: "anne" });
    expect(outcome.kind).toBe("rejected");
    expect(room.seatFor(0)?.nextExpectedSeq).toBe(0);
  });

  it("rejects an action from the wrong seat as a room-level error", () => {
    const room = startedGame();
    // seat 1 tries to act on seat 0's turn - this is a *room* bookkeeping concern (wrong
    // actionSeq expectations live per-seat) layered over the engine's own notYourTurn check.
    const outcome = room.applyGameAction(1, 0, { type: "takeTwo", color: "ruby" });
    expect(outcome.kind).toBe("rejected");
    if (outcome.kind === "rejected") expect(outcome.error.code).toBe("notYourTurn");
  });

  it("treats a replayed actionSeq as a no-op, not a re-application", () => {
    const room = startedGame();
    const first = room.applyGameAction(0, 0, { type: "takeTwo", color: "ruby" });
    expect(first.kind).toBe("applied");

    const replay = room.applyGameAction(0, 0, { type: "takeTwo", color: "ruby" });
    expect(replay.kind).toBe("replay");
    if (replay.kind === "replay") {
      expect(replay.state.players[0]?.tokens.ruby).toBe(2); // unchanged, not 4
    }
  });

  it("rejects a sequence that skips ahead", () => {
    const room = startedGame();
    const outcome = room.applyGameAction(0, 5, { type: "takeTwo", color: "ruby" });
    expect(outcome.kind).toBe("roomError");
    if (outcome.kind === "roomError") expect(outcome.error.code).toBe("sequenceGap");
  });

  it("refuses game actions once the room is back in the lobby phase (not yet started)", () => {
    const room = lobbyOf(2, ["Stas", "Alex"]);
    const outcome = room.applyGameAction(0, 0, { type: "takeTwo", color: "ruby" });
    expect(outcome.kind).toBe("roomError");
    if (outcome.kind === "roomError") expect(outcome.error.code).toBe("notInGame");
  });

  it("produces a different redacted view per seat", () => {
    const room = startedGame();
    room.applyGameAction(0, 0, { type: "reserve", source: { kind: "deck", tier: 2 } });
    const viewA = room.playerView(0);
    const viewB = room.playerView(1);
    expect(JSON.stringify(viewA)).not.toBe(JSON.stringify(viewB));
  });
});

describe("connection tracking", () => {
  it("marks seats disconnected and reconnected without losing their data", () => {
    const room = lobbyOf(2, ["Stas", "Alex"]);
    expect(room.hasNoConnections).toBe(false);

    room.markConnected(0, false);
    room.markConnected(1, false);
    expect(room.hasNoConnections).toBe(true);
    expect(room.seatFor(0)?.name).toBe("Stas");

    room.markConnected(0, true);
    expect(room.hasNoConnections).toBe(false);
  });
});

describe("snapshots", () => {
  it("round-trips a lobby room through toSnapshot/fromSnapshot", () => {
    const room = lobbyOf(3, ["Stas", "Alex", "Jo"]);
    room.setReady(0, true);
    room.addChat(1, "Alex", "hi");

    const restored = Room.fromSnapshot(room.toSnapshot(), SECRET);
    expect(restored.code).toBe(room.code);
    expect(restored.seats.map((s) => [s.name, s.ready])).toEqual(room.seats.map((s) => [s.name, s.ready]));
    expect(restored.chat).toEqual(room.chat);
    // nobody is actually connected right after loading from disk
    expect(restored.seats.every((s) => !s.connected)).toBe(true);
  });

  it("round-trips an in-progress game, including the engine state", () => {
    const room = lobbyOf(2, ["Stas", "Alex"]);
    room.setReady(0, true);
    room.setReady(1, true);
    room.startGame(0, 99);
    room.applyGameAction(0, 0, { type: "takeTwo", color: "ruby" });

    const restored = Room.fromSnapshot(room.toSnapshot(), SECRET);
    expect(restored.phase).toBe("inGame");
    expect(restored.state).toEqual(room.state);
    expect(restored.seatFor(0)?.nextExpectedSeq).toBe(1);
  });

  it("preserves session tokens across a restore, so old tokens keep working", () => {
    const room = lobbyOf(2, ["Stas", "Alex"]);
    const tokenBefore = room.seats[0]?.sessionToken;
    const restored = Room.fromSnapshot(room.toSnapshot(), SECRET);
    expect(restored.seatFor(0)?.sessionToken).toBe(tokenBefore);
  });
});
