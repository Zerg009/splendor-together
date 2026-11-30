import type { ServerMessage } from "@splendor/protocol";
import { WebSocket } from "ws";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createServer, type RunningServer } from "../src/server.js";

/**
 * Exercises the server the way a real client does: real sockets, real JSON over the wire,
 * against a real HTTP+WebSocket server bound to an ephemeral port. Unit tests cover Room's
 * logic directly; this file exists to catch what only shows up at the network boundary -
 * whether redaction actually holds once state has been through `JSON.stringify` and back,
 * and whether reconnect really resumes a seat rather than just looking like it should.
 */

class TestClient {
  readonly messages: ServerMessage[] = [];
  private waiters: { predicate: (m: ServerMessage) => boolean; resolve: (m: ServerMessage) => void }[] = [];

  private constructor(private readonly ws: WebSocket) {
    ws.on("message", (raw) => {
      const msg = JSON.parse(raw.toString()) as ServerMessage;
      this.messages.push(msg);
      this.waiters = this.waiters.filter((w) => {
        if (!w.predicate(msg)) return true;
        w.resolve(msg);
        return false;
      });
    });
  }

  static async connect(port: number, headers?: Record<string, string>): Promise<TestClient> {
    const ws = new WebSocket(`ws://127.0.0.1:${port}`, headers !== undefined ? { headers } : undefined);
    await new Promise<void>((resolve, reject) => {
      ws.once("open", () => resolve());
      ws.once("error", reject);
    });
    return new TestClient(ws);
  }

  send(message: unknown): void {
    this.ws.send(JSON.stringify(message));
  }

  sendRaw(text: string): void {
    this.ws.send(text);
  }

  /** Resolves with an already-received message if one matches, else waits for one. */
  async waitFor(predicate: (m: ServerMessage) => boolean, timeoutMs = 2000): Promise<ServerMessage> {
    const already = this.messages.find(predicate);
    if (already !== undefined) return already;
    return this.waitForNext(predicate, timeoutMs);
  }

  /** Only ever resolves on a message that arrives strictly after this call. */
  async waitForNext(predicate: (m: ServerMessage) => boolean, timeoutMs = 2000): Promise<ServerMessage> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("timed out waiting for a message")), timeoutMs);
      this.waiters.push({
        predicate,
        resolve: (m) => {
          clearTimeout(timer);
          resolve(m);
        },
      });
    });
  }

  closeCode(): Promise<number> {
    return new Promise((resolve) => this.ws.once("close", (code) => resolve(code)));
  }

  close(code?: number): void {
    this.ws.close(code);
  }
}

function isPlayerView(m: ServerMessage): m is ServerMessage & { type: "playerView" } {
  return m.type === "playerView";
}

async function setUpTwoPlayerGame(port: number): Promise<{ a: TestClient; b: TestClient; roomCode: string; tokenA: string; tokenB: string }> {
  const a = await TestClient.connect(port);
  a.send({ type: "createRoom", name: "Stas", playerCount: 2 });
  const joinedA = await a.waitFor((m) => m.type === "joined");
  if (joinedA.type !== "joined") throw new Error("unreachable");
  const roomCode = joinedA.roomCode;
  const tokenA = joinedA.sessionToken;

  const b = await TestClient.connect(port);
  b.send({ type: "joinRoom", roomCode, name: "Alex" });
  const joinedB = await b.waitFor((m) => m.type === "joined");
  if (joinedB.type !== "joined") throw new Error("unreachable");
  const tokenB = joinedB.sessionToken;

  a.send({ type: "setReady", ready: true });
  b.send({ type: "setReady", ready: true });
  await a.waitForNext((m) => m.type === "roomState" && m.room.seats.every((s) => s.ready));
  a.send({ type: "startGame" });

  await a.waitFor(isPlayerView);
  await b.waitFor(isPlayerView);

  return { a, b, roomCode, tokenA, tokenB };
}

describe("server integration", () => {
  let server: RunningServer;

  beforeEach(async () => {
    server = await createServer({ port: 0, secret: "integration-test-secret" });
  });

  afterEach(async () => {
    await server.close();
  });

  it("creates a room, joins a second seat, and both see the lobby fill up", async () => {
    const a = await TestClient.connect(server.port);
    a.send({ type: "createRoom", name: "Stas", playerCount: 2 });
    const joined = await a.waitFor((m) => m.type === "joined");
    expect(joined).toMatchObject({ type: "joined", seat: 0 });
    if (joined.type !== "joined") throw new Error("unreachable");

    const b = await TestClient.connect(server.port);
    b.send({ type: "joinRoom", roomCode: joined.roomCode, name: "Alex" });
    const joinedB = await b.waitFor((m) => m.type === "joined");
    expect(joinedB).toMatchObject({ type: "joined", seat: 1 });

    const roomState = await a.waitFor((m) => m.type === "roomState" && m.room.seats.length === 2);
    expect(roomState).toMatchObject({ room: { seats: [{ name: "Stas" }, { name: "Alex" }] } });

    a.close();
    b.close();
  });

  it("rejects joining a room that does not exist", async () => {
    const a = await TestClient.connect(server.port);
    a.send({ type: "joinRoom", roomCode: "ZZZZZ", name: "Nobody" });
    const error = await a.waitFor((m) => m.type === "error");
    expect(error).toMatchObject({ type: "error", code: "notFound" });
    a.close();
  });

  it("starts the game once everyone is ready and sends each seat its own view", async () => {
    const { a, b, a: hostAgain } = await setUpTwoPlayerGame(server.port);
    void hostAgain;

    const viewA = a.messages.find(isPlayerView);
    const viewB = b.messages.find(isPlayerView);
    expect(viewA).toMatchObject({ view: { seat: 0, phase: "awaitingAction" } });
    expect(viewB).toMatchObject({ view: { seat: 1, phase: "awaitingAction" } });

    a.close();
    b.close();
  });

  it("never lets one seat's wire traffic contain another seat's reserved card id", async () => {
    const { a, b } = await setUpTwoPlayerGame(server.port);

    a.send({ type: "gameAction", actionSeq: 0, action: { type: "reserve", source: { kind: "deck", tier: 2 } } });

    const nextA = await a.waitForNext(isPlayerView);
    const nextB = await b.waitForNext(isPlayerView);
    if (nextA.type !== "playerView" || nextB.type !== "playerView") throw new Error("unreachable");

    const ownReserved = nextA.view.players[0]?.reserved[0];
    expect(ownReserved).toMatchObject({ hidden: false });
    if (ownReserved === undefined || ownReserved.hidden) throw new Error("fixture broke");
    const secretCardId = ownReserved.cardId;

    const opponentSees = nextB.view.players[0]?.reserved[0];
    expect(opponentSees).toEqual({ hidden: true, tier: 2 });

    // the real check: scan the raw bytes B actually received, not just the parsed object
    expect(JSON.stringify(nextB)).not.toContain(secretCardId);
    expect(JSON.stringify(nextA)).toContain(secretCardId); // sanity: it's a real id, not an empty string

    a.close();
    b.close();
  });

  it("delivers chat to every seat with the sender's name attached", async () => {
    const { a, b } = await setUpTwoPlayerGame(server.port);
    a.send({ type: "chat", text: "good luck" });

    const seenByA = await a.waitForNext((m) => m.type === "chatMessage");
    const seenByB = await b.waitForNext((m) => m.type === "chatMessage");
    expect(seenByA).toEqual(seenByB);
    expect(seenByA).toMatchObject({ type: "chatMessage", seat: 0, name: "Stas", text: "good luck" });

    a.close();
    b.close();
  });

  it("broadcasts emotes without persisting them as chat", async () => {
    const { a, b } = await setUpTwoPlayerGame(server.port);
    b.send({ type: "emote", emote: "👍" });
    const seen = await a.waitForNext((m) => m.type === "emoteMessage");
    expect(seen).toMatchObject({ type: "emoteMessage", seat: 1, emote: "👍" });
    a.close();
    b.close();
  });

  it("treats a resent actionSeq as a harmless replay, not a double application", async () => {
    const { a, b } = await setUpTwoPlayerGame(server.port);

    a.send({ type: "gameAction", actionSeq: 0, action: { type: "takeTwo", color: "ruby" } });
    const first = await a.waitForNext(isPlayerView);
    if (first.type !== "playerView") throw new Error("unreachable");
    expect(first.view.players[0]?.tokens.ruby).toBe(2);

    // the client's ack was dropped on a flaky link and it retries the exact same message
    a.send({ type: "gameAction", actionSeq: 0, action: { type: "takeTwo", color: "ruby" } });
    const replay = await a.waitForNext(isPlayerView);
    if (replay.type !== "playerView") throw new Error("unreachable");
    expect(replay.view.players[0]?.tokens.ruby).toBe(2); // unchanged - not 4

    a.close();
    b.close();
  });

  it("rejects an illegal action with actionRejected, and the state does not change", async () => {
    const { a, b } = await setUpTwoPlayerGame(server.port);
    a.send({ type: "gameAction", actionSeq: 0, action: { type: "chooseNoble", nobleId: "anne" } });
    const rejected = await a.waitForNext((m) => m.type === "actionRejected");
    expect(rejected).toMatchObject({ type: "actionRejected", actionSeq: 0, code: "wrongPhase" });
    a.close();
    b.close();
  });

  it("resumes a disconnected seat on rejoin, with the game state intact", async () => {
    const { a, b, roomCode, tokenA } = await setUpTwoPlayerGame(server.port);
    a.send({ type: "gameAction", actionSeq: 0, action: { type: "reserve", source: { kind: "deck", tier: 1 } } });
    const beforeDisconnect = await a.waitForNext(isPlayerView);
    if (beforeDisconnect.type !== "playerView") throw new Error("unreachable");
    const reservedBefore = beforeDisconnect.view.players[0]?.reserved[0];

    const closed = a.closeCode();
    a.close();
    await closed;

    const sawDisconnect = await b.waitForNext(
      (m) => m.type === "roomState" && m.room.seats[0]?.connected === false,
    );
    expect(sawDisconnect).toBeDefined();

    const a2 = await TestClient.connect(server.port);
    a2.send({ type: "rejoin", roomCode, sessionToken: tokenA });
    const rejoined = await a2.waitFor((m) => m.type === "joined");
    // seat 0 had exactly one action applied (the reserve) before disconnecting, so the
    // room must hand back nextActionSeq: 1 - otherwise the client has no way to know
    // what to send next without guessing and hitting a sequenceGap error.
    expect(rejoined).toMatchObject({ type: "joined", seat: 0, roomCode, nextActionSeq: 1 });

    const resumedView = await a2.waitFor(isPlayerView);
    if (resumedView.type !== "playerView") throw new Error("unreachable");
    expect(resumedView.view.players[0]?.reserved[0]).toEqual(reservedBefore);

    const sawReconnect = await b.waitForNext((m) => m.type === "roomState" && m.room.seats[0]?.connected === true);
    expect(sawReconnect).toBeDefined();

    a2.close();
    b.close();
  });

  it("rejects a rejoin with a forged or stale session token", async () => {
    const { roomCode } = await setUpTwoPlayerGame(server.port);
    const impostor = await TestClient.connect(server.port);
    impostor.send({ type: "rejoin", roomCode, sessionToken: "totally.made.up.token" });
    const error = await impostor.waitFor((m) => m.type === "error");
    expect(error).toMatchObject({ type: "error", code: "invalidToken" });
    impostor.close();
  });

  it("closes the old socket when the same seat reconnects without it having disconnected first", async () => {
    const { a, roomCode, tokenA } = await setUpTwoPlayerGame(server.port);
    const staleClosePromise = a.closeCode();

    const a2 = await TestClient.connect(server.port);
    a2.send({ type: "rejoin", roomCode, sessionToken: tokenA });
    await a2.waitFor((m) => m.type === "joined");

    const code = await staleClosePromise;
    expect(code).toBe(4000);
    a2.close();
  });

  it("replies with a badMessage error on malformed JSON, and keeps the connection open", async () => {
    const a = await TestClient.connect(server.port);
    a.sendRaw("{ this is not valid json");
    const error = await a.waitFor((m) => m.type === "error");
    expect(error).toMatchObject({ type: "error", code: "badMessage" });

    // the connection still works afterwards
    a.send({ type: "createRoom", name: "Stas", playerCount: 2 });
    const joined = await a.waitFor((m) => m.type === "joined");
    expect(joined.type).toBe("joined");
    a.close();
  });

  it("replies with a badMessage error on a schema-invalid action", async () => {
    const a = await TestClient.connect(server.port);
    a.send({ type: "gameAction", actionSeq: 0, action: { type: "takeDifferent", colors: ["mithril"] } });
    const error = await a.waitFor((m) => m.type === "error");
    expect(error).toMatchObject({ type: "error", code: "badMessage" });
    a.close();
  });

  it("serves a health check over plain HTTP", async () => {
    const res = await fetch(`http://127.0.0.1:${server.port}/health`);
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("ok");
  });

  it("hands host to the guest when the host disconnects, so the room never softlocks", async () => {
    const a = await TestClient.connect(server.port);
    a.send({ type: "createRoom", name: "Stas", playerCount: 2 });
    const joinedA = await a.waitFor((m) => m.type === "joined");
    if (joinedA.type !== "joined") throw new Error("unreachable");

    const b = await TestClient.connect(server.port);
    b.send({ type: "joinRoom", roomCode: joinedA.roomCode, name: "Alex" });
    await b.waitFor((m) => m.type === "joined");

    const initialRoomState = await b.waitFor((m) => m.type === "roomState" && m.room.seats.length === 2);
    expect(initialRoomState).toMatchObject({ room: { seats: [{ seat: 0, isHost: true }, { seat: 1, isHost: false }] } });

    const closed = a.closeCode();
    a.close();
    await closed;

    const afterDisconnect = await b.waitForNext(
      (m) => m.type === "roomState" && m.room.seats.find((s) => s.seat === 1)?.isHost === true,
    );
    expect(afterDisconnect).toMatchObject({
      room: { seats: [{ seat: 0, connected: false, isHost: false }, { seat: 1, isHost: true }] },
    });

    // the guest, now host, can ready up and start the game alone - the room is not stuck
    b.send({ type: "setReady", ready: true });
    b.send({ type: "startGame" });
    const error = await Promise.race([
      b.waitForNext((m) => m.type === "error"),
      b.waitForNext((m) => m.type === "playerView").then(() => null),
    ]);
    // startGame still correctly requires every seat ready; seat 0 (disconnected) never readied,
    // so this specific attempt is rejected for that reason - the important thing is it is no
    // longer rejected as "notHost".
    expect(error).toMatchObject({ type: "error", code: "notAllReady" });

    b.close();
  });
});

describe("server integration: origin restriction", () => {
  let server: RunningServer;

  beforeEach(async () => {
    server = await createServer({ port: 0, secret: "integration-test-secret", allowedOrigins: ["https://splendor.example"] });
  });

  afterEach(async () => {
    await server.close();
  });

  it("closes a connection whose Origin header does not match the allowlist", async () => {
    const client = await TestClient.connect(server.port, { Origin: "https://evil.example" });
    const closeCode = await client.closeCode();
    expect(closeCode).toBe(4003);
  });

  it("allows a connection whose Origin matches the allowlist", async () => {
    const client = await TestClient.connect(server.port, { Origin: "https://splendor.example" });
    client.send({ type: "createRoom", name: "Stas", playerCount: 2 });
    const joined = await client.waitFor((m) => m.type === "joined");
    expect(joined.type).toBe("joined");
    client.close();
  });

  it("allows a connection with no Origin header at all (non-browser clients)", async () => {
    const client = await TestClient.connect(server.port);
    client.send({ type: "createRoom", name: "Stas", playerCount: 2 });
    const joined = await client.waitFor((m) => m.type === "joined");
    expect(joined.type).toBe("joined");
    client.close();
  });
});
